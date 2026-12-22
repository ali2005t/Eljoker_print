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
import { PRODUCTS } from '../data/catalog';
import {
  bundledToStorefront,
  checkIsAdminUser,
  checkIsDeveloperUser,
  fetchPublicPaymentMethods,
  fetchPublicProducts,
  fetchPublicPromos,
  fetchPublicShippingZones,
  subscribePublicPaymentMethods,
  subscribePublicProducts,
  subscribePublicPromos,
  subscribePublicShippingZones,
  subscribePublicSiteConfig,
} from '../lib/storeService';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SHIPPING_ZONES,
  DEFAULT_SITE_CONFIG,
  type PaymentMethodRecord,
  type PromoBannerRecord,
  type ShippingZoneRecord,
  type SiteConfig,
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
  promoBanners: PromoBannerRecord[];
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<StorefrontProduct[]>(() =>
    PRODUCTS.map((p, i) => bundledToStorefront(p, i))
  );
  const [promoBanners, setPromoBanners] = useState<PromoBannerRecord[]>([]);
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
      const [liveProducts, livePromos, livePayments, liveZones] = await Promise.all([
        fetchPublicProducts(),
        fetchPublicPromos(),
        fetchPublicPaymentMethods(),
        fetchPublicShippingZones(),
      ]);
      setProducts(liveProducts);
      setPromoBanners(livePromos);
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

    const unsubPromos = subscribePublicPromos((list) => {
      setPromoBanners(list);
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
      unsubPromos();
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

  return (
    <StoreContext.Provider
      value={{
        products,
        promoBanners,
        paymentMethods,
        shippingZones,
        siteConfig,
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
