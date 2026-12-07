import type { Coupon } from '@prisma/client';

export interface CartCalculationItem {
  variantId: string;
  unitPriceMinor: number;
  quantity: number;
}

export interface CalculatedTotals {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export interface ShippingConfig {
  standardRateMinor: number;
  expressRateMinor: number;
  freeShippingThresholdMinor: number;
  taxRatePercent: number;
}

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  standardRateMinor: 0,
  expressRateMinor: 49900,
  freeShippingThresholdMinor: 1000000,
  taxRatePercent: 5,
};

export function calculateCouponDiscount(subtotalMinor: number, coupon: Coupon | null): number {
  if (!coupon || !coupon.active) return 0;

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) return 0;
  if (coupon.endsAt && coupon.endsAt < now) return 0;
  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) return 0;
  if (subtotalMinor < coupon.minOrderMinor) return 0;

  let discount = 0;
  if (coupon.type === 'PERCENTAGE') {
    discount = Math.round((subtotalMinor * coupon.value) / 100);
  } else {
    discount = coupon.value;
  }

  if (coupon.maxDiscountMinor !== null) {
    discount = Math.min(discount, coupon.maxDiscountMinor);
  }

  return Math.max(0, Math.min(discount, subtotalMinor));
}

export function calculateOrderTotals(params: {
  items: CartCalculationItem[];
  coupon: Coupon | null;
  shippingMethod?: 'STANDARD' | 'EXPRESS';
  shippingConfig?: ShippingConfig;
}): CalculatedTotals {
  const config = params.shippingConfig ?? DEFAULT_SHIPPING_CONFIG;
  const subtotalMinor = params.items.reduce(
    (sum, item) => sum + item.unitPriceMinor * item.quantity,
    0
  );
  const discountMinor = calculateCouponDiscount(subtotalMinor, params.coupon);
  const discountedSubtotal = Math.max(0, subtotalMinor - discountMinor);

  let shippingMinor = 0;
  if (params.items.length > 0) {
    if (params.shippingMethod === 'EXPRESS') {
      shippingMinor = config.expressRateMinor;
    } else if (discountedSubtotal >= config.freeShippingThresholdMinor) {
      shippingMinor = 0;
    } else {
      shippingMinor = config.standardRateMinor;
    }
  }

  const taxMinor = Math.round((discountedSubtotal * config.taxRatePercent) / 100);
  const totalMinor = discountedSubtotal + shippingMinor + taxMinor;

  return {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    taxMinor,
    totalMinor,
  };
}
