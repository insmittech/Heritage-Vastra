import { Router } from 'express';
import { z } from 'zod';
import { sendTransactionalEmail } from '../../lib/email.js';
import {
  getActivePaymentProvider,
  signTestWebhookPayload,
  verifyWebhookSignature,
} from '../../lib/payments.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';

export const paymentsRouter = Router();

const webhookEventSchema = z.object({
  eventId: z.string().min(4),
  providerReference: z.string().min(4),
  status: z.enum(['SUCCEEDED', 'FAILED']),
  paymentMethod: z.string().optional(),
});

export async function processVerifiedPaymentWebhook(payload: z.infer<typeof webhookEventSchema>) {
  // Idempotency check 1: duplicate webhookEventId
  const alreadyProcessedEvent = await prisma.payment.findUnique({
    where: { webhookEventId: payload.eventId },
  });
  if (alreadyProcessedEvent) {
    return { idempotent: true, payment: alreadyProcessedEvent };
  }

  const payment = await prisma.payment.findUnique({
    where: { providerReference: payload.providerReference },
    include: { order: { include: { items: true } } },
  });
  if (!payment) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment reference not found.');
  }

  // Idempotency check 2: already in terminal payment state
  if (payment.status === 'SUCCEEDED' || payment.status === 'REFUNDED') {
    return { idempotent: true, payment };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const nextPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: payload.status,
        webhookEventId: payload.eventId,
      },
    });

    if (payload.status === 'SUCCEEDED') {
      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: 'SUCCEEDED',
          status: 'PAYMENT_CONFIRMED',
          paymentMethod: payload.paymentMethod ?? payment.order.paymentMethod,
          statusHistory: {
            create: {
              status: 'PAYMENT_CONFIRMED',
              note: `Payment confirmed via ${payment.provider} (${payment.providerReference}).`,
            },
          },
        },
      });

      for (const item of payment.order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: item.quantity } },
        });
      }

      if (payment.order.userId) {
        await tx.notification.create({
          data: {
            userId: payment.order.userId,
            title: `Payment Confirmed — ${payment.order.orderNumber}`,
            message: `Your payment for order ${payment.order.orderNumber} is confirmed.`,
            type: 'PAYMENT',
            link: `/account/orders/${payment.order.orderNumber}`,
          },
        });
      }
    } else {
      // Restore reserved stock when payment fails
      for (const item of payment.order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockQuantity: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              quantityDelta: item.quantity,
              reason: 'PAYMENT_FAILED_RESTORE',
              reference: payment.order.orderNumber,
            },
          });
        }
      }

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: 'FAILED',
          status: 'CANCELLED',
          cancelReason: 'Payment authorization failed',
          statusHistory: {
            create: {
              status: 'CANCELLED',
              note: 'Payment failed; reserved inventory restored.',
            },
          },
        },
      });
    }

    return nextPayment;
  });

  const targetEmail = payment.order.guestEmail;
  if (targetEmail) {
    await sendTransactionalEmail({
      to: targetEmail,
      subject:
        payload.status === 'SUCCEEDED'
          ? `Payment Confirmed — ${payment.order.orderNumber}`
          : `Payment Failed — ${payment.order.orderNumber}`,
      text: `Order ${payment.order.orderNumber} payment status: ${payload.status}.`,
      html: `<p>Order <strong>${payment.order.orderNumber}</strong> payment status: <strong>${payload.status}</strong>.</p>`,
    });
  }

  return { idempotent: false, payment: updated };
}

paymentsRouter.post('/payments/webhook', async (req, res, next) => {
  try {
    const signature =
      req.header('x-hv-signature') ??
      req.header('stripe-signature') ??
      req.header('x-razorpay-signature');

    const rawBody =
      typeof (req as { rawBody?: string }).rawBody === 'string'
        ? (req as { rawBody?: string }).rawBody!
        : JSON.stringify(req.body);

    if (!verifyWebhookSignature(rawBody, signature)) {
      throw new AppError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Webhook signature verification failed.'
      );
    }

    const payload = webhookEventSchema.parse(req.body);
    const result = await processVerifiedPaymentWebhook(payload);
    res.json({ received: true, ...result });
  } catch (err) {
    next(err);
  }
});

paymentsRouter.post('/payments/test-confirm', async (req, res, next) => {
  try {
    if (getActivePaymentProvider() !== 'test_gateway') {
      throw new AppError(
        403,
        'TEST_MODE_DISABLED',
        'Test-mode simulator is disabled when live gateway credentials are active.'
      );
    }

    const schema = z.object({
      providerReference: z.string().min(4),
      outcome: z.enum(['SUCCEEDED', 'FAILED']).default('SUCCEEDED'),
    });
    const data = schema.parse(req.body);

    const payload = {
      eventId: `evt_test_${data.providerReference}_${data.outcome}`,
      providerReference: data.providerReference,
      status: data.outcome,
    };

    const rawPayload = JSON.stringify(payload);
    const signature = signTestWebhookPayload(rawPayload);
    if (!verifyWebhookSignature(rawPayload, signature, 'test_gateway')) {
      throw new AppError(500, 'SIGNATURE_ERROR', 'Internal test webhook signing failure.');
    }

    const result = await processVerifiedPaymentWebhook(payload);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});
