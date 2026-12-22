import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { PRODUCTS } from '../data/catalog';
import {
  bundledToStorefront,
  checkIsAdminUser,
  checkIsDeveloperUser,
  fetchPublicPaymentMethods,
  fetchPublicProducts,
  fetchPublicShippingZones,
  subscribePublicPaymentMethods,
  subscribePublicProducts,
  subscribePublicShippingZones,
  subscribePublicSiteConfig,
} from '../lib/storeService';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SHIPPING_ZONES,
  DEFAULT_SITE_CONFIG,
  type PaymentMethodRecord,
  type ShippingZoneRecord,
  type SiteConfig,
  type StorefrontProduct,
} from '../types/store';

interface StoreContextValue {
  products: StorefrontProduct[];
  paymentMethods: PaymentMethodRecord[];
  shippingZones: ShippingZoneRecord[];
  siteConfig: SiteConfig;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  isDeveloper: boolean;
  authError: string;
  signInAdmin: () => Promise<void>;
  signInDeveloper: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<StorefrontProduct[]>(() =>
    PRODUCTS.map((p, i) => bundledToStorefront(p, i))
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>(
    () => DEFAULT_PAYMENT_METHODS.filter((m) => m.active)
  );
  const [shippingZones, setShippingZones] = useState<ShippingZoneRecord[]>(() =>
    DEFAULT_SHIPPING_ZONES.filter((z) => z.active)
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeveloper, setIsDeveloper] = useState(false);
  const [authError, setAuthError] = useState('');

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [liveProducts, livePayments, liveZones] = await Promise.all([
        fetchPublicProducts(),
        fetchPublicPaymentMethods(),
        fetchPublicShippingZones(),
      ]);
      setProducts(liveProducts);
      setPaymentMethods(livePayments);
      setShippingZones(liveZones);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    let productsReady = false;
    let paymentsReady = false;

    const markReady = () => {
      if (productsReady && paymentsReady) {
        setCatalogLoading(false);
      }
    };

    const unsubProducts = subscribePublicProducts((list) => {
      setProducts(list);
      productsReady = true;
      markReady();
    });

    const unsubPayments = subscribePublicPaymentMethods((list) => {
      setPaymentMethods(list);
      paymentsReady = true;
      markReady();
    });

    const unsubShipping = subscribePublicShippingZones((list) => {
      setShippingZones(list);
    });

    const unsubSiteConfig = subscribePublicSiteConfig((cfg) => {
      setSiteConfig(cfg);
    });

    return () => {
      unsubProducts();
      unsubPayments();
      unsubShipping();
      unsubSiteConfig();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (nextUser) {
        const [adminOk, devOk] = await Promise.all([
          checkIsAdminUser(
            nextUser.uid,
            nextUser.email,
            nextUser.emailVerified
          ),
          checkIsDeveloperUser(nextUser.email, nextUser.emailVerified),
        ]);
        setIsAdmin(adminOk);
        setIsDeveloper(devOk);
      } else {
        setIsAdmin(false);
        setIsDeveloper(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInAdmin = useCallback(async () => {
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const [adminOk, devOk] = await Promise.all([
        checkIsAdminUser(
          cred.user.uid,
          cred.user.email,
          cred.user.emailVerified
        ),
        checkIsDeveloperUser(cred.user.email, cred.user.emailVerified),
      ]);
      setIsAdmin(adminOk);
      setIsDeveloper(devOk);
      if (!adminOk) {
        setAuthError(
          'هذا الحساب غير مصرّح له بالدخول للوحة التحكم. يرجى تسجيل الدخول بحساب الإدارة.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) return;
      setAuthError('تعذّر تسجيل الدخول حاليًا. يرجى المحاولة مرة أخرى.');
    }
  }, []);

  const signInDeveloper = useCallback(async () => {
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const devOk = await checkIsDeveloperUser(
        cred.user.email,
        cred.user.emailVerified
      );
      setIsDeveloper(devOk);
      if (devOk) setIsAdmin(true);
      if (!devOk) {
        setAuthError(
          'هذا الحساب غير مصرّح له بالدخول للوحة تحكم المطور.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) return;
      setAuthError('تعذّر تسجيل الدخول حاليًا. يرجى المحاولة مرة أخرى.');
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError('');
    await signOut(auth);
    setIsAdmin(false);
    setIsDeveloper(false);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        products,
        paymentMethods,
        shippingZones,
        siteConfig,
        catalogLoading,
        refreshCatalog,
        authReady,
        user,
        isAdmin,
        isDeveloper,
        authError,
        signInAdmin,
        signInDeveloper,
        signOutAdmin,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
