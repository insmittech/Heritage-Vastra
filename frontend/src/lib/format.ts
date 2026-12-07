import type { DisplayCurrency, OrderStatus } from '../types/ecommerce';

// Approximate indicative conversion only for optional GBP display toggle;
// authoritative settlement currency is handled by backend configuration.
const INR_TO_GBP_RATE = 0.0094;

export function formatPrice(amountMinor: number, currency: DisplayCurrency = 'INR'): string {
  const inrMajor = amountMinor / 100;
  if (currency === 'GBP') {
    const gbpMajor = inrMajor * INR_TO_GBP_RATE;
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(gbpMajor);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(inrMajor);
}

export function getDiscountPercent(regularMinor: number, discountMinor: number | null): number {
  if (!discountMinor || discountMinor >= regularMinor) return 0;
  return Math.round(((regularMinor - discountMinor) / regularMinor) * 100);
}

export const ORDER_TIMELINE_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'ORDER_PLACED', label: 'Order Placed' },
  { status: 'PAYMENT_CONFIRMED', label: 'Payment Confirmed' },
  { status: 'ORDER_PROCESSING', label: 'Processing' },
  { status: 'PACKED', label: 'Packed' },
  { status: 'SHIPPED', label: 'Shipped' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

export function formatOrderStatus(status: OrderStatus): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
