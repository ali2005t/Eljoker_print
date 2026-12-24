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
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { Package } from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import {
  bundledToStorefront,
  checkIsAdminUser,
  checkIsDeveloperUser,
  fetchPublicAdminMaintenance,
  fetchPublicBrandOverride,
  fetchPublicCatalogBundle,
  fetchPublicCategories,
  fetchPublicHeroContent,
  fetchPublicPaymentMethods,
  fetchPublicShippingZones,
  fetchPublicStoreSections,
  subscribePublicAdminMaintenance,
  subscribePublicSiteConfig,
} from '../lib/storeService';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  DEFAULT_ADMIN_MAINTENANCE,
  DEFAULT_BRAND_OVERRIDE,
  DEFAULT_HERO_CONTENT,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SHIPPING_ZONES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_STORE_SECTIONS,
  type AdminMaintenanceRecord,
  type BrandOverrideRecord,
  type CustomerReviewRecord,
  type HeroContentRecord,
  type PaymentMethodRecord,
  type PromoBannerRecord,
  type ShippingZoneRecord,
  type SiteConfig,
  type StoreSectionKey,
  type StoreSectionRecord,
  type StorefrontProduct,
} from '../types/store';

function extractAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  return '';
}

function mapFirebaseAuthError(err: unknown): string | null {
  const code = extractAuthErrorCode(err);
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/missing-password':
      return 'يرجى إدخال كلمة المرور.';
    case 'auth/user-disabled':
      return 'تم تعطيل هذا الحساب. يرجى مراجعة لوحة تحكم Firebase.';
    case 'auth/too-many-requests':
      return 'محاولات كثيرة متتالية. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى.';
    case 'auth/operation-not-allowed':
      return 'طريقة تسجيل الدخول هذه غير مفعّلة بعد في Firebase Console (Authentication → Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مضاف إلى Authorized domains في Firebase Console.';
    case 'auth/popup-blocked':
      return 'قام المتصفح بحظر نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة أو استخدم البريد الإلكتروني وكلمة المرور.';
    case 'auth/network-request-failed':
      return 'تعذّر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مرة أخرى.';
    default:
      return code
        ? `تعذّر تسجيل الدخول حاليًا (${code}). يرجى المحاولة مرة أخرى.`
        : 'تعذّر تسجيل الدخول حاليًا. يرجى المحاولة مرة أخرى.';
  }
}

interface StoreContextValue {
  products: StorefrontProduct[];
  categories: string[];
  reviews: CustomerReviewRecord[];
  promoBanners: PromoBannerRecord[];
  heroContent: HeroContentRecord;
  adminMaintenance: AdminMaintenanceRecord;
  brandOverride: BrandOverrideRecord;
  storeSections: Record<StoreSectionKey, StoreSectionRecord>;
  paymentMethods: PaymentMethodRecord[];
  shippingZones: ShippingZoneRecord[];
  siteConfig: SiteConfig;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  isDeveloper: boolean;
  authLoading: boolean;
  authError: string;
  authSuccess: string;
  clearAuthMessages: () => void;
  signInAdmin: () => Promise<void>;
  signInAdminWithEmail: (email: string, password: string) => Promise<void>;
  signInDeveloper: () => Promise<void>;
  signInDeveloperWithEmail: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshAuthStatus: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CATALOG_CACHE_KEY = 'eljoker_public_catalog_cache_v1';
const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CachedPublicCatalog {
  ts: number;
  products: StorefrontProduct[];
  categories: string[];
  reviews: CustomerReviewRecord[];
  promoBanners: PromoBannerRecord[];
  paymentMethods: PaymentMethodRecord[];
  shippingZones: ShippingZoneRecord[];
  heroContent: HeroContentRecord;
  brandOverride: BrandOverrideRecord;
  storeSections: Record<StoreSectionKey, StoreSectionRecord>;
}

function readCatalogCache(): CachedPublicCatalog | null {
  try {
    const raw = window.localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedPublicCatalog>;
    if (!parsed || typeof parsed.ts !== 'number' || !Array.isArray(parsed.products)) {
      return null;
    }
    // React/Lucide icon components are objects at runtime and cannot be JSON-serialized
    // as usable components. Rehydrate every cached product icon from the bundled catalog.
    const products = parsed.products.map((cachedProduct) => {
      const bundledProduct = PRODUCTS.find((item) => item.id === cachedProduct.id);
      return {
        ...cachedProduct,
        icon: bundledProduct?.icon ?? Package,
      };
    });
    return { ...parsed, products } as CachedPublicCatalog;
  } catch {
    return null;
  }
}

function writeCatalogCache(data: Omit<CachedPublicCatalog, 'ts'>): void {
  try {
    const payload: CachedPublicCatalog = { ts: Date.now(), ...data };
    // Do not persist React component objects; they become plain objects after JSON.parse.
    const serializableProducts = payload.products.map(({ icon: _icon, ...product }) => product);
    window.localStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ ...payload, products: serializableProducts })
    );
  } catch {
    // Ignore browser storage quota limits (e.g. if product docs contain large base64 images)
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initialCache] = useState<CachedPublicCatalog | null>(() =>
    typeof window !== 'undefined' ? readCatalogCache() : null
  );

  const [products, setProducts] = useState<StorefrontProduct[]>(() =>
    initialCache?.products?.length
      ? initialCache.products
      : PRODUCTS.map((p, i) => bundledToStorefront(p, i))
  );
  const [categories, setCategories] = useState<string[]>(
    () => initialCache?.categories ?? []
  );
  const [reviews, setReviews] = useState<CustomerReviewRecord[]>(
    () => initialCache?.reviews ?? []
  );
  const [promoBanners, setPromoBanners] = useState<PromoBannerRecord[]>(
    () => initialCache?.promoBanners ?? []
  );
  const [heroContent, setHeroContent] = useState<HeroContentRecord>(
    () => initialCache?.heroContent ?? DEFAULT_HERO_CONTENT
  );
  const [adminMaintenance, setAdminMaintenance] = useState<AdminMaintenanceRecord>(DEFAULT_ADMIN_MAINTENANCE);
  const [brandOverride, setBrandOverride] = useState<BrandOverrideRecord>(
    () => initialCache?.brandOverride ?? DEFAULT_BRAND_OVERRIDE
  );
  const [storeSections, setStoreSections] = useState<Record<StoreSectionKey, StoreSectionRecord>>(
    () => initialCache?.storeSections ?? DEFAULT_STORE_SECTIONS
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>(() =>
    initialCache?.paymentMethods?.length
      ? initialCache.paymentMethods
      : DEFAULT_PAYMENT_METHODS.filter((m) => m.active)
  );
  const [shippingZones, setShippingZones] = useState<ShippingZoneRecord[]>(() =>
    initialCache?.shippingZones?.length
      ? initialCache.shippingZones
      : DEFAULT_SHIPPING_ZONES.filter((z) => z.active)
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(() => !initialCache);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeveloper, setIsDeveloper] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const clearAuthMessages = useCallback(() => {
    setAuthError('');
    setAuthSuccess('');
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [
        catalogBundle,
        liveCategories,
        livePayments,
        liveZones,
        liveHero,
        liveMaint,
        liveBrand,
        liveSections,
      ] = await Promise.all([
        fetchPublicCatalogBundle(),
        fetchPublicCategories(),
        fetchPublicPaymentMethods(),
        fetchPublicShippingZones(),
        fetchPublicHeroContent(),
        fetchPublicAdminMaintenance(),
        fetchPublicBrandOverride(),
        fetchPublicStoreSections(),
      ]);
      setProducts(catalogBundle.products);
      setCategories(liveCategories);
      setReviews(catalogBundle.reviews);
      setPromoBanners(catalogBundle.promos);
      setPaymentMethods(livePayments);
      setShippingZones(liveZones);
      setHeroContent(liveHero);
      setAdminMaintenance(liveMaint);
      setBrandOverride(liveBrand);
      setStoreSections(liveSections);

      writeCatalogCache({
        products: catalogBundle.products,
        categories: liveCategories,
        reviews: catalogBundle.reviews,
        promoBanners: catalogBundle.promos,
        paymentMethods: livePayments,
        shippingZones: liveZones,
        heroContent: liveHero,
        brandOverride: liveBrand,
        storeSections: liveSections,
      });
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();

    // Only fetch the public catalog once when cache is missing or expired (> 5 min).
    // This dramatically reduces Firestore Enterprise daily read units on repeat visits/refreshes.
    const cached = readCatalogCache();
    const isCacheFresh = cached !== null && Date.now() - cached.ts < CATALOG_CACHE_TTL_MS;
    if (!isCacheFresh) {
      void refreshCatalog();
    } else {
      setCatalogLoading(false);
    }

    // Keep only 2 tiny single-doc listeners live so maintenance mode & subscription lock apply immediately.
    const unsubSiteConfig = subscribePublicSiteConfig((cfg) => {
      setSiteConfig(cfg);
    });
    const unsubAdminMaint = subscribePublicAdminMaintenance((maint) => {
      setAdminMaintenance(maint);
    });

    return () => {
      unsubSiteConfig();
      unsubAdminMaint();
    };
  }, [refreshCatalog]);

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

  const evaluateSignedInUser = useCallback(
    async (signedInUser: User, role: 'admin' | 'developer') => {
      if (!signedInUser.emailVerified) {
        setIsAdmin(false);
        setIsDeveloper(false);
        setAuthError(
          'يجب تأكيد البريد الإلكتروني أولًا لتفعيل الصلاحيات. افتح رابط التفعيل المرسل لبريدك (أو اضغط «إعادة إرسال رابط التفعيل») ثم حدّث الحالة.'
        );
        return;
      }

      if (role === 'developer') {
        const devOk = await checkIsDeveloperUser(
          signedInUser.email,
          signedInUser.emailVerified
        );
        setIsDeveloper(devOk);
        if (devOk) setIsAdmin(true);
        if (!devOk) {
          setAuthError('هذا الحساب غير مصرّح له بالدخول للوحة تحكم المطور.');
        }
        return;
      }

      const [adminOk, devOk] = await Promise.all([
        checkIsAdminUser(
          signedInUser.uid,
          signedInUser.email,
          signedInUser.emailVerified
        ),
        checkIsDeveloperUser(signedInUser.email, signedInUser.emailVerified),
      ]);
      setIsAdmin(adminOk);
      setIsDeveloper(devOk);
      if (!adminOk) {
        setAuthError(
          'هذا الحساب غير مصرّح له بالدخول للوحة التحكم. يرجى تسجيل الدخول بحساب الإدارة.'
        );
      }
    },
    []
  );

  const signInAdmin = useCallback(async () => {
    clearAuthMessages();
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await evaluateSignedInUser(cred.user, 'admin');
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped) setAuthError(mapped);
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuthMessages, evaluateSignedInUser]);

  const signInAdminWithEmail = useCallback(
    async (email: string, password: string) => {
      clearAuthMessages();
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        setAuthError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
        return;
      }
      setAuthLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        await evaluateSignedInUser(cred.user, 'admin');
      } catch (err) {
        const mapped = mapFirebaseAuthError(err);
        if (mapped) setAuthError(mapped);
      } finally {
        setAuthLoading(false);
      }
    },
    [clearAuthMessages, evaluateSignedInUser]
  );

  const signInDeveloper = useCallback(async () => {
    clearAuthMessages();
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await evaluateSignedInUser(cred.user, 'developer');
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped) setAuthError(mapped);
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuthMessages, evaluateSignedInUser]);

  const signInDeveloperWithEmail = useCallback(
    async (email: string, password: string) => {
      clearAuthMessages();
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        setAuthError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
        return;
      }
      setAuthLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        await evaluateSignedInUser(cred.user, 'developer');
      } catch (err) {
        const mapped = mapFirebaseAuthError(err);
        if (mapped) setAuthError(mapped);
      } finally {
        setAuthLoading(false);
      }
    },
    [clearAuthMessages, evaluateSignedInUser]
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<boolean> => {
      clearAuthMessages();
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        setAuthError('اكتب بريدك الإلكتروني أولًا لإرسال رابط إعادة تعيين كلمة المرور.');
        return false;
      }
      setAuthLoading(true);
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        setAuthSuccess('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
        return true;
      } catch (err) {
        const mapped = mapFirebaseAuthError(err);
        if (mapped) setAuthError(mapped);
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [clearAuthMessages]
  );

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    clearAuthMessages();
    const current = auth.currentUser;
    if (!current) {
      setAuthError('يرجى تسجيل الدخول أولًا لإرسال رابط التفعيل.');
      return false;
    }
    setAuthLoading(true);
    try {
      await sendEmailVerification(current);
      setAuthSuccess('تم إرسال رابط تأكيد البريد الإلكتروني. افتح بريدك (أو مجلد الرسائل غير المرغوب فيها) واضغط الرابط.');
      return true;
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped) setAuthError(mapped);
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuthMessages]);

  const refreshAuthStatus = useCallback(async () => {
    clearAuthMessages();
    const current = auth.currentUser;
    if (!current) return;
    setAuthLoading(true);
    try {
      await current.reload();
      await current.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      if (refreshed) {
        const [adminOk, devOk] = await Promise.all([
          checkIsAdminUser(
            refreshed.uid,
            refreshed.email,
            refreshed.emailVerified
          ),
          checkIsDeveloperUser(refreshed.email, refreshed.emailVerified),
        ]);
        setIsAdmin(adminOk);
        setIsDeveloper(devOk);
        if (!refreshed.emailVerified) {
          setAuthError('البريد الإلكتروني لم يتم تأكيده بعد. افتح رابط التفعيل ثم أعد المحاولة.');
        } else {
          setAuthSuccess('تم التحقق من حالة الحساب بنجاح.');
        }
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped) setAuthError(mapped);
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuthMessages]);

  const signOutAdmin = useCallback(async () => {
    clearAuthMessages();
    await signOut(auth);
    setIsAdmin(false);
    setIsDeveloper(false);
  }, [clearAuthMessages]);

  const effectiveSiteConfig: SiteConfig = {
    ...siteConfig,
    brandName:
      brandOverride.brandName.trim() ||
      siteConfig.brandName ||
      DEFAULT_SITE_CONFIG.brandName,
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        reviews,
        promoBanners,
        heroContent,
        adminMaintenance,
        brandOverride,
        storeSections,
        paymentMethods,
        shippingZones,
        siteConfig: effectiveSiteConfig,
        catalogLoading,
        refreshCatalog,
        authReady,
        user,
        isAdmin,
        isDeveloper,
        authLoading,
        authError,
        authSuccess,
        clearAuthMessages,
        signInAdmin,
        signInAdminWithEmail,
        signInDeveloper,
        signInDeveloperWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthStatus,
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
