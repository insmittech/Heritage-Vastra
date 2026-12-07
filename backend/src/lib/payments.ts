import crypto from 'node:crypto';
import { env } from '../config/env.js';

export type SupportedPaymentProvider = 'test_gateway' | 'stripe' | 'razorpay';

export interface PaymentIntentInput {
  orderId: string;
  orderNumber: string;
  amountMinor: number;
  currency: string;
  customerEmail: string;
  preferredMethod?: string;
}

export interface PaymentIntentResult {
  provider: SupportedPaymentProvider;
  providerReference: string;
  clientSecret?: string;
  checkoutUrl?: string;
  testMode: boolean;
}

export function getActivePaymentProvider(): SupportedPaymentProvider {
  if (env.PAYMENT_PROVIDER === 'stripe' && env.STRIPE_SECRET_KEY) {
    return 'stripe';
  }
  if (env.PAYMENT_PROVIDER === 'razorpay' && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
    return 'razorpay';
  }
  return 'test_gateway';
}

export function createPaymentIntent(input: PaymentIntentInput): PaymentIntentResult {
  const provider = getActivePaymentProvider();
  const suffix = crypto.randomBytes(8).toString('hex');
  const providerReference = `${provider}_${input.orderNumber}_${suffix}`;

  return {
    provider,
    providerReference,
    clientSecret: `cs_test_${suffix}`,
    checkoutUrl: `${env.PUBLIC_APP_URL}/checkout/confirm?order=${encodeURIComponent(
      input.orderNumber
    )}&ref=${encodeURIComponent(providerReference)}`,
    testMode: true,
  };
}

export function signTestWebhookPayload(rawPayload: string): string {
  return crypto.createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET).update(rawPayload).digest('hex');
}

export function verifyWebhookSignature(
  rawPayload: string,
  signatureHeader: string | undefined,
  provider: SupportedPaymentProvider = getActivePaymentProvider()
): boolean {
  if (!signatureHeader) {
    return false;
  }

  if (provider === 'stripe' && env.STRIPE_WEBHOOK_SECRET) {
    // Stripe header format: t=timestamp,v1=hex
    const parts = Object.fromEntries(
      signatureHeader.split(',').map((kv) => {
        const [k, v] = kv.split('=');
        return [k?.trim(), v?.trim()];
      })
    );
    if (!parts.t || !parts.v1) return false;
    const expected = crypto
      .createHmac('sha256', env.STRIPE_WEBHOOK_SECRET)
      .update(`${parts.t}.${rawPayload}`)
      .digest('hex');
    return safeTimingEqual(expected, parts.v1);
  }

  if (provider === 'razorpay' && env.RAZORPAY_WEBHOOK_SECRET) {
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawPayload)
      .digest('hex');
    return safeTimingEqual(expected, signatureHeader);
  }

  const expected = signTestWebhookPayload(rawPayload);
  return safeTimingEqual(expected, signatureHeader);
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
