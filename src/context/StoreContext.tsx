import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import type {
  BundleOffer,
  CartItem,
  CategoryInfo,
  CustomerNotification,
  DurationOption,
  Invoice,
  LoginEventRecord,
  Order,
  Product,
  PublicStoreBootstrap,
  SiteSettings,
  SupportTicket,
  UserProfile,
} from '../types/store';
import {
  buildCartItemId,
  calculateBundleMetrics,
  calculateCartTotals,
  getProductUnitPrice,
  normalizeCouponCode,
  sanitizeQuantity,
} from '../utils/storeLogic';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  loading: boolean;
  settings: SiteSettings;
  categories: CategoryInfo[];
  products: Product[];
  bundles: BundleOffer[];
  cart: CartItem[];
  cartTotals: ReturnType<typeof calculateCartTotals>;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addProductToCart: (
    product: Product,
    options: { duration: DurationOption; gamemode: string; quantity: number }
  ) => void;
  addBundleToCart: (bundle: BundleOffer, gamemode: string, quantity?: number) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  appliedCoupon: string | null;
  applyCoupon: (
    code: string,
    opts?: { email?: string; minecraftUsername?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => void;
  customerToken: string | null;
  customerProfile: UserProfile | null;
  customerOrders: Order[];
  customerInvoices: Invoice[];
  customerTickets: SupportTicket[];
  customerNotifications: CustomerNotification[];
  customerLoginHistory: LoginEventRecord[];
  markNotificationsRead: () => Promise<void>;
  setCustomerSession: (token: string | null, profile: UserProfile | null) => void;
  refreshCustomerAccount: () => Promise<void>;
  logoutCustomer: () => void;
  adminToken: string | null;
  adminEmail: string | null;
  setAdminSession: (token: string | null, email: string | null) => void;
  refreshStore: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  route: string;
  navigate: (path: string) => void;
}

const DEFAULT_SETTINGS: SiteSettings = {
  serverName: 'EmberCube',
  serverIp: 'EmberCube.rybernt.net',
  heroHeading: 'IGNITE YOUR GAME.',
  heroSubheading:
    'Unlock exclusive ranks, powerful perks and exciting crate rewards on EmberCube.',
  promoBannerText: '',
  promoBannerEnabled: false,
  discordUrl: 'https://discord.gg/a2uQ2fQeZd',
  youtubeUrl: 'https://youtube.com/@embercube',
  twitterUrl: 'https://x.com/embercubemc',
  availableGamemodes: ['Lifesteal'],
  featuredProductIds: [],
  paymentProviderName: 'PayNow',
  paymentProviderConfigured: false,
  supportedPaymentMethods: ['Manual UPI QR'],
  upiEnabled: true,
  upiId: 'poojaggarwal15683-1@okicici',
  upiAccountName: 'Pooja Mittal',
  upiQrUrl: '/assets/aistudio/IMG-20261207-WA0009_b6dc1eb6.jpg',
  upiInstructions:
    'Scan the UPI QR code or copy the UPI ID to pay the exact INR order total. Enter your UTR / Transaction Reference ID below and optionally upload a screenshot.',
};

const CART_STORAGE_KEY = 'embercube_cart_v1';
const COUPON_STORAGE_KEY = 'embercube_coupon_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<BundleOffer[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage failure
    }
    return [];
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      return saved ? normalizeCouponCode(saved) : null;
    } catch {
      return null;
    }
  });

  // Auth tokens are strictly held in React memory (never persisted in localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] = useState<UserProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [customerInvoices, setCustomerInvoices] = useState<Invoice[]>([]);
  const [customerTickets, setCustomerTickets] = useState<SupportTicket[]>([]);
  const [customerNotifications, setCustomerNotifications] = useState<CustomerNotification[]>([]);
  const [customerLoginHistory, setCustomerLoginHistory] = useState<LoginEventRecord[]>([]);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, appliedCoupon);
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [appliedCoupon]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const target = path.startsWith('/') ? path : `/${path}`;
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const refreshStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store/bootstrap');
      if (!res.ok) throw new Error('Failed to load store data');
      const data = (await res.json()) as PublicStoreBootstrap;
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
      setBundles(data.bundles);
    } catch {
      pushToast('Unable to load store catalog. Please refresh.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  const refreshCustomerAccount = useCallback(async () => {
    if (!customerToken) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          setCustomerToken(null);
          setCustomerProfile(null);
        }
        return;
      }
      const data = await res.json();
      setCustomerProfile(data.user);
      setCustomerOrders(data.orders || []);
      setCustomerInvoices(data.invoices || []);
      setCustomerTickets(data.tickets || []);
      setCustomerNotifications(data.notifications || []);
      setCustomerLoginHistory(data.loginHistory || []);
    } catch {
      // silent retry on next open
    }
  }, [customerToken]);

  // Restore Firebase Auth session in memory on page load (never stored in localStorage)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      try {
        const idToken = await fbUser.getIdToken();
        setCustomerToken((prev) => prev || idToken);
      } catch {
        // ignore silent token refresh error
      }
    });
    return () => unsubscribe();
  }, []);

  const markNotificationsRead = useCallback(async () => {
    if (!customerToken) return;
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.ok) {
        setCustomerNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      }
    } catch {
      // ignore
    }
  }, [customerToken]);

  useEffect(() => {
    if (customerToken) {
      void refreshCustomerAccount();
    }
  }, [customerToken, refreshCustomerAccount]);

  const setCustomerSession = useCallback(
    (token: string | null, profile: UserProfile | null) => {
      setCustomerToken(token);
      setCustomerProfile(profile);
      if (!token) {
        setCustomerOrders([]);
        setCustomerInvoices([]);
        setCustomerTickets([]);
        setCustomerNotifications([]);
        setCustomerLoginHistory([]);
      }
    },
    []
  );

  const logoutCustomer = useCallback(() => {
    void signOut(auth).catch(() => undefined);
    setCustomerToken(null);
    setCustomerProfile(null);
    setCustomerOrders([]);
    setCustomerInvoices([]);
    setCustomerTickets([]);
    setCustomerNotifications([]);
    setCustomerLoginHistory([]);
    pushToast('Signed out of your EmberCube account.', 'info');
  }, [pushToast]);

  const setAdminSession = useCallback((token: string | null, email: string | null) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const addProductToCart = useCallback(
    (
      product: Product,
      options: { duration: DurationOption; gamemode: string; quantity: number }
    ) => {
      const qty = sanitizeQuantity(options.quantity);
      const pricing = getProductUnitPrice(product, options.duration);
      const itemId = buildCartItemId({
        itemType: 'product',
        targetId: product.id,
        duration: product.category === 'Ranks' ? options.duration : undefined,
        gamemode: options.gamemode,
      });

      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId
              ? { ...i, quantity: sanitizeQuantity(i.quantity + qty) }
              : i
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            itemType: 'product',
            productId: product.id,
            name: product.name,
            categoryLabel: product.category,
            artworkUrl: product.artworkUrl,
            prefixTextureUrl: product.prefixTextureUrl,
            prefixTagText: product.prefixTagText,
            prefixColors: product.prefixColors,
            duration: product.category === 'Ranks' ? options.duration : undefined,
            gamemode: options.gamemode,
            unitPrice: pricing.price,
            originalUnitPrice: pricing.originalPrice,
            quantity: qty,
          },
        ];
      });
      pushToast(`Added ${qty}x ${product.name} to your cart.`, 'success');
    },
    [pushToast]
  );

  const addBundleToCart = useCallback(
    (bundle: BundleOffer, gamemode: string, quantity = 1) => {
      const qty = sanitizeQuantity(quantity);
      const metrics = calculateBundleMetrics(bundle);
      const itemId = buildCartItemId({
        itemType: 'bundle',
        targetId: bundle.id,
        gamemode,
      });

      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId
              ? { ...i, quantity: sanitizeQuantity(i.quantity + qty) }
              : i
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            itemType: 'bundle',
            bundleId: bundle.id,
            name: bundle.name,
            categoryLabel: 'Bundle Offer',
            artworkUrl: bundle.artworkUrl,
            gamemode,
            unitPrice: metrics.bundlePrice,
            originalUnitPrice: metrics.originalPrice,
            quantity: qty,
          },
        ];
      });
      pushToast(`Added ${bundle.name} to your cart.`, 'success');
    },
    [pushToast]
  );

  const updateCartQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== cartItemId));
      return;
    }
    const safeQty = sanitizeQuantity(quantity);
    setCart((prev) =>
      prev.map((i) => (i.id === cartItemId ? { ...i, quantity: safeQty } : i))
    );
  }, []);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const applyCoupon = useCallback(
    async (
      rawCode: string,
      opts?: { email?: string; minecraftUsername?: string }
    ): Promise<{ ok: boolean; error?: string }> => {
      const normalized = normalizeCouponCode(rawCode);
      if (!normalized) {
        return { ok: false, error: 'Please enter a coupon code.' };
      }
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (customerToken) {
          headers.Authorization = `Bearer ${customerToken}`;
        }
        const res = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            code: normalized,
            email: opts?.email || customerProfile?.email,
            minecraftUsername:
              opts?.minecraftUsername || customerProfile?.minecraftUsername,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.valid) {
          return {
            ok: false,
            error: data.error || 'Invalid or already redeemed coupon code.',
          };
        }
        setAppliedCoupon(data.code);
        pushToast(data.message || `${data.code} applied for 20% off!`, 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to validate coupon code right now.' };
      }
    },
    [customerToken, customerProfile, pushToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    pushToast('Coupon removed.', 'info');
  }, [pushToast]);

  const cartTotals = calculateCartTotals(cart, appliedCoupon);

  return (
    <StoreContext.Provider
      value={{
        loading,
        settings,
        categories,
        products,
        bundles,
        cart,
        cartTotals,
        cartOpen,
        setCartOpen,
        addProductToCart,
        addBundleToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        customerToken,
        customerProfile,
        customerOrders,
        customerInvoices,
        customerTickets,
        customerNotifications,
        customerLoginHistory,
        markNotificationsRead,
        setCustomerSession,
        refreshCustomerAccount,
        logoutCustomer,
        adminToken,
        adminEmail,
        setAdminSession,
        refreshStore,
        toasts,
        pushToast,
        dismissToast,
        route,
        navigate,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
