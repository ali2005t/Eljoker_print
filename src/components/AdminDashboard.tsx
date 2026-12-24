import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Headphones,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageSquareQuote,
  Package,
  Palette,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Truck,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  fetchAdminEmails,
  fetchAllPaymentMethodsAdmin,
  fetchAllProductCostsAdmin,
  fetchAllProductsAdmin,
  fetchAllProductsBundleAdmin,
  fetchAllPromosAdmin,
  fetchAllPublishedReviewsAdmin,
  fetchAllShippingZonesAdmin,
  fetchBootstrapOwnerEnabled,
  subscribeDevMessage,
  subscribeOrdersAndReviewsAdmin,
  syncMissingOrderTrackingAdmin,
} from '../lib/storeService';
import { formatFriendlyFirestoreError } from '../lib/firebase';
import {
  getBrowserNotifPermission,
  loadSoundEnabledPref,
  playNewOrderChime,
  requestBrowserNotifPermission,
  saveSoundEnabledPref,
  showNewOrderBrowserNotification,
  unlockOrderAudio,
  type BrowserNotifPermission,
} from '../lib/orderNotifications';
import {
  DEFAULT_DEV_MESSAGE,
  buildDynamicWhatsAppUrl,
  getSubscriptionStatus,
  isAdminMaintenanceActive,
  splitBrandName,
  type AdminEmailRecord,
  type CustomerReviewRecord,
  type DevMessageRecord,
  type FirestoreProductDoc,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethodRecord,
  type PromoBannerRecord,
  type ShippingZoneRecord,
} from '../types/store';
import { BrandLogo } from './BrandLogo';
import { DeveloperLoginScreen } from './DeveloperLoginScreen';
import { DeveloperMessageModal } from './DeveloperMessageModal';
import { AdminAdminsTab } from './admin/AdminAdminsTab';
import { AdminBrandingTab } from './admin/AdminBrandingTab';
import { AdminMaintenanceCard } from './admin/AdminMaintenanceCard';
import { AdminOrdersTab } from './admin/AdminOrdersTab';
import { AdminPaymentsTab } from './admin/AdminPaymentsTab';
import { AdminProductsTab } from './admin/AdminProductsTab';
import { AdminProfitsTab } from './admin/AdminProfitsTab';
import { AdminPromosTab } from './admin/AdminPromosTab';
import { AdminReviewsTab } from './admin/AdminReviewsTab';
import { AdminShippingTab } from './admin/AdminShippingTab';

export type AdminTab =
  | 'orders'
  | 'products'
  | 'promos'
  | 'reviews'
  | 'shipping'
  | 'profits'
  | 'branding'
  | 'settings';

type NavGroupKey = 'sales' | 'store' | 'identity';

interface AdminNavItem {
  key: AdminTab;
  group: NavGroupKey;
  label: string;
  mobileLabel: string;
  description: string;
  icon: typeof ClipboardList;
}

interface AdminDashboardProps {
  activeTab: AdminTab;
  initialSettingsView?: 'payments' | 'admins' | 'maintenance';
  onTabChange: (tab: AdminTab) => void;
  onOpenTrack: () => void;
  onBackHome: () => void;
}

const NAV_GROUPS: Array<{ key: NavGroupKey; title: string }> = [
  { key: 'sales', title: 'المبيعات والطلبات' },
  { key: 'store', title: 'المتجر والعروض' },
  { key: 'identity', title: 'الهوية والإعدادات' },
];

const NAV_ITEMS: AdminNavItem[] = [
  {
    key: 'orders',
    group: 'sales',
    label: 'الطلبات',
    mobileLabel: 'الطلبات',
    description: 'تابع الطلبات الجديدة وراجع إيصالات التحويل وحدّث الحالات والتكلفة.',
    icon: ClipboardList,
  },
  {
    key: 'profits',
    group: 'sales',
    label: 'الأرباح والمكسب',
    mobileLabel: 'الأرباح',
    description: 'ملخص المبيعات والتكلفة والشحن وصافي المكسب والمحصّل فعليًا.',
    icon: TrendingUp,
  },
  {
    key: 'shipping',
    group: 'sales',
    label: 'الشحن والتوصيل',
    mobileLabel: 'الشحن',
    description: 'حدد أسعار التوصيل ومدة الشحن لكل محافظة أو منطقة.',
    icon: Truck,
  },
  {
    key: 'products',
    group: 'store',
    label: 'المنتجات والتصنيفات',
    mobileLabel: 'المنتجات',
    description: 'أضف منتجات جديدة وعدّل الأسعار والتصنيفات والألوان وارفع الصور.',
    icon: Package,
  },
  {
    key: 'promos',
    group: 'store',
    label: 'العروض وأكواد الخصم',
    mobileLabel: 'العروض',
    description: 'أنشئ أكواد خصم (كوبونات) وبانرات عروض تظهر مباشرة للعملاء.',
    icon: Megaphone,
  },
  {
    key: 'reviews',
    group: 'store',
    label: 'آراء العملاء',
    mobileLabel: 'التقييمات',
    description: 'راجع تقييمات وتعليقات العملاء ووافق عليها لتظهر في الصفحة الرئيسية.',
    icon: MessageSquareQuote,
  },
  {
    key: 'branding',
    group: 'identity',
    label: 'هوية المتجر والواجهة',
    mobileLabel: 'الهوية',
    description: 'عدّل اسم المتجر ونصوص أول شاشة وصور وأقسام الصفحة الرئيسية.',
    icon: Palette,
  },
  {
    key: 'settings',
    group: 'identity',
    label: 'الإعدادات والصيانة',
    mobileLabel: 'الإعدادات',
    description: 'طرق الدفع، وضع الصيانة والمؤقت، وقائمة المشرفين المصرّح لهم.',
    icon: Settings,
  },
];

const MOBILE_PRIMARY_TABS: AdminTab[] = ['orders', 'products', 'promos', 'reviews'];

export function AdminDashboard({
  activeTab,
  initialSettingsView = 'payments',
  onTabChange,
  onOpenTrack,
  onBackHome,
}: AdminDashboardProps) {
  const {
    authReady,
    user,
    isAdmin,
    authLoading,
    authError,
    authSuccess,
    signInAdmin,
    signInAdminWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthStatus,
    signOutAdmin,
    siteConfig,
    adminMaintenance,
  } = useStore();

  const [settingsSubTab, setSettingsSubTab] = useState<'payments' | 'admins' | 'maintenance'>(
    initialSettingsView
  );
  useEffect(() => {
    setSettingsSubTab(initialSettingsView);
  }, [initialSettingsView]);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  const [adminProducts, setAdminProducts] = useState<FirestoreProductDoc[]>([]);
  const [productCosts, setProductCosts] = useState<Record<string, number>>({});
  const [productsLoading, setProductsLoading] = useState(false);

  const [adminPromos, setAdminPromos] = useState<PromoBannerRecord[]>([]);
  const [promosLoading, setPromosLoading] = useState(false);

  const [reviewSubmissions, setReviewSubmissions] = useState<OrderRecord[]>([]);
  const [publishedReviews, setPublishedReviews] = useState<CustomerReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const [shippingZones, setShippingZones] = useState<ShippingZoneRecord[]>([]);
  const [shippingLoading, setShippingLoading] = useState(false);

  const [adminPayments, setAdminPayments] = useState<PaymentMethodRecord[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  const [adminEmails, setAdminEmails] = useState<AdminEmailRecord[]>([]);
  const [bootstrapEnabled, setBootstrapEnabled] = useState(true);
  const [adminsLoading, setAdminsLoading] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(
    null
  );

  // Real-time order notifications & sound alert state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSoundEnabledPref()
  );
  const [notifPerm, setNotifPerm] = useState<BrowserNotifPermission>(() =>
    getBrowserNotifPermission()
  );
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [unseenNewCount, setUnseenNewCount] = useState(0);
  const [newOrderBanner, setNewOrderBanner] = useState<{
    orderCode: string;
    customerName: string;
    productName: string;
  } | null>(null);

  // Live developer-to-client popup message state
  const [devMessage, setDevMessage] = useState<DevMessageRecord>(DEFAULT_DEV_MESSAGE);
  const [showDevMessage, setShowDevMessage] = useState(false);

  const syncedOrderIdsRef = useRef<Set<string>>(new Set());
  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const brandNameRef = useRef(siteConfig.brandName);
  const onTabChangeRef = useRef(onTabChange);
  const notifMenuRef = useRef<HTMLDivElement | null>(null);
  const baseTitleRef = useRef<string>('');

  useEffect(() => {
    onTabChangeRef.current = onTabChange;
  }, [onTabChange]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    brandNameRef.current = siteConfig.brandName;
  }, [siteConfig.brandName]);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({
      msg: isError ? formatFriendlyFirestoreError(msg) : msg,
      isError,
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Auto-dismiss live new-order banner after 10 seconds
  useEffect(() => {
    if (!newOrderBanner) return;
    const id = window.setTimeout(() => setNewOrderBanner(null), 10000);
    return () => window.clearTimeout(id);
  }, [newOrderBanner]);

  // Unlock Web Audio API on first user gesture inside dashboard
  useEffect(() => {
    if (!isAdmin || !user) return;
    const unlock = () => unlockOrderAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, [isAdmin, user]);

  // Subscribe live to private messages sent from the developer panel
  useEffect(() => {
    if (!authReady || !isAdmin || !user) return;
    const unsub = subscribeDevMessage((msg) => {
      setDevMessage(msg);
      if (msg.enabled && msg.body.trim()) {
        let dismissedId = '';
        try {
          dismissedId = window.localStorage.getItem('joker_dismissed_dev_msg') || '';
        } catch {
          dismissedId = '';
        }
        if (dismissedId !== msg.messageId) {
          setShowDevMessage(true);
        }
      } else {
        setShowDevMessage(false);
      }
    });
    return unsub;
  }, [authReady, isAdmin, user]);

  const handleCloseDevMessage = useCallback(() => {
    setShowDevMessage(false);
    if (devMessage.messageId) {
      try {
        window.localStorage.setItem('joker_dismissed_dev_msg', devMessage.messageId);
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [devMessage.messageId]);

  // Close notification dropdown on outside click
  useEffect(() => {
    if (!notifMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [notifMenuOpen]);

  // Flash browser tab title while unseen new orders exist
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!baseTitleRef.current) {
      baseTitleRef.current = `لوحة التحكم | ${siteConfig.brandName}`;
    }
    if (unseenNewCount <= 0) {
      document.title = `لوحة التحكم | ${siteConfig.brandName}`;
      return;
    }
    let toggle = true;
    const updateTitle = () => {
      document.title = toggle
        ? `(${unseenNewCount}) طلب جديد! | ${siteConfig.brandName}`
        : `لوحة التحكم | ${siteConfig.brandName}`;
      toggle = !toggle;
    };
    updateTitle();
    const timer = window.setInterval(updateTitle, 1400);
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        setUnseenNewCount(0);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [unseenNewCount, siteConfig.brandName]);

  const handleToggleSound = () => {
    unlockOrderAudio();
    const next = !soundEnabled;
    setSoundEnabled(next);
    saveSoundEnabledPref(next);
    if (next) {
      playNewOrderChime();
      notify('تم تفعيل صوت إشعارات الطلبات الجديدة.');
    } else {
      notify('تم كتم صوت الإشعارات مؤقتًا.');
    }
  };

  const handleTestSound = () => {
    unlockOrderAudio();
    const ok = playNewOrderChime();
    if (ok) {
      notify('تم تشغيل صوت إشعار الطلب الجديد للتجربة.');
    } else {
      notify('المتصفح لم يسمح بتشغيل الصوت، اضغط داخل الصفحة وحاول مجددًا.', true);
    }
  };

  const handleEnableBrowserNotif = async () => {
    unlockOrderAudio();
    const perm = await requestBrowserNotifPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      playNewOrderChime();
      showNewOrderBrowserNotification({
        orderCode: 'JK-TEST',
        customerName: 'إشعار تجريبي',
        productName: 'الإشعارات شغالة بنجاح',
        brandName: siteConfig.brandName,
      });
      notify('تم تفعيل إشعارات المتصفح بنجاح.');
    } else if (perm === 'denied') {
      notify('تم رفض إذن الإشعارات من المتصفح. فعّلها من إعدادات الموقع.', true);
    } else if (perm === 'unsupported') {
      notify('هذا المتصفح لا يدعم الإشعارات المنبثقة — سيظل الصوت يعمل داخل اللوحة.', true);
    }
  };

  const loadProductsBundle = useCallback(async () => {
    if (!isAdmin) return;
    setProductsLoading(true);
    setPromosLoading(true);
    setReviewsLoading(true);
    try {
      const [bundle, costs] = await Promise.all([
        fetchAllProductsBundleAdmin(),
        fetchAllProductCostsAdmin().catch(() => ({} as Record<string, number>)),
      ]);
      setAdminProducts(bundle.products);
      setAdminPromos(bundle.promos);
      setPublishedReviews(bundle.publishedReviews);
      setProductCosts(costs);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل بيانات المتجر.',
        true
      );
    } finally {
      setProductsLoading(false);
      setPromosLoading(false);
      setReviewsLoading(false);
    }
  }, [isAdmin, notify]);

  const loadProducts = useCallback(async () => {
    if (!isAdmin) return;
    setProductsLoading(true);
    try {
      const [list, costs] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchAllProductCostsAdmin().catch(() => ({} as Record<string, number>)),
      ]);
      setAdminProducts(list);
      setProductCosts(costs);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل المنتجات.',
        true
      );
    } finally {
      setProductsLoading(false);
    }
  }, [isAdmin, notify]);

  const loadPromos = useCallback(async () => {
    if (!isAdmin) return;
    setPromosLoading(true);
    try {
      const list = await fetchAllPromosAdmin();
      setAdminPromos(list);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل الإعلانات والعروض.',
        true
      );
    } finally {
      setPromosLoading(false);
    }
  }, [isAdmin, notify]);

  const loadPublishedReviews = useCallback(async () => {
    if (!isAdmin) return;
    setReviewsLoading(true);
    try {
      const list = await fetchAllPublishedReviewsAdmin();
      setPublishedReviews(list);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل التقييمات.',
        true
      );
    } finally {
      setReviewsLoading(false);
    }
  }, [isAdmin, notify]);

  const loadShippingZones = useCallback(async () => {
    if (!isAdmin) return;
    setShippingLoading(true);
    try {
      const list = await fetchAllShippingZonesAdmin();
      setShippingZones(list);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل أسعار الشحن.',
        true
      );
    } finally {
      setShippingLoading(false);
    }
  }, [isAdmin, notify]);

  const handleCostSaved = useCallback((productId: string, unitCost: number) => {
    setProductCosts((prev) => ({ ...prev, [productId]: unitCost }));
  }, []);

  const loadPayments = useCallback(async () => {
    if (!isAdmin) return;
    setPaymentsLoading(true);
    try {
      const list = await fetchAllPaymentMethodsAdmin();
      setAdminPayments(list);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل طرق الدفع.',
        true
      );
    } finally {
      setPaymentsLoading(false);
    }
  }, [isAdmin, notify]);

  const loadAdmins = useCallback(async () => {
    if (!isAdmin) return;
    setAdminsLoading(true);
    try {
      const [list, enabled] = await Promise.all([
        fetchAdminEmails(),
        fetchBootstrapOwnerEnabled(),
      ]);
      setAdminEmails(list);
      setBootstrapEnabled(enabled);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل قائمة المشرفين.',
        true
      );
    } finally {
      setAdminsLoading(false);
    }
  }, [isAdmin, notify]);

  // Single real-time orders + review submissions stream (halves Firestore reads)
  useEffect(() => {
    if (!authReady || !isAdmin || !user) {
      setOrders([]);
      setReviewSubmissions([]);
      setOrdersLoading(false);
      knownOrderIdsRef.current = null;
      return;
    }

    setOrdersLoading(true);
    setOrdersError('');
    const unsub = subscribeOrdersAndReviewsAdmin(
      ({ orders: list, reviewSubmissions: subs }) => {
        const previousIds = knownOrderIdsRef.current;
        if (previousIds !== null) {
          const arrivals = list.filter((o) => !previousIds.has(o.id));
          if (arrivals.length > 0) {
            const latest = arrivals[0];
            if (soundEnabledRef.current) {
              playNewOrderChime();
            }
            setNewOrderBanner({
              orderCode: latest.orderCode,
              customerName: latest.customerName,
              productName: latest.productName,
            });
            setUnseenNewCount((prev) => prev + arrivals.length);
            showNewOrderBrowserNotification({
              orderCode: latest.orderCode,
              customerName: latest.customerName,
              productName: latest.productName,
              brandName: brandNameRef.current,
              onFocus: () => {
                setOrderStatusFilter('new');
                onTabChangeRef.current('orders');
                setUnseenNewCount(0);
              },
            });
          }
        }
        knownOrderIdsRef.current = new Set(list.map((o) => o.id));
        setOrders(list);
        setReviewSubmissions(subs);
        setOrdersLoading(false);
      },
      (err) => {
        setOrdersError(
          formatFriendlyFirestoreError(
            err.message,
            'تعذّر الاتصال بسجل الطلبات.'
          )
        );
        setOrdersLoading(false);
      }
    );

    return unsub;
  }, [authReady, isAdmin, user]);

  // Load products/promos/reviews (1 single collection scan), shipping zones, payment methods, and admins once when admin signs in
  useEffect(() => {
    if (!authReady || !isAdmin || !user) return;
    loadProductsBundle();
    loadShippingZones();
    loadPayments();
    loadAdmins();
  }, [authReady, isAdmin, user, loadProductsBundle, loadShippingZones, loadPayments, loadAdmins]);

  // Automatically backfill missing public tracking records for older orders
  useEffect(() => {
    if (!authReady || !isAdmin || !user || orders.length === 0) return;
    const pending = orders.filter((o) => !syncedOrderIdsRef.current.has(o.id));
    if (pending.length === 0) return;
    pending.forEach((o) => syncedOrderIdsRef.current.add(o.id));
    syncMissingOrderTrackingAdmin(pending).catch(() => {
      // Non-fatal background sync
    });
  }, [authReady, isAdmin, user, orders]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadProductsBundle(),
        loadShippingZones(),
        loadPayments(),
        loadAdmins(),
      ]);
      if (orders.length > 0) {
        await syncMissingOrderTrackingAdmin(orders).catch(() => {});
      }
      notify('تم تحديث كل البيانات.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSelectTab = (next: AdminTab) => {
    onTabChange(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] flex flex-col items-center justify-center gap-3 text-white/70 px-4">
        <Loader2 className="w-7 h-7 animate-spin text-[#FF6A13]" />
        <p className="text-sm font-bold">جاري التحقق من الحساب...</p>
      </div>
    );
  }

  // Login / Unauthorized Gate
  if (!user || !isAdmin) {
    return (
      <DeveloperLoginScreen
        variant="admin"
        user={user}
        isDeveloper={isAdmin}
        authLoading={authLoading}
        authError={authError}
        authSuccess={authSuccess}
        brandName={siteConfig.brandName}
        onEmailSubmit={signInAdminWithEmail}
        onGoogleClick={signInAdmin}
        onResetPassword={sendPasswordReset}
        onResendVerification={resendVerificationEmail}
        onRefreshVerification={refreshAuthStatus}
        onSignOut={signOutAdmin}
        onBackHome={onBackHome}
      />
    );
  }

  const shippingEnabled = siteConfig.featureShipping !== false;
  const profitsEnabled = siteConfig.featureProfits !== false;
  const trackEnabled = siteConfig.featureOrderTracking !== false;
  const aiCheckEnabled = siteConfig.featureAiReceiptCheck !== false;
  const subStatus = getSubscriptionStatus(siteConfig);
  const supportPhone = siteConfig.supportWhatsApp?.trim() || '';
  const supportLabel = siteConfig.supportLabel?.trim() || 'دعم فني — ASAS';
  const supportWaUrl = supportPhone
    ? buildDynamicWhatsAppUrl(
        supportPhone,
        `السلام عليكم، أحتاج دعم فني بخصوص موقع ${siteConfig.brandName}.`
      )
    : '';
  const renewalWaUrl = buildDynamicWhatsAppUrl(
    supportPhone || siteConfig.whatsappLocal,
    `السلام عليكم، أريد تجديد اشتراك موقع ${siteConfig.brandName} (${siteConfig.subscriptionPlan || 'الباقة الاحترافية'}).`
  );

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.key === 'shipping' && !shippingEnabled) return false;
    if (item.key === 'profits' && !profitsEnabled) return false;
    return true;
  });

  const effectiveTab: AdminTab = visibleNavItems.some((i) => i.key === activeTab)
    ? activeTab
    : 'orders';

  const newOrdersCount = orders.filter((o) => o.status === 'new').length;
  const inProdCount = orders.filter((o) => o.status === 'in_production').length;
  const activeProductsCount = adminProducts.filter((p) => p.active).length;
  const currentMeta =
    visibleNavItems.find((item) => item.key === effectiveTab) ?? visibleNavItems[0];

  const pendingReviewsCount = reviewSubmissions.filter((s) => s.status === 'new').length;

  const getTabCount = (key: AdminTab): number | null => {
    if (key === 'orders') return newOrdersCount > 0 ? newOrdersCount : null;
    if (key === 'products') return adminProducts.length > 0 ? adminProducts.length : null;
    if (key === 'promos') return adminPromos.filter((p) => p.active).length > 0 ? adminPromos.filter((p) => p.active).length : null;
    if (key === 'reviews') return pendingReviewsCount > 0 ? pendingReviewsCount : null;
    if (key === 'shipping') return shippingZones.length > 0 ? shippingZones.length : null;
    return null;
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex">
      {/* Desktop RTL Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 sticky top-0 h-screen bg-[#0F0F12] border-l border-white/[0.08]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.07]">
          <BrandLogo size={34} />
          <span className="text-base font-extrabold text-white whitespace-nowrap truncate">
            {(() => {
              const { first, accent } = splitBrandName(siteConfig.brandName);
              return (
                <>
                  {first && <>{first} </>}
                  <span className="text-[#FF6A13]">{accent}</span>
                </>
              );
            })()}
          </span>
        </div>

        <nav
          aria-label="أقسام لوحة التحكم"
          className="flex-1 p-3 space-y-3.5 overflow-y-auto sidebar-scroll"
        >
          {NAV_GROUPS.map((group) => {
            const items = visibleNavItems.filter((item) => item.group === group.key);
            if (items.length === 0) return null;
            return (
              <div key={group.key} className="space-y-1">
                <p className="px-3 pb-0.5 text-[10px] font-extrabold text-white/40 tracking-wide">
                  {group.title}
                </p>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = effectiveTab === item.key;
                  const count = getTabCount(item.key);
                  const highlightCount =
                    (item.key === 'orders' && newOrdersCount > 0) ||
                    (item.key === 'reviews' && pendingReviewsCount > 0);
                  const showMaintDot =
                    item.key === 'settings' && isAdminMaintenanceActive(adminMaintenance);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectTab(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative w-full min-h-[40px] px-3.5 py-2 rounded-xl flex items-center justify-between gap-2 text-[13px] font-bold transition-all whitespace-nowrap overflow-hidden ${
                        active
                          ? 'bg-gradient-to-l from-[#FF6A13]/22 via-[#FF6A13]/12 to-transparent border border-[#FF6A13]/45 text-white shadow-[0_6px_20px_-10px_rgba(255,106,19,0.55)]'
                          : 'border border-transparent text-white/70 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l-full bg-[#FF6A13] shadow-[0_0_10px_#FF6A13]"
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                            active ? 'text-[#FF6A13]' : 'text-white/45'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {showMaintDot && (
                          <span
                            aria-label="وضع الصيانة مفعّل"
                            className="w-2 h-2 rounded-full bg-amber-400"
                          />
                        )}
                        {count !== null && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                              active
                                ? 'bg-[#FF6A13] text-white'
                                : highlightCount
                                  ? 'bg-[#FF6A13]/20 text-[#FF8A3D]'
                                  : 'bg-white/[0.06] text-white/55'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}

          <div className="pt-4 mt-4 border-t border-white/[0.07] space-y-1">
            {trackEnabled && (
              <button
                type="button"
                onClick={onOpenTrack}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4 shrink-0 text-white/45" />
                <span>صفحة تتبع الطلب</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackHome}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0 text-white/45" />
              <span>عرض المتجر</span>
            </button>

            {supportWaUrl && (
              <a
                href={supportWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center gap-2.5 text-sm font-bold text-[#4ADE80] bg-[#25D366]/10 hover:bg-[#25D366]/18 border border-[#25D366]/30 transition-colors whitespace-nowrap"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                <span className="truncate">{supportLabel}</span>
              </a>
            )}
          </div>
        </nav>

        <div className="p-3.5 border-t border-white/[0.07] space-y-2.5">
          <div className="px-2 min-w-0">
            <p className="text-[11px] text-white/45">مسجّل الدخول بـ</p>
            <p
              dir="ltr"
              className="text-xs font-bold text-white/85 truncate text-right"
            >
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={signOutAdmin}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/35 text-xs font-bold text-white/80 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
          <p
            dir="ltr"
            className="pt-1 text-center text-[10px] font-semibold text-white/40 tracking-wide"
          >
            Powered by{' '}
            <span className="text-[#FF8A3D] font-extrabold">
              ASAS Software Solutions
            </span>
          </p>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Sticky Header (Mobile 56px / Desktop 64px) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#0B0B0D]/92 backdrop-blur-md border-b border-white/[0.08]">
          <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="lg:hidden shrink-0">
                <BrandLogo size={30} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base lg:text-lg font-extrabold text-white truncate">
                  {currentMeta.label}
                </h1>
                <p className="hidden sm:block text-[11px] text-white/50 truncate">
                  {currentMeta.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Order Sound & Browser Notification Control */}
              <div ref={notifMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    unlockOrderAudio();
                    setNotifMenuOpen((prev) => !prev);
                  }}
                  title="إعدادات صوت وإشعارات الطلبات"
                  aria-label="إعدادات صوت وإشعارات الطلبات"
                  aria-expanded={notifMenuOpen}
                  className={`relative min-w-[40px] min-h-[40px] px-2.5 lg:px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    soundEnabled
                      ? 'bg-[#141417] border-[#FF6A13]/45 text-white hover:border-[#FF6A13]'
                      : 'bg-[#141417] border-white/10 text-white/50 hover:border-white/25'
                  }`}
                >
                  {soundEnabled ? (
                    <Bell className="w-4 h-4 text-[#FF6A13]" />
                  ) : (
                    <BellOff className="w-4 h-4" />
                  )}
                  <span className="hidden lg:inline">
                    {soundEnabled ? 'التنبيهات' : 'مكتوم'}
                  </span>
                  {soundEnabled && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-emerald-400"
                    />
                  )}
                </button>

                {notifMenuOpen && (
                  <div className="absolute left-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-[#141417] border border-white/15 shadow-2xl p-4 space-y-3 z-50 text-right">
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
                      <p className="text-xs font-extrabold text-white">
                        إشعارات الطلبات الجديدة
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotifMenuOpen(false)}
                        aria-label="إغلاق"
                        className="w-6 h-6 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleSound}
                      className={`w-full min-h-[42px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold transition-colors ${
                        soundEnabled
                          ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                          : 'bg-[#0B0B0D] border-white/10 text-white/65'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {soundEnabled ? (
                          <Volume2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <VolumeX className="w-4 h-4 text-white/45" />
                        )}
                        <span>صوت تنبيه الطلبات</span>
                      </span>
                      <span className="text-[11px] font-extrabold">
                        {soundEnabled ? 'مفعّل' : 'مكتوم'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTestSound}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>اختبار صوت الجرس الآن</span>
                    </button>

                    {notifPerm === 'granted' ? (
                      <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300">
                        ✓ إشعارات المتصفح المنبثقة مفعّلة (تظهر حتى لو التبويب في الخلفية).
                      </div>
                    ) : notifPerm === 'denied' ? (
                      <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-[11px] text-rose-200 leading-relaxed">
                        إذن إشعارات المتصفح مرفوض. يمكنك تفعيله من أيقونة القفل بجانب رابط الموقع.
                      </div>
                    ) : notifPerm === 'default' ? (
                      <button
                        type="button"
                        onClick={handleEnableBrowserNotif}
                        className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-[#0B0B0D] border border-white/15 hover:border-[#FF6A13]/70 text-white/85 text-xs font-bold transition-colors"
                      >
                        تفعيل إشعارات المتصفح بالخلفية
                      </button>
                    ) : (
                      <p className="text-[11px] text-white/50 leading-relaxed">
                        صوت التنبيه يعمل تلقائيًا داخل لوحة التحكم عند وصول أي طلب جديد.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {devMessage.enabled && devMessage.body.trim() && (
                <button
                  type="button"
                  onClick={() => setShowDevMessage(true)}
                  title={devMessage.title || 'رسالة من المطور'}
                  aria-label="عرض رسالة المطور"
                  className="min-w-[40px] min-h-[40px] px-2.5 lg:px-3.5 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/45 hover:bg-[#FF6A13]/25 text-xs font-bold text-[#FF9A56] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">رسالة المطور</span>
                </button>
              )}

              <button
                type="button"
                disabled={refreshing}
                onClick={handleRefreshAll}
                title="تحديث البيانات"
                aria-label="تحديث البيانات"
                className="min-w-[40px] min-h-[40px] px-2.5 lg:px-3.5 rounded-xl bg-[#141417] border border-white/10 hover:border-[#FF6A13]/60 text-xs font-bold text-white/85 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#FF6A13]' : ''}`}
                />
                <span className="hidden lg:inline">تحديث</span>
              </button>

              <button
                type="button"
                onClick={onBackHome}
                title="عرض المتجر"
                aria-label="عرض المتجر"
                className="min-w-[40px] min-h-[40px] px-2.5 lg:px-3.5 rounded-xl bg-[#141417] border border-white/10 hover:border-[#FF6A13]/60 text-xs font-bold text-white/85 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowRight className="w-4 h-4 text-[#FF6A13]" />
                <span className="hidden sm:inline">المتجر</span>
              </button>

              {supportWaUrl && (
                <a
                  href={supportWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={supportLabel}
                  aria-label={supportLabel}
                  className="lg:hidden min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-[#25D366]/12 border border-[#25D366]/35 text-[#4ADE80] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Headphones className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{supportLabel}</span>
                </a>
              )}

              <button
                type="button"
                onClick={signOutAdmin}
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
                className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 text-white/80 hover:text-rose-200 flex items-center justify-center transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-24 lg:pb-12 space-y-5 sm:space-y-6">
          {/* Active Admin Maintenance Banner */}
          {isAdminMaintenanceActive(adminMaintenance) && (
            <div className="rounded-2xl border bg-amber-950/35 border-amber-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Wrench className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs sm:text-sm text-amber-100">
                  <p className="font-extrabold">
                    وضع الصيانة مفعّل حاليًا للزوار
                  </p>
                  <p className="text-xs opacity-85">
                    الزوار يشاهدون شاشة الصيانة الآن، ولوحة التحكم مفتوحة لك لإدارة الطلبات أو فتح المتجر في أي وقت.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsSubTab('maintenance');
                  handleSelectTab('settings');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1A1200] text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors"
              >
                التحكم في الصيانة
              </button>
            </div>
          )}

          {/* Subscription Expiry / Renewal Warning Banner */}
          {(subStatus.isExpiringSoon || subStatus.isExpired) && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                subStatus.isExpired
                  ? 'bg-rose-950/40 border-rose-500/45 text-rose-100'
                  : 'bg-amber-950/35 border-amber-500/40 text-amber-100'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    subStatus.isExpired ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
                <div className="space-y-0.5 text-xs sm:text-sm">
                  <p className="font-extrabold">
                    {subStatus.isExpired
                      ? `انتهت فترة اشتراك ${siteConfig.subscriptionPlan || 'الموقع'}`
                      : `تنبيه: اشتراك ${siteConfig.subscriptionPlan || 'الموقع'} ينتهي قريبًا`}
                  </p>
                  <p className="text-xs opacity-85">
                    {subStatus.isExpired
                      ? `تاريخ الانتهاء: ${subStatus.formattedDate} — يرجى التجديد لتفادي إيقاف الخدمة.`
                      : `تاريخ الانتهاء: ${subStatus.formattedDate} (متبقي ${subStatus.daysLeft} ${subStatus.daysLeft === 1 ? 'يوم' : 'أيام'}).`}
                  </p>
                </div>
              </div>
              <a
                href={renewalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  subStatus.isExpired
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-[#1A1200]'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>تجديد الاشتراك الآن</span>
              </a>
            </div>
          )}

          {/* Interactive KPI Summary Row on Orders view */}
          {effectiveTab === 'orders' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setOrderStatusFilter('all')}
                className={`text-right rounded-2xl border p-4 sm:p-5 transition-colors ${
                  orderStatusFilter === 'all'
                    ? 'bg-[#17171B] border-white/25'
                    : 'bg-[#141417] border-white/[0.08] hover:border-white/20'
                }`}
              >
                <p className="text-xs font-semibold text-white/55">
                  إجمالي الطلبات
                </p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                  {orders.length}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setOrderStatusFilter('new')}
                className={`text-right rounded-2xl border p-4 sm:p-5 transition-colors ${
                  orderStatusFilter === 'new'
                    ? 'bg-[#FF6A13]/12 border-[#FF6A13]'
                    : 'bg-[#141417] border-white/[0.08] hover:border-[#FF6A13]/50'
                }`}
              >
                <p className="text-xs font-semibold text-[#FF8A3D]">
                  طلبات جديدة
                </p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#FF6A13] tabular-nums">
                  {newOrdersCount}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setOrderStatusFilter('in_production')}
                className={`text-right rounded-2xl border p-4 sm:p-5 transition-colors ${
                  orderStatusFilter === 'in_production'
                    ? 'bg-sky-500/12 border-sky-400/70'
                    : 'bg-[#141417] border-white/[0.08] hover:border-sky-400/40'
                }`}
              >
                <p className="text-xs font-semibold text-white/55">
                  جاري التنفيذ
                </p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-sky-300 tabular-nums">
                  {inProdCount}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectTab('products')}
                className="text-right rounded-2xl bg-[#141417] border border-white/[0.08] hover:border-emerald-400/40 p-4 sm:p-5 transition-colors"
              >
                <p className="text-xs font-semibold text-white/55">
                  المنتجات النشطة
                </p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-emerald-300 tabular-nums">
                  {activeProductsCount}
                </p>
              </button>
            </div>
          )}

          {/* Active Section View */}
          {effectiveTab === 'orders' && (
            <AdminOrdersTab
              orders={orders}
              paymentMethods={adminPayments}
              productCosts={productCosts}
              loading={ordersLoading}
              error={ordersError}
              aiCheckEnabled={aiCheckEnabled}
              statusFilter={orderStatusFilter}
              onStatusFilterChange={setOrderStatusFilter}
              onNotify={notify}
            />
          )}

          {effectiveTab === 'products' && (
            <div className="space-y-4">
              {siteConfig.showPrices === false && (
                <div className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs sm:text-sm font-bold text-amber-200">
                  تنبيه: إظهار الأسعار في المتجر معطّل حاليًا من إعدادات المطور، لذلك لن تظهر أسعار المنتجات للزوار حتى يتم تفعيلها.
                </div>
              )}
              <AdminProductsTab
                products={adminProducts}
                productCosts={productCosts}
                loading={productsLoading}
                onReload={loadProducts}
                onCostSaved={handleCostSaved}
                onNotify={notify}
              />
            </div>
          )}

          {effectiveTab === 'promos' && (
            <AdminPromosTab
              promos={adminPromos}
              products={adminProducts}
              loading={promosLoading}
              onReload={loadPromos}
              onNotify={notify}
            />
          )}

          {effectiveTab === 'reviews' && (
            <AdminReviewsTab
              submissions={reviewSubmissions}
              published={publishedReviews}
              products={adminProducts}
              loading={reviewsLoading}
              onReloadPublished={loadPublishedReviews}
              onNotify={notify}
            />
          )}

          {effectiveTab === 'shipping' && shippingEnabled && (
            <AdminShippingTab
              zones={shippingZones}
              loading={shippingLoading}
              onReload={loadShippingZones}
              onNotify={notify}
            />
          )}

          {effectiveTab === 'profits' && profitsEnabled && (
            <AdminProfitsTab
              orders={orders}
              productCosts={productCosts}
              onGoToOrders={() => handleSelectTab('orders')}
            />
          )}

          {effectiveTab === 'branding' && (
            <AdminBrandingTab onNotify={notify} />
          )}

          {effectiveTab === 'settings' && (
            <div className="space-y-5">
              <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#141417] border border-white/10 gap-1">
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('payments')}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    settingsSubTab === 'payments'
                      ? 'bg-[#FF6A13] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>طرق الدفع</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('maintenance')}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    settingsSubTab === 'maintenance'
                      ? 'bg-[#FF6A13] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  <span>وضع الصيانة</span>
                  {isAdminMaintenanceActive(adminMaintenance) && (
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('admins')}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    settingsSubTab === 'admins'
                      ? 'bg-[#FF6A13] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>المشرفون</span>
                </button>
              </div>

              {settingsSubTab === 'payments' ? (
                <AdminPaymentsTab
                  methods={adminPayments}
                  loading={paymentsLoading}
                  onReload={loadPayments}
                  onNotify={notify}
                />
              ) : settingsSubTab === 'maintenance' ? (
                <AdminMaintenanceCard onNotify={notify} />
              ) : (
                <AdminAdminsTab
                  admins={adminEmails}
                  bootstrapEnabled={bootstrapEnabled}
                  currentEmail={user.email ?? ''}
                  loading={adminsLoading}
                  onReload={loadAdmins}
                  onNotify={notify}
                />
              )}
            </div>
          )}

          <p
            dir="ltr"
            className="lg:hidden pt-4 text-center text-[11px] font-semibold text-white/40 tracking-wide"
          >
            Powered by{' '}
            <span className="text-[#FF8A3D] font-extrabold">
              ASAS Software Solutions
            </span>
          </p>
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Navigation (4 Primary Tabs + Grouped "More" Menu) */}
      <nav
        aria-label="تنقل لوحة التحكم على الموبايل"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F0F12]/95 backdrop-blur-md border-t border-white/[0.09] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {MOBILE_PRIMARY_TABS.map((key) => {
            const item = visibleNavItems.find((i) => i.key === key);
            if (!item) return null;
            const Icon = item.icon;
            const active = effectiveTab === item.key && !mobileMoreOpen;
            const badgeCount =
              item.key === 'orders'
                ? newOrdersCount
                : item.key === 'reviews'
                  ? pendingReviewsCount
                  : 0;
            const showNewBadge = badgeCount > 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  handleSelectTab(item.key);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#FF6A13]'
                    : 'text-white/55 hover:text-white/85'
                }`}
              >
                <span className="relative">
                  <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />
                  {showNewBadge && (
                    <span className="absolute -top-1.5 -left-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6A13] text-white text-[10px] font-extrabold leading-[18px] text-center tabular-nums">
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMoreOpen((prev) => !prev)}
            aria-expanded={mobileMoreOpen}
            className={`relative h-full flex flex-col items-center justify-center gap-1 transition-colors ${
              mobileMoreOpen || !MOBILE_PRIMARY_TABS.includes(effectiveTab)
                ? 'text-[#FF6A13]'
                : 'text-white/55 hover:text-white/85'
            }`}
          >
            <span className="relative">
              <LayoutGrid
                className="w-[21px] h-[21px]"
                strokeWidth={mobileMoreOpen || !MOBILE_PRIMARY_TABS.includes(effectiveTab) ? 2.4 : 1.9}
              />
              {isAdminMaintenanceActive(adminMaintenance) && (
                <span className="absolute -top-0.5 -left-1 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-[#0F0F12]" />
              )}
            </span>
            <span className="text-[11px] font-bold leading-none whitespace-nowrap">
              المزيد
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Grouped "More" Drawer Sheet */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            role="dialog"
            aria-label="كل أقسام لوحة التحكم"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82vh] overflow-y-auto sidebar-scroll rounded-t-3xl bg-[#111115] border-t border-white/15 p-5 pb-8 space-y-5 text-right"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div>
                <h2 className="text-base font-extrabold text-white">كل أقسام لوحة التحكم</h2>
                <p className="text-[11px] text-white/50">اختر القسم المطلوب مباشرة</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="إغلاق القائمة"
                className="w-9 h-9 rounded-xl bg-white/[0.06] text-white/75 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {NAV_GROUPS.map((group) => {
              const items = visibleNavItems.filter((i) => i.group === group.key);
              if (items.length === 0) return null;
              return (
                <div key={group.key} className="space-y-2">
                  <p className="text-[11px] font-extrabold text-white/45 px-1">
                    {group.title}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = effectiveTab === item.key;
                      const count = getTabCount(item.key);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setMobileMoreOpen(false);
                            handleSelectTab(item.key);
                          }}
                          className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 border transition-colors ${
                            active
                              ? 'bg-[#FF6A13]/15 border-[#FF6A13] text-white'
                              : 'bg-[#18181D] border-white/[0.07] text-white/85'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={`w-5 h-5 shrink-0 ${
                                active ? 'text-[#FF6A13]' : 'text-white/55'
                              }`}
                            />
                            <span className="text-right min-w-0">
                              <span className="block text-sm font-bold truncate">
                                {item.label}
                              </span>
                              <span className="block text-[11px] text-white/45 truncate">
                                {item.description}
                              </span>
                            </span>
                          </span>
                          {count !== null && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FF6A13]/20 text-[#FF8A3D] text-xs font-extrabold tabular-nums shrink-0">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="pt-3 border-t border-white/[0.08] grid grid-cols-2 gap-2">
              {trackEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onOpenTrack();
                  }}
                  className="min-h-[42px] px-3 rounded-xl bg-white/[0.05] text-xs font-bold text-white/80 inline-flex items-center justify-center gap-1.5"
                >
                  <Search className="w-4 h-4 text-white/50" />
                  <span>تتبع الطلب</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  onBackHome();
                }}
                className="min-h-[42px] px-3 rounded-xl bg-white/[0.05] text-xs font-bold text-white/80 inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4 text-white/50" />
                <span>عرض المتجر</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live New Order Alert Banner */}
      {newOrderBanner && (
        <div
          role="alert"
          className="fixed top-16 lg:top-20 inset-x-4 sm:inset-x-auto sm:left-6 sm:w-96 z-50 rounded-2xl bg-[#1D120C] border border-[#FF6A13]/65 shadow-[0_18px_45px_-12px_rgba(255,106,19,0.55)] p-4 flex items-start gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FF6A13] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-extrabold text-white">
              وصل طلب جديد الآن!
            </p>
            <p className="text-xs text-white/80 leading-relaxed truncate">
              <span dir="ltr" className="text-[#FF8A3D] font-extrabold tabular-nums">
                {newOrderBanner.orderCode}
              </span>{' '}
              — {newOrderBanner.customerName}
            </p>
            <p className="text-[11px] text-white/60 truncate">
              {newOrderBanner.productName}
            </p>
            <button
              type="button"
              onClick={() => {
                setOrderStatusFilter('new');
                handleSelectTab('orders');
                setUnseenNewCount(0);
                setNewOrderBanner(null);
              }}
              className="mt-1.5 inline-flex items-center px-3 py-1 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-[11px] font-bold transition-colors"
            >
              عرض الطلب الجديد
            </button>
          </div>
          <button
            type="button"
            onClick={() => setNewOrderBanner(null)}
            aria-label="إغلاق إشعار الطلب"
            className="w-7 h-7 rounded-lg hover:bg-white/10 text-white/70 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 inset-x-4 lg:inset-x-auto lg:left-6 lg:max-w-md z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold shadow-2xl ${
            toast.isError
              ? 'bg-[#2A1014] border-rose-500/50 text-rose-100'
              : 'bg-[#0F241A] border-emerald-500/45 text-emerald-100'
          }`}
        >
          <span className="leading-snug">{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق التنبيه"
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {showDevMessage && devMessage.enabled && devMessage.body.trim() && (
        <DeveloperMessageModal
          message={devMessage}
          onClose={handleCloseDevMessage}
        />
      )}
    </div>
  );
}
