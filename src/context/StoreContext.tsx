import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  BootstrapPayload,
  Currency,
  Language,
  Product,
  UserRole,
} from '../shared/types.ts';
import { apiRequest } from '../lib/api.ts';

export type AppRoute =
  | { view: 'home' }
  | { view: 'catalog'; categorySlug?: string; search?: string; filter?: 'new' | 'sale' | 'featured' | 'couture' }
  | { view: 'product'; slug: string }
  | { view: 'couture'; collectionSlug?: string }
  | { view: 'checkout' }
  | { view: 'account' }
  | { view: 'admin' }
  | { view: 'legal'; slug: string }
  | { view: 'pay'; token: string }
  | { view: 'journal'; slug: string }
  | { view: 'instagram' };

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  title: string;
  image: string;
  colorName: string;
  colorHex: string;
  size: string;
  qty: number;
  unitPriceTRY: number;
  isCouture: boolean;
}

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  group?: 'retail' | 'wholesale' | 'vip_couture';
}

interface ToastState {
  message: string;
  type: 'info' | 'error' | 'success';
}

interface StoreContextValue {
  data: BootstrapPayload | null;
  loading: boolean;
  error: string | null;
  reloadBootstrap: () => Promise<void>;
  lang: Language;
  setLang: (l: Language) => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  cart: CartItem[];
  addToCart: (product: Product, colorHex: string, colorName: string, size: string, qty?: number) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  authToken: string | null;
  user: SessionUser | null;
  setSession: (token: string | null, user: SessionUser | null) => void;
  toast: ToastState | null;
  showToast: (message: string, type?: ToastState['type']) => void;
  announcementDismissed: boolean;
  dismissAnnouncement: () => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function parseRouteFromLocation(): AppRoute {
  const pathname = window.location.pathname || '/';
  const payMatch = pathname.match(/^\/pay\/([^/]+)/);
  if (payMatch) {
    return { view: 'pay', token: decodeURIComponent(payMatch[1]) };
  }
  if (pathname === '/admin') {
    return { view: 'admin' };
  }

  const hash = (window.location.hash || '').replace(/^#/, '');
  if (!hash || hash === 'home') return { view: 'home' };
  if (hash === 'admin') return { view: 'admin' };
  if (hash === 'checkout') return { view: 'checkout' };
  if (hash === 'account') return { view: 'account' };
  if (hash === 'instagram') return { view: 'instagram' };
  if (hash.startsWith('pay/')) return { view: 'pay', token: decodeURIComponent(hash.slice(4)) };
  if (hash.startsWith('product/')) return { view: 'product', slug: decodeURIComponent(hash.slice(8)) };
  if (hash.startsWith('legal/')) return { view: 'legal', slug: decodeURIComponent(hash.slice(6)) };
  if (hash.startsWith('journal/')) return { view: 'journal', slug: decodeURIComponent(hash.slice(8)) };
  if (hash.startsWith('couture')) {
    const [, qs] = hash.split('?');
    const params = new URLSearchParams(qs || '');
    return { view: 'couture', collectionSlug: params.get('collection') || undefined };
  }
  if (hash.startsWith('catalog')) {
    const [, qs] = hash.split('?');
    const params = new URLSearchParams(qs || '');
    const f = params.get('filter');
    return {
      view: 'catalog',
      categorySlug: params.get('category') || undefined,
      search: params.get('q') || undefined,
      filter: f === 'new' || f === 'sale' || f === 'featured' || f === 'couture' ? f : undefined,
    };
  }
  return { view: 'home' };
}

function routeToHash(r: AppRoute): string {
  switch (r.view) {
    case 'home':
      return '#home';
    case 'admin':
      return '#admin';
    case 'checkout':
      return '#checkout';
    case 'account':
      return '#account';
    case 'instagram':
      return '#instagram';
    case 'pay':
      return `#pay/${encodeURIComponent(r.token)}`;
    case 'product':
      return `#product/${encodeURIComponent(r.slug)}`;
    case 'legal':
      return `#legal/${encodeURIComponent(r.slug)}`;
    case 'journal':
      return `#journal/${encodeURIComponent(r.slug)}`;
    case 'couture':
      return r.collectionSlug ? `#couture?collection=${encodeURIComponent(r.collectionSlug)}` : '#couture';
    case 'catalog': {
      const p = new URLSearchParams();
      if (r.categorySlug) p.set('category', r.categorySlug);
      if (r.search) p.set('q', r.search);
      if (r.filter) p.set('filter', r.filter);
      const qs = p.toString();
      return qs ? `#catalog?${qs}` : '#catalog';
    }
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('hk_lang');
      return saved === 'en' ? 'en' : 'tr';
    } catch {
      return 'tr';
    }
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    try {
      const saved = localStorage.getItem('hk_currency');
      return saved === 'USD' || saved === 'EUR' ? saved : 'TRY';
    } catch {
      return 'TRY';
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('hk_cart');
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('hk_wishlist');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [bagOpen, setBagOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  // Auth tokens live strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, type: ToastState['type'] = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3400);
  }, []);

  const reloadBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Veriler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadBootstrap();
  }, [reloadBootstrap]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('hk_lang', lang);
    } catch {
      // ignore storage quota errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('hk_currency', currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem('hk_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('hk_wishlist', JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  useEffect(() => {
    const onHashOrPop = () => {
      setRoute(parseRouteFromLocation());
      setMobileMenuOpen(false);
      setSearchOpen(false);
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const hash = routeToHash(next);
    if (window.location.pathname !== '/' && next.view !== 'pay' && next.view !== 'admin') {
      window.history.pushState({}, '', '/' + hash);
    } else if (next.view === 'pay') {
      window.history.pushState({}, '', `/pay/${encodeURIComponent(next.token)}`);
    } else {
      window.location.hash = hash;
    }
    setRoute(next);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setQuickViewProduct(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback(
    (product: Product, colorHex: string, colorName: string, size: string, qty = 1) => {
      const key = `${product.id}__${colorHex}__${size}`;
      setCart((prev) => {
        const idx = prev.findIndex((x) => x.key === key);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], qty: updated[idx].qty + qty };
          return updated;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            title: product.title[lang] || product.title.tr,
            image: product.images[0] || '',
            colorName,
            colorHex,
            size,
            qty,
            unitPriceTRY: product.priceTRY,
            isCouture: product.isCouture,
          },
        ];
      });
      showToast(lang === 'tr' ? 'Ürün sepetinize eklendi.' : 'Added to your bag.', 'success');
      setBagOpen(true);
    },
    [lang, showToast]
  );

  const updateCartQty = useCallback((key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, qty } : item)));
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(
          exists
            ? lang === 'tr'
              ? 'Favorilerden çıkarıldı.'
              : 'Removed from wishlist.'
            : lang === 'tr'
              ? 'Favorilere eklendi.'
              : 'Saved to wishlist.',
          'info'
        );
        return next;
      });
    },
    [lang, showToast]
  );

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) return prev.filter((id) => id !== productId);
        if (prev.length >= 3) {
          showToast(
            lang === 'tr'
              ? 'En fazla 3 ürün karşılaştırılabilir.'
              : 'Compare up to 3 pieces at a time.',
            'info'
          );
          return prev;
        }
        return [...prev, productId];
      });
    },
    [lang, showToast]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const setSession = useCallback((token: string | null, nextUser: SessionUser | null) => {
    setAuthToken(token);
    setUser(nextUser);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        data,
        loading,
        error,
        reloadBootstrap,
        lang,
        setLang: setLangState,
        currency,
        setCurrency: setCurrencyState,
        route,
        navigate,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        bagOpen,
        setBagOpen,
        wishlist,
        toggleWishlist,
        compareIds,
        toggleCompare,
        clearCompare,
        authToken,
        user,
        setSession,
        toast,
        showToast,
        announcementDismissed,
        dismissAnnouncement: () => setAnnouncementDismissed(true),
        quickViewProduct,
        setQuickViewProduct,
        searchOpen,
        setSearchOpen,
        mobileMenuOpen,
        setMobileMenuOpen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
