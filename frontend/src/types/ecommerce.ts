export type UserRole = 'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN';

export type DisplayCurrency = 'INR' | 'GBP';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  permissions: string[];
}

export interface ProductImage {
  id: string;
  url: string;
  altText: string;
  viewType: 'MAIN' | 'FRONT' | 'BACK' | 'SIDE' | 'DETAIL' | 'MODEL';
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string | null;
  colour: string | null;
  colourHex: string | null;
  designLabel: string | null;
  priceOverrideMinor: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  active: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string | null;
  image: string | null;
  active: boolean;
  sortOrder: number;
  children?: Category[];
  _count?: { products: number };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  highlights: string[] | null;
  specifications: Record<string, string> | null;
  material: string | null;
  craftStyle: string | null;
  careInstructions: string | null;
  weightGrams: number | null;
  tags: string[];
  categoryId: string;
  subcategoryId: string | null;
  category?: { id?: string; name: string; slug: string };
  subcategory?: { id?: string; name: string; slug: string } | null;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  regularPriceMinor: number;
  discountPriceMinor: number | null;
  currency: string;
  videoUrl: string | null;
  madeToOrder: boolean;
  leadTimeDays: number | null;
  allowCustomMeasure: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  averageRating: number;
  reviewCount: number;
  salesCount: number;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface CustomMeasurementInput {
  bustInches?: number;
  waistInches?: number;
  hipInches?: number;
  lehengaLength?: number;
  blouseLength?: number;
  sleevePreference?: string;
  notes?: string;
}

export interface CartItem {
  id: string;
  variantId: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  selectedOptions: Record<string, string> | null;
  customMeasurement: CustomMeasurementInput | null;
  variant: {
    id: string;
    sku: string;
    size: string | null;
    colour: string | null;
    colourHex: string | null;
    stockQuantity: number;
    active: boolean;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    madeToOrder: boolean;
    image: ProductImage | null;
  };
}

export interface Cart {
  id: string | null;
  coupon: { code: string; type: 'PERCENTAGE' | 'FIXED'; value: number } | null;
  items: CartItem[];
  totals: {
    subtotalMinor: number;
    discountMinor: number;
    shippingMinor: number;
    taxMinor: number;
    totalMinor: number;
  };
}

export interface WishlistItem {
  id: string;
  productId: string;
  product: Product;
}

export interface Review {
  id: string;
  productId: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';
  reportedCount: number;
  adminReply: string | null;
  createdAt: string;
  user: { id: string; name: string; email?: string };
  product?: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; altText: string | null }>;
  _count?: { helpfulVotes: number };
}

export type OrderStatus =
  | 'ORDER_PLACED'
  | 'PAYMENT_CONFIRMED'
  | 'ORDER_PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'REFUNDED';

export interface Order {
  id: string;
  orderNumber: string;
  guestEmail: string | null;
  addressSnapshot: {
    recipient: string;
    line1: string;
    line2?: string;
    city: string;
    region?: string;
    postalCode?: string;
    country: string;
    phone: string;
  };
  shippingMethod: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  discountMinor: number;
  totalMinor: number;
  currency: string;
  couponCode: string | null;
  status: OrderStatus;
  paymentStatus: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  paymentMethod: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string } | null;
  items: Array<{
    id: string;
    productId: string;
    variantId: string | null;
    productNameSnapshot: string;
    productSlugSnapshot: string | null;
    imageSnapshot: string | null;
    variantLabelSnapshot: string | null;
    customMeasurementSnap: CustomMeasurementInput | null;
    unitPriceMinor: number;
    quantity: number;
  }>;
  shipments: Array<{
    id: string;
    courierName: string;
    trackingNumber: string;
    trackingUrl: string | null;
    shippedAt: string | null;
  }>;
  statusHistory: Array<{
    id: string;
    status: OrderStatus;
    note: string | null;
    createdAt: string;
  }>;
}

export interface HomepageBanner {
  id: string;
  key: string;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageUrl: string;
  imageAlt: string;
  placement: string;
}

export interface Address {
  id: string;
  label: string | null;
  recipient: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string | null;
  country: string;
  phone: string;
  isDefault: boolean;
}
