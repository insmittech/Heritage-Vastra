export const PERMISSIONS = {
  PRODUCTS_READ: 'products:read',
  PRODUCTS_WRITE: 'products:write',
  CATEGORIES_WRITE: 'categories:write',
  INVENTORY_WRITE: 'inventory:write',
  ORDERS_READ: 'orders:read',
  ORDERS_UPDATE: 'orders:update',
  CUSTOMERS_READ: 'customers:read',
  CUSTOMERS_MODERATE: 'customers:moderate',
  REVIEWS_MODERATE: 'reviews:moderate',
  COUPONS_WRITE: 'coupons:write',
  BANNERS_WRITE: 'banners:write',
  SUPPORT_MANAGE: 'support:manage',
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
  ADMINS_MANAGE: 'admins:manage',
  REPORTS_READ: 'reports:read',
  AUDIT_LOGS_READ: 'audit_logs:read',
  REFUNDS_MANAGE: 'refunds:manage',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const DEFAULT_ADMIN_PERMISSIONS: PermissionCode[] = [
  PERMISSIONS.PRODUCTS_READ,
  PERMISSIONS.PRODUCTS_WRITE,
  PERMISSIONS.CATEGORIES_WRITE,
  PERMISSIONS.INVENTORY_WRITE,
  PERMISSIONS.ORDERS_READ,
  PERMISSIONS.ORDERS_UPDATE,
  PERMISSIONS.CUSTOMERS_READ,
  PERMISSIONS.CUSTOMERS_MODERATE,
  PERMISSIONS.REVIEWS_MODERATE,
  PERMISSIONS.COUPONS_WRITE,
  PERMISSIONS.BANNERS_WRITE,
  PERMISSIONS.SUPPORT_MANAGE,
  PERMISSIONS.SETTINGS_READ,
];

export const ALL_PERMISSIONS: PermissionCode[] = Object.values(PERMISSIONS);

export function resolveEffectivePermissions(
  role: 'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN',
  customPermissions?: unknown
): PermissionCode[] {
  if (role === 'SUPER_ADMIN') {
    return ALL_PERMISSIONS;
  }
  if (role === 'ADMIN') {
    if (Array.isArray(customPermissions)) {
      return customPermissions.filter((p): p is PermissionCode =>
        ALL_PERMISSIONS.includes(p as PermissionCode)
      );
    }
    return DEFAULT_ADMIN_PERMISSIONS;
  }
  return [];
}
