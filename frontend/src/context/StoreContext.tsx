import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setCsrfToken } from '../services/apiClient';
import type {
  AuthUser,
  Cart,
  CustomMeasurementInput,
  DisplayCurrency,
  WishlistItem,
} from '../types/ecommerce';

interface StoreContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  cart: Cart;
  wishlist: WishlistItem[];
  currency: DisplayCurrency;
  setCurrency: (c: DisplayCurrency) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  clearToast: () => void;
  refreshAuth: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (params: {
    variantId: string;
    quantity?: number;
    selectedOptions?: Record<string, string>;
    customMeasurement?: CustomMeasurementInput;
  }) => Promise<boolean>;
  updateCartItem: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  moveWishlistToCart: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const EMPTY_CART: Cart = {
  id: null,
  coupon: null,
  items: [],
  totals: {
    subtotalMinor: 0,
    discountMinor: 0,
    shippingMinor: 0,
    taxMinor: 0,
    totalMinor: 0,
  },
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [currency, setCurrency] = useState<DisplayCurrency>('INR');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser | null; csrfToken?: string | null }>('/me');
      setUser(data.user);
      if (data.csrfToken) setCsrfToken(data.csrfToken);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiRequest<{ cart: Cart }>('/cart');
      setCart(data.cart);
    } catch {
      // Keep existing state if DB unavailable
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await apiRequest<{ items: WishlistItem[] }>('/wishlist');
      setWishlist(data.items);
    } catch {
      // Ignore if DB not connected yet
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
    void refreshCart();
    void refreshWishlist();
  }, [refreshAuth, refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (params: {
      variantId: string;
      quantity?: number;
      selectedOptions?: Record<string, string>;
      customMeasurement?: CustomMeasurementInput;
    }): Promise<boolean> => {
      try {
        const data = await apiRequest<{ cart: Cart }>('/cart/items', {
          method: 'POST',
          body: JSON.stringify(params),
        });
        setCart(data.cart);
        showToast('Added to your shopping bag.');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not add item to bag.');
        return false;
      }
    },
    [showToast]
  );

  const updateCartItem = useCallback(async (itemId: string, quantity: number) => {
    const data = await apiRequest<{ cart: Cart }>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    setCart(data.cart);
  }, []);

  const removeCartItem = useCallback(async (itemId: string) => {
    const data = await apiRequest<{ cart: Cart }>(`/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    setCart(data.cart);
  }, []);

  const applyCoupon = useCallback(async (code: string) => {
    const data = await apiRequest<{ cart: Cart }>('/cart/coupon', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    setCart(data.cart);
  }, []);

  const removeCoupon = useCallback(async () => {
    const data = await apiRequest<{ cart: Cart }>('/cart/coupon', {
      method: 'DELETE',
    });
    setCart(data.cart);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlist.some((w) => w.productId === productId);
      const data = await apiRequest<{ items: WishlistItem[] }>(`/wishlist/${productId}`, {
        method: exists ? 'DELETE' : 'POST',
      });
      setWishlist(data.items);
      showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
    },
    [wishlist, showToast]
  );

  const moveWishlistToCart = useCallback(
    async (productId: string) => {
      const data = await apiRequest<{ items: WishlistItem[]; cart: Cart }>(
        `/wishlist/${productId}/move-to-cart`,
        { method: 'POST' }
      );
      setWishlist(data.items);
      setCart(data.cart);
      showToast('Moved item from wishlist to your bag.');
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await apiRequest('/auth/logout', { method: 'POST' });
    setUser(null);
    setCsrfToken(null);
    await refreshCart();
    await refreshWishlist();
    showToast('You have signed out securely.');
  }, [refreshCart, refreshWishlist, showToast]);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        cart,
        wishlist,
        currency,
        setCurrency,
        toastMessage,
        showToast,
        clearToast,
        refreshAuth,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartItem,
        removeCartItem,
        applyCoupon,
        removeCoupon,
        toggleWishlist,
        moveWishlistToCart,
        logout,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
