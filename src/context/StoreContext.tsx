import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  resolveProductImage,
} from '../data/catalog';
import { api, ApiError, BackendConfigStatus, GasHealthData, setAuthToken } from '../services/api';
import {
  CartItem,
  Category,
  Order,
  Product,
  Review,
  UserProfile,
  WebsiteSettings,
} from '../types/ecommerce';

export type AppView =
  | 'home'
  | 'shop'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'order-confirmation'
  | 'account'
  | 'track-order'
  | 'support'
  | 'admin'
  | 'setup';

interface ToastState {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface StoreContextValue {
  view: AppView;
  navigate: (nextView: AppView, opts?: { category?: string; productId?: string }) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  products: Product[];
  categories: Category[];
  reviews: Review[];
  settings: WebsiteSettings;
  isLoadingCatalog: boolean;

  backendConfig: BackendConfigStatus;
  healthData: GasHealthData | null;
  refreshBackendData: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, size: string, color: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, size: string, color: string, quantity: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  appliedCoupon: { code: string; discountAmount: number } | null;
  setAppliedCoupon: (c: { code: string; discountAmount: number } | null) => void;

  lastConfirmedOrder: Order | null;
  setLastConfirmedOrder: (order: Order | null) => void;

  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (name: string, email: string, phone: string, password: string) => Promise<UserProfile>;
  claimAdmin: (name: string, email: string, password: string, phone?: string) => Promise<UserProfile>;
  logout: () => void;

  toast: ToastState | null;
  showToast: (type: ToastState['type'], message: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'meridian_cart_v1';
const WISHLIST_STORAGE_KEY = 'meridian_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<AppView>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [settings, setSettings] = useState<WebsiteSettings>(INITIAL_SETTINGS);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(false);

  const [backendConfig, setBackendConfig] = useState<BackendConfigStatus>({
    configured: false,
    source: 'none',
    maskedUrl: null,
  });
  const [healthData, setHealthData] = useState<GasHealthData | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<Order | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4000);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  const refreshBackendData = useCallback(async () => {
    try {
      const cfg = await api.getConfigStatus();
      setBackendConfig(cfg);
      if (!cfg.configured) {
        setHealthData(null);
        return;
      }

      setIsLoadingCatalog(true);
      const [health, remoteProducts, remoteCategories, remoteReviews, remoteSettings] = await Promise.all([
        api.health().catch(() => null),
        api.getProducts().catch(() => null),
        api.getCategories().catch(() => null),
        api.getReviews().catch(() => null),
        api.getWebsiteSettings().catch(() => null),
      ]);

      if (health) setHealthData(health);
      if (remoteProducts && remoteProducts.length > 0) {
        setProducts(
          remoteProducts.map((p) => ({
            ...p,
            images: p.images && p.images.length > 0 ? p.images : [resolveProductImage(p)],
          }))
        );
      }
      if (remoteCategories && remoteCategories.length > 0) {
        setCategories(remoteCategories);
      }
      if (remoteReviews && remoteReviews.length > 0) {
        setReviews(remoteReviews);
      }
      if (remoteSettings && remoteSettings.storeName) {
        setSettings((prev) => ({ ...prev, ...remoteSettings }));
      }
    } catch {
      // Keep local preview catalog when backend isn't connected yet
    } finally {
      setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    refreshBackendData();
  }, [refreshBackendData]);

  const navigate = useCallback((nextView: AppView, opts?: { category?: string; productId?: string }) => {
    if (opts?.category !== undefined) {
      setSelectedCategory(opts.category);
    }
    if (opts?.productId !== undefined) {
      setSelectedProductId(opts.productId);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1, openDrawer = true) => {
      if (product.stockQuantity <= 0) {
        showToast('error', 'This item is currently out of stock.');
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex(
          (item) =>
            item.productId === product.productId &&
            item.selectedSize === size &&
            item.selectedColor === color
        );
        const image = resolveProductImage(product);
        let next: CartItem[];
        if (idx >= 0) {
          next = prev.map((item, i) =>
            i === idx
              ? { ...item, quantity: Math.min(product.stockQuantity, item.quantity + quantity) }
              : item
          );
        } else {
          next = [
            ...prev,
            {
              productId: product.productId,
              name: product.name,
              category: product.category,
              image,
              selectedSize: size,
              selectedColor: color,
              quantity: Math.min(product.stockQuantity, Math.max(1, quantity)),
              sellingPrice: product.sellingPrice,
              originalPrice: product.originalPrice,
              stockQuantity: product.stockQuantity,
            },
          ];
        }
        if (user && backendConfig.configured) {
          api.syncCart(next).catch(() => {});
        }
        return next;
      });
      showToast('success', `Added ${product.name} to your bag.`);
      if (openDrawer) setIsCartDrawerOpen(true);
    },
    [backendConfig.configured, showToast, user]
  );

  const updateCartQty = useCallback(
    (productId: string, size: string, color: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter(
                (item) =>
                  !(
                    item.productId === productId &&
                    item.selectedSize === size &&
                    item.selectedColor === color
                  )
              )
            : prev.map((item) =>
                item.productId === productId &&
                item.selectedSize === size &&
                item.selectedColor === color
                  ? { ...item, quantity: Math.min(item.stockQuantity || 99, quantity) }
                  : item
              );
        if (user && backendConfig.configured) {
          api.syncCart(next).catch(() => {});
        }
        return next;
      });
    },
    [backendConfig.configured, user]
  );

  const removeFromCart = useCallback(
    (productId: string, size: string, color: string) => {
      setCart((prev) => {
        const next = prev.filter(
          (item) =>
            !(
              item.productId === productId &&
              item.selectedSize === size &&
              item.selectedColor === color
            )
        );
        if (user && backendConfig.configured) {
          api.syncCart(next).catch(() => {});
        }
        return next;
      });
    },
    [backendConfig.configured, user]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
    if (user && backendConfig.configured) {
      api.syncCart([]).catch(() => {});
    }
  }, [backendConfig.configured, user]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast('info', exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
        if (user && backendConfig.configured) {
          api.updateUserProfile({ wishlist: next }).catch(() => {});
        }
        return next;
      });
    },
    [backendConfig.configured, showToast, user]
  );

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.loginUser({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    if (res.user.wishlist && res.user.wishlist.length > 0) {
      setWishlist((prev) => Array.from(new Set([...prev, ...res.user.wishlist!])));
    }
    return res.user;
  }, []);

  const register = useCallback(async (name: string, email: string, phone: string, password: string) => {
    const res = await api.registerUser({ name, email, phone, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const claimAdmin = useCallback(
    async (name: string, email: string, password: string, phone?: string) => {
      const res = await api.claimAdmin({ name, email, password, phone });
      setAuthToken(res.token);
      setUser(res.user);
      await refreshBackendData();
      return res.user;
    },
    [refreshBackendData]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    showToast('info', 'Signed out.');
  }, [showToast]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0) * 100) / 100,
    [cart]
  );

  const value: StoreContextValue = {
    view,
    navigate,
    selectedCategory,
    setSelectedCategory,
    selectedProductId,
    setSelectedProductId,
    searchQuery,
    setSearchQuery,
    products,
    categories,
    reviews,
    settings,
    isLoadingCatalog,
    backendConfig,
    healthData,
    refreshBackendData,
    cart,
    cartCount,
    cartSubtotal,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlist,
    toggleWishlist,
    appliedCoupon,
    setAppliedCoupon,
    lastConfirmedOrder,
    setLastConfirmedOrder,
    user,
    setUser,
    login,
    register,
    claimAdmin,
    logout,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export { ApiError };
