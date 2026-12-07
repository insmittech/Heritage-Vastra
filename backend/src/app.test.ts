import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { issueSessionCookies, signSessionToken } from './lib/auth.js';
import { signTestWebhookPayload, verifyWebhookSignature } from './lib/payments.js';
import { calculateCouponDiscount, calculateOrderTotals } from './lib/totals.js';

describe('Heritage Vastra API — Health, Totals, RBAC & Webhook Security', () => {
  const app = createApp();

  it('returns service health status on GET /api/v1/health', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('heritage-vastra-api');
  });

  it('returns authoritative product taxonomy on GET /api/v1/meta/taxonomy', async () => {
    const response = await request(app).get('/api/v1/meta/taxonomy');
    expect(response.status).toBe(200);
    expect(response.body.collections[0].styles).toHaveLength(16);
  });

  it('blocks unauthenticated access to Admin and Super Admin routes', async () => {
    const adminRes = await request(app).get('/api/v1/admin/overview');
    expect(adminRes.status).toBe(401);

    const superRes = await request(app).get('/api/v1/super-admin/admins');
    expect(superRes.status).toBe(401);
  });

  it('rejects CSRF-missing mutating requests when session cookie is present', async () => {
    const token = signSessionToken({
      sub: 'user-1',
      role: 'CUSTOMER',
      email: 'customer@example.com',
    });

    const res = await request(app)
      .post('/api/v1/cart/coupon')
      .set('Cookie', [`hv_session=${token}`, 'hv_csrf=valid_csrf'])
      .send({ code: 'HERITAGE10' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_VALIDATION_FAILED');
  });

  it('verifies signed payment webhooks and rejects tampered signatures', async () => {
    const payload = JSON.stringify({
      eventId: 'evt_1234',
      providerReference: 'test_gateway_HV-1_abcd',
      status: 'SUCCEEDED',
    });

    const validSig = signTestWebhookPayload(payload);
    expect(verifyWebhookSignature(payload, validSig, 'test_gateway')).toBe(true);
    expect(verifyWebhookSignature(payload, 'invalid-signature', 'test_gateway')).toBe(false);

    const badWebhook = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-hv-signature', 'tampered-signature')
      .send(JSON.parse(payload));

    expect(badWebhook.status).toBe(401);
    expect(badWebhook.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');
  });

  it('calculates server-authoritative order totals, coupons, shipping, and tax accurately', () => {
    const activeCoupon = {
      id: 'c1',
      code: 'HERITAGE10',
      type: 'PERCENTAGE' as const,
      value: 10,
      minOrderMinor: 500000,
      maxDiscountMinor: 250000,
      startsAt: null,
      endsAt: null,
      usageLimit: 100,
      usageCount: 0,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const discount = calculateCouponDiscount(1500000, activeCoupon);
    expect(discount).toBe(150000);

    const totals = calculateOrderTotals({
      items: [{ variantId: 'v1', unitPriceMinor: 1500000, quantity: 1 }],
      coupon: activeCoupon,
      shippingMethod: 'STANDARD',
    });

    expect(totals.subtotalMinor).toBe(1500000);
    expect(totals.discountMinor).toBe(150000);
    expect(totals.shippingMinor).toBe(0); // above free threshold
    expect(totals.taxMinor).toBe(67500); // 5% of 1350000
    expect(totals.totalMinor).toBe(1417500);
  });

  it('returns structured 404 for unknown endpoints', async () => {
    const response = await request(app).get('/api/v1/unknown-route');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('provides helper to issue session cookies cleanly', () => {
    expect(typeof issueSessionCookies).toBe('function');
  });
});
