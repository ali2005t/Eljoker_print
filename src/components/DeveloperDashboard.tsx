import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  Copy,
  DatabaseBackup,
  Download,
  ExternalLink,
  Globe,
  Headphones,
  History,
  Link2,
  Loader2,
  Lock,
  LogOut,
  PauseCircle,
  Power,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  addAdminEmail,
  addDevEmail,
  exportFullBackupDeveloper,
  fetchAdminEmails,
  fetchAllPaymentMethodsAdmin,
  fetchAllProductCostsAdmin,
  fetchAllProductsAdmin,
  fetchAllShippingZonesAdmin,
  fetchAuditLogsDeveloper,
  fetchBootstrapOwnerEnabled,
  fetchDevEmails,
  removeAdminEmail,
  removeDevEmail,
  restoreBackupDeveloper,
  saveSiteConfigDeveloper,
  setBootstrapOwnerEnabled,
  subscribeOrdersAdmin,
} from '../lib/storeService';
import {
  EMAIL_KEY_PATTERN,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  buildDynamicWhatsAppUrl,
  formatEgp,
  getSubscriptionStatus,
  type AdminEmailRecord,
  type AuditLogRecord,
  type DevEmailRecord,
  type OrderRecord,
  type OrderStatus,
  type SiteConfig,
  type StoreBackupPayload,
} from '../types/store';
import { BrandLogo } from './BrandLogo';

export type DevTab = 'status' | 'site' | 'features' | 'stats' | 'logs' | 'access';

interface DeveloperDashboardProps {
  activeTab: DevTab;
  onTabChange: (tab: DevTab) => void;
  onOpenClientAdmin: () => void;
  onBackHome: () => void;
}

const DEV_NAV: Array<{
  key: DevTab;
  label: string;
  mobileLabel: string;
  desc: string;
  icon: typeof Power;
}> = [
  {
    key: 'status',
    label: 'حالة الموقع والصيانة',
    mobileLabel: 'الصيانة',
    desc: 'إغلاق الموقع مؤقتًا، إيقاف الطلبات، أو تفعيل شريط إعلان علوي.',
    icon: Power,
  },
  {
    key: 'site',
    label: 'بيانات الموقع والاتصال',
    mobileLabel: 'البيانات',
    desc: 'تعديل الاسم ورقم الواتساب والعنوان وروابط فيسبوك والخريطة مباشرة.',
    icon: Globe,
  },
  {
    key: 'features',
    label: 'الاشتراك والميزات والنسخ',
    mobileLabel: 'الاشتراك',
    desc: 'إدارة مدة الاشتراك، زر الدعم الفني، تفعيل الميزات، والنسخ الاحتياطي JSON.',
    icon: SlidersHorizontal,
  },
  {
    key: 'stats',
    label: 'الملخص والمكسب',
    mobileLabel: 'الأرباح',
    desc: 'قراءة فورية لمبيعات العميل وتكاليف المنتجات وصافي الربح.',
    icon: BarChart3,
  },
  {
    key: 'logs',
    label: 'سجل النشاط',
    mobileLabel: 'السجل',
    desc: 'سجل محمي غير قابل للتعديل لكل عمليات المطور وأدمن العميل.',
    icon: History,
  },
  {
    key: 'access',
    label: 'المشرفون والمطورون',
    mobileLabel: 'الصلاحيات',
    desc: 'تحكم كامل في إيميلات العميل وإيميلات المطورين المستقلة.',
    icon: Users,
  },
];

export function DeveloperDashboard({
  activeTab,
  onTabChange,
  onOpenClientAdmin,
  onBackHome,
}: DeveloperDashboardProps) {
  const {
    authReady,
    user,
    isDeveloper,
    authError,
    signInDeveloper,
    signOutAdmin,
    siteConfig,
  } = useStore();

  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [savingConfig, setSavingConfig] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [productCosts, setProductCosts] = useState<Record<string, number>>({});
  const [productsCount, setProductsCount] = useState(0);
  const [activeProductsCount, setActiveProductsCount] = useState(0);
  const [paymentsCount, setPaymentsCount] = useState(0);
  const [activePaymentsCount, setActivePaymentsCount] = useState(0);
  const [zonesCount, setZonesCount] = useState(0);
  const [activeZonesCount, setActiveZonesCount] = useState(0);
  const [clientAdmins, setClientAdmins] = useState<AdminEmailRecord[]>([]);
  const [bootstrapEnabled, setBootstrapEnabled] = useState(true);
  const [devEmails, setDevEmails] = useState<DevEmailRecord[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);

  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientLabel, setNewClientLabel] = useState('');
  const [newDevEmail, setNewDevEmail] = useState('');
  const [newDevLabel, setNewDevLabel] = useState('');
  const [busyEmail, setBusyEmail] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logRoleFilter, setLogRoleFilter] = useState<'all' | 'admin' | 'developer'>('all');

  // Backup / Restore state
  const [exportingBackup, setExportingBackup] = useState(false);
  const [restoringBackup, setRestoringBackup] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Partial<StoreBackupPayload> | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(
    null
  );

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const loadMeta = useCallback(async () => {
    if (!isDeveloper) return;
    setLoadingMeta(true);
    try {
      const [
        prods,
        pays,
        zones,
        costs,
        admins,
        boot,
        devs,
      ] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchAllPaymentMethodsAdmin(),
        fetchAllShippingZonesAdmin(),
        fetchAllProductCostsAdmin(),
        fetchAdminEmails(),
        fetchBootstrapOwnerEnabled(),
        fetchDevEmails(),
      ]);
      setProductsCount(prods.length);
      setActiveProductsCount(prods.filter((p) => p.active).length);
      setPaymentsCount(pays.length);
      setActivePaymentsCount(pays.filter((p) => p.active).length);
      setZonesCount(zones.length);
      setActiveZonesCount(zones.filter((z) => z.active).length);
      setProductCosts(costs);
      setClientAdmins(admins);
      setBootstrapEnabled(boot);
      setDevEmails(devs);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل بيانات النظام.',
        true
      );
    } finally {
      setLoadingMeta(false);
    }
  }, [isDeveloper, notify]);

  const loadLogs = useCallback(async () => {
    if (!isDeveloper) return;
    setLogsLoading(true);
    try {
      const list = await fetchAuditLogsDeveloper(120);
      setAuditLogs(list);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تحميل سجل النشاط.',
        true
      );
    } finally {
      setLogsLoading(false);
    }
  }, [isDeveloper, notify]);

  useEffect(() => {
    if (!authReady || !isDeveloper || !user) {
      setOrders([]);
      setAuditLogs([]);
      return;
    }
    loadMeta();
    loadLogs();
    const unsub = subscribeOrdersAdmin(
      (list) => setOrders(list),
      () => {}
    );
    return unsub;
  }, [authReady, isDeveloper, user, loadMeta, loadLogs]);

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      const payload = await exportFullBackupDeveloper();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `eljoker-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('تم تحميل النسخة الاحتياطية الكاملة (JSON) بنجاح.');
      void loadLogs();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر تصدير النسخة الاحتياطية.',
        true
      );
    } finally {
      setExportingBackup(false);
    }
  };

  const handlePickBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      notify('حجم ملف النسخة الاحتياطية كبير جدًا (الحد الأقصى 10MB).', true);
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('تنسيق الملف غير صالح.');
      }
      const candidate = parsed as Partial<StoreBackupPayload>;
      const hasAny =
        Boolean(candidate.siteConfig) ||
        Array.isArray(candidate.products) ||
        Array.isArray(candidate.shippingZones) ||
        Array.isArray(candidate.paymentMethods) ||
        Boolean(candidate.productCosts);
      if (!hasAny) {
        throw new Error('الملف لا يحتوي على بيانات نسخة احتياطية صالحة.');
      }
      setPendingRestore(candidate);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر قراءة ملف النسخة الاحتياطية.',
        true
      );
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoringBackup(true);
    try {
      const res = await restoreBackupDeveloper(pendingRestore);
      setPendingRestore(null);
      await Promise.all([loadMeta(), loadLogs()]);
      notify(
        `تمت الاستعادة: ${res.products} منتج · ${res.zones} منطقة شحن · ${res.payments} طريقة دفع · ${res.costs} تكلفة.`
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّرت استعادة النسخة الاحتياطية.',
        true
      );
    } finally {
      setRestoringBackup(false);
    }
  };

  const extendSubscriptionDays = (days: number) => {
    const raw = (draft.subscriptionExpiresAt || '').trim();
    const base = /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? (() => {
          const [y, m, d] = raw.split('-').map(Number);
          const candidate = new Date(y, m - 1, d);
          return candidate.getTime() > Date.now() ? candidate : new Date();
        })()
      : new Date();
    base.setDate(base.getDate() + days);
    const yyyy = base.getFullYear();
    const mm = String(base.getMonth() + 1).padStart(2, '0');
    const dd = String(base.getDate()).padStart(2, '0');
    setDraft({ ...draft, subscriptionExpiresAt: `${yyyy}-${mm}-${dd}` });
  };

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (logRoleFilter !== 'all' && entry.actorRole !== logRoleFilter) return false;
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        entry.actorEmail.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, logSearch, logRoleFilter]);

  const handleSaveConfig = async (
    nextConfig: SiteConfig,
    successMsg = 'تم حفظ الإعدادات وتطبيقها فورًا على الموقع.'
  ) => {
    setSavingConfig(true);
    try {
      await saveSiteConfigDeveloper(nextConfig);
      notify(successMsg);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذّر حفظ الإعدادات.',
        true
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddClientAdmin = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newClientEmail.trim().toLowerCase();
    if (!EMAIL_KEY_PATTERN.test(clean)) {
      notify('أدخل إيميل جوجل صحيح.', true);
      return;
    }
    setBusyEmail(clean);
    try {
      await addAdminEmail(clean, newClientLabel.trim() || 'مشرف متجر');
      setNewClientEmail('');
      setNewClientLabel('');
      await loadMeta();
      notify(`تمت إضافة "${clean}" كأدمن للعميل.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّرت الإضافة.', true);
    } finally {
      setBusyEmail('');
    }
  };

  const handleAddDev = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newDevEmail.trim().toLowerCase();
    if (!EMAIL_KEY_PATTERN.test(clean)) {
      notify('أدخل إيميل جوجل صحيح.', true);
      return;
    }
    setBusyEmail(clean);
    try {
      await addDevEmail(clean, newDevLabel.trim() || 'مطور الموقع');
      setNewDevEmail('');
      setNewDevLabel('');
      await loadMeta();
      notify(`تمت إضافة "${clean}" لصلاحيات المطور.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّرت الإضافة.', true);
    } finally {
      setBusyEmail('');
    }
  };

  const handleCopyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      notify('تم النسخ بنجاح.');
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      notify('تعذّر النسخ تلقائيًا.', true);
    }
  };

  const profitSummary = useMemo(() => {
    let grossRevenue = 0;
    let paidRevenue = 0;
    let pendingRevenue = 0;
    let shippingTotal = 0;
    let totalCost = 0;
    let activeOrders = 0;
    let cancelledOrders = 0;
    let missingCostOrders = 0;

    const statusCounts: Record<OrderStatus, number> = {
      new: 0,
      reviewing: 0,
      in_production: 0,
      shipped: 0,
      completed: 0,
      cancelled: 0,
    };

    const methodMap = new Map<string, { name: string; count: number; total: number }>();
    const productMap = new Map<
      string,
      { name: string; orders: number; qty: number; revenue: number; cost: number; profit: number }
    >();

    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
      if (o.status === 'cancelled') {
        cancelledOrders += 1;
        continue;
      }
      activeOrders += 1;
      const orderTotal = Math.max(0, Number(o.estimatedTotal) || 0);
      const ship = Math.max(0, Number(o.shippingFee) || 0);
      const explicitCost = Math.max(0, Number(o.orderCost) || 0);
      const fallbackCost = (productCosts[o.productId] ?? 0) * Math.max(1, Number(o.quantityCount) || 1);
      const effectiveCost = explicitCost > 0 ? explicitCost : fallbackCost;
      if (orderTotal > 0 && effectiveCost <= 0) {
        missingCostOrders += 1;
      }

      grossRevenue += orderTotal;
      shippingTotal += ship;
      totalCost += effectiveCost;
      if (o.paymentStatus === 'paid') {
        paidRevenue += orderTotal;
      } else {
        pendingRevenue += orderTotal;
      }

      const methodName = o.paymentMethodName || 'غير محدد';
      const prevM = methodMap.get(methodName) ?? { name: methodName, count: 0, total: 0 };
      prevM.count += 1;
      prevM.total += orderTotal;
      methodMap.set(methodName, prevM);

      const prodKey = o.productId || o.productName;
      const prodRev = orderTotal > 0 ? Math.max(0, orderTotal - ship) : 0;
      const prodProfit = orderTotal > 0 ? prodRev - effectiveCost : 0;
      const prevP = productMap.get(prodKey) ?? {
        name: o.productName || 'منتج',
        orders: 0,
        qty: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      prevP.orders += 1;
      prevP.qty += Math.max(1, Number(o.quantityCount) || 1);
      prevP.revenue += prodRev;
      prevP.cost += effectiveCost;
      prevP.profit += prodProfit;
      productMap.set(prodKey, prevP);
    }

    const productRevenue = Math.max(0, grossRevenue - shippingTotal);
    const netProfit = productRevenue - totalCost;
    const marginPercent = productRevenue > 0 ? (netProfit / productRevenue) * 100 : 0;

    return {
      activeOrders,
      cancelledOrders,
      missingCostOrders,
      grossRevenue,
      productRevenue,
      paidRevenue,
      pendingRevenue,
      shippingTotal,
      totalCost,
      netProfit,
      marginPercent,
      statusCounts,
      byMethod: Array.from(methodMap.values()).sort((a, b) => b.total - a.total || b.count - a.count),
      topProducts: Array.from(productMap.values())
        .sort((a, b) => b.profit - a.profit || b.revenue - a.revenue)
        .slice(0, 6),
    };
  }, [orders, productCosts]);

  const handleExportCsv = () => {
    if (orders.length === 0) {
      notify('لا توجد طلبات للتصدير حاليًا.', true);
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'رقم الطلب',
      'الحالة',
      'حالة الدفع',
      'اسم العميل',
      'الهاتف',
      'المحافظة',
      'المنتج',
      'الكمية',
      'الإجمالي',
      'الشحن',
      'التكلفة',
      'صافي المكسب',
      'طريقة الدفع',
    ];
    const lines = [headers.map(esc).join(',')];
    for (const o of orders) {
      const total = Math.max(0, Number(o.estimatedTotal) || 0);
      const ship = Math.max(0, Number(o.shippingFee) || 0);
      const explicitCost = Math.max(0, Number(o.orderCost) || 0);
      const cost =
        explicitCost > 0
          ? explicitCost
          : (productCosts[o.productId] ?? 0) * Math.max(1, Number(o.quantityCount) || 1);
      const net = o.status === 'cancelled' || total <= 0 ? 0 : total - ship - cost;
      lines.push(
        [
          o.orderCode,
          ORDER_STATUS_META[o.status].label,
          PAYMENT_STATUS_META[o.paymentStatus].label,
          o.customerName,
          o.customerPhone,
          o.governorate,
          o.productName,
          o.quantityCount,
          total,
          ship,
          Math.round(cost),
          Math.round(net),
          o.paymentMethodName,
        ]
          .map(esc)
          .join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eljoker-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('تم تحميل ملف Excel/CSV للطلبات.');
  };

  const baseOrigin =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

  const formatTimestamp = (val: unknown): string => {
    if (!val || typeof val !== 'object') return 'غير مسجّل بعد';
    const maybe = val as { seconds?: number; toDate?: () => Date };
    try {
      const d =
        typeof maybe.toDate === 'function'
          ? maybe.toDate()
          : typeof maybe.seconds === 'number'
            ? new Date(maybe.seconds * 1000)
            : null;
      if (!d) return 'غير مسجّل بعد';
      return new Intl.DateTimeFormat('ar-EG', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(d);
    } catch {
      return 'غير مسجّل بعد';
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-3 text-white/70 px-4">
        <Loader2 className="w-7 h-7 animate-spin text-[#FF6A13]" />
        <p className="text-sm font-bold">جاري التحقق من صلاحية المطور...</p>
      </div>
    );
  }

  if (!user || !isDeveloper) {
    return (
      <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[520px] h-[320px] rounded-full bg-[#FF6A13]/[0.07] blur-[120px]"
        />
        <div className="relative w-full max-w-md rounded-2xl bg-[#111114] border border-white/10 p-6 sm:p-9 space-y-6 text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#0B0B0D] border border-[#FF6A13]/40 flex items-center justify-center">
              <Terminal className="w-7 h-7 text-[#FF6A13]" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white">
                لوحة تحكم <span className="text-[#FF6A13]">المطور</span>
              </h1>
              <p className="mt-1.5 text-xs text-white/55">
                وصول خاص ومستقل للتحكم في الموقع وحالة الصيانة والبيانات
              </p>
            </div>
          </div>

          {user && !isDeveloper ? (
            <div className="p-4 rounded-xl bg-rose-500/12 border border-rose-500/35 text-right space-y-2">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>غير مصرّح لك بالدخول</span>
              </div>
              <p className="text-xs text-white/75 leading-relaxed">
                الحساب{' '}
                <span dir="ltr" className="font-bold text-white">
                  {user.email}
                </span>{' '}
                لا يملك صلاحية المطور.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.08] text-xs text-white/60 leading-relaxed">
              <Lock className="w-4 h-4 text-[#FF6A13] mx-auto mb-2" />
              هذه اللوحة مخفية ومستقلة تمامًا عن لوحة تحكم العميل. سجّل الدخول
              بحساب المطور فقط للوصول لإعدادات الموقع ووضع الصيانة.
            </div>
          )}

          {authError && (
            <p className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-200">
              {authError}
            </p>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={signInDeveloper}
              className="w-full min-h-[48px] rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm transition-colors"
            >
              تسجيل الدخول بحساب جوجل للمطور
            </button>

            {user && (
              <button
                type="button"
                onClick={signOutAdmin}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-white/85 font-bold text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackHome}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 text-white/70 hover:text-white font-bold text-sm transition-colors"
            >
              <ArrowRight className="w-4 h-4 text-[#FF6A13]" />
              <span>العودة للموقع</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentMeta = DEV_NAV.find((n) => n.key === activeTab) ?? DEV_NAV[0];

  return (
    <div className="min-h-screen bg-[#070709] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 sticky top-0 h-screen bg-[#0E0E11] border-l border-white/[0.08]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.07]">
          <BrandLogo size={32} />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white truncate">
              لوحة <span className="text-[#FF6A13]">المطور</span>
            </p>
            <p className="text-[11px] text-white/45 truncate">
              {siteConfig.brandName}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1.5 overflow-y-auto">
          {DEV_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTabChange(item.key)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-sm font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FF6A13] text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-white/[0.07] space-y-1">
            <button
              type="button"
              onClick={onOpenClientAdmin}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#FF6A13]" />
              <span>لوحة تحكم العميل</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0 text-white/45" />
              <span>عرض المتجر</span>
            </button>
          </div>
        </nav>

        <div className="p-3.5 border-t border-white/[0.07] space-y-2.5">
          <p
            dir="ltr"
            className="px-2 text-xs font-bold text-white/70 truncate text-right"
          >
            {user.email}
          </p>
          <button
            type="button"
            onClick={signOutAdmin}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-white/[0.05] hover:bg-rose-500/15 border border-white/[0.08] text-xs font-bold text-white/80 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#070709]/92 backdrop-blur-md border-b border-white/[0.08]">
          <div className="h-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-base lg:text-lg font-extrabold text-white truncate">
                {currentMeta.label}
              </h1>
              <p className="hidden sm:block text-[11px] text-white/50 truncate">
                {currentMeta.desc}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={loadMeta}
                title="تحديث"
                aria-label="تحديث"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#111114] border border-white/10 hover:border-[#FF6A13]/60 flex items-center justify-center text-white/80"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingMeta ? 'animate-spin text-[#FF6A13]' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={onOpenClientAdmin}
                className="min-h-[40px] px-3 rounded-xl bg-[#111114] border border-white/10 hover:border-[#FF6A13]/60 text-xs font-bold text-white/85 whitespace-nowrap hidden sm:inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A13]" />
                <span>لوحة العميل</span>
              </button>
              <button
                type="button"
                onClick={signOutAdmin}
                aria-label="تسجيل الخروج"
                className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white/80"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-12 space-y-6">
          {/* STATUS / MAINTENANCE TAB */}
          {activeTab === 'status' && (
            <div className="space-y-5">
              {/* Live Site Status Overview Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`rounded-2xl border p-4 ${
                    siteConfig.maintenanceMode
                      ? 'bg-rose-950/35 border-rose-500/45'
                      : 'bg-emerald-950/25 border-emerald-500/30'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-white/55">حالة المتجر</p>
                  <p
                    className={`mt-1 text-sm font-extrabold ${
                      siteConfig.maintenanceMode ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {siteConfig.maintenanceMode ? 'مغلق (وضع الصيانة)' : 'يعمل ومتاح للجميع'}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-4 ${
                    siteConfig.ordersPaused
                      ? 'bg-amber-950/30 border-amber-500/40'
                      : 'bg-[#111114] border-white/10'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-white/55">استقبال الطلبات</p>
                  <p
                    className={`mt-1 text-sm font-extrabold ${
                      siteConfig.ordersPaused ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {siteConfig.ordersPaused ? 'متوقف مؤقتًا' : 'مفتوح ويستقبل طلبات'}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#111114] border border-white/10 p-4">
                  <p className="text-[11px] font-semibold text-white/55">آخر تحديث لإعدادات الموقع</p>
                  <p className="mt-1 text-xs font-bold text-white/85 truncate">
                    {formatTimestamp(siteConfig.updatedAt)}
                  </p>
                  {siteConfig.updatedBy && (
                    <p dir="ltr" className="text-[10px] text-white/45 truncate text-right mt-0.5">
                      {siteConfig.updatedBy}
                    </p>
                  )}
                </div>
              </div>

              {/* Maintenance Switch Card */}
              <div
                className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${
                  draft.maintenanceMode
                    ? 'bg-rose-950/35 border-rose-500/50'
                    : 'bg-[#111114] border-white/10'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Power
                        className={`w-5 h-5 ${
                          draft.maintenanceMode
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                        }`}
                      />
                      <h2 className="text-base sm:text-lg font-extrabold text-white">
                        {draft.maintenanceMode
                          ? 'الموقع مغلق حاليًا (وضع الصيانة مفعّل)'
                          : 'الموقع يعمل ومتاح للعملاء'}
                      </h2>
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">
                      عند تفعيل وضع الصيانة، تظهر لكل الزوار شاشة صيانة أنيقة
                      وتظل لوحة المطور (#/dev) شغالة لك وحدك.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={savingConfig}
                    onClick={() => {
                      const next = {
                        ...draft,
                        maintenanceMode: !draft.maintenanceMode,
                      };
                      setDraft(next);
                      handleSaveConfig(
                        next,
                        next.maintenanceMode
                          ? 'تم إغلاق الموقع وتفعيل وضع الصيانة فورًا.'
                          : 'تم إعادة فتح الموقع للعملاء بنجاح.'
                      );
                    }}
                    className={`min-h-[46px] px-6 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap shrink-0 transition-colors ${
                      draft.maintenanceMode
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-rose-600 hover:bg-rose-500 text-white'
                    }`}
                  >
                    {draft.maintenanceMode
                      ? 'إعادة فتح الموقع الآن'
                      : 'تفعيل وضع الصيانة وإغلاق الموقع'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 pt-4 border-t border-white/[0.08]">
                  <div>
                    <label className="block text-xs font-bold text-white/75 mb-1.5">
                      رسالة الصيانة التي ستظهر للزوار
                    </label>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={draft.maintenanceMessage}
                      onChange={(e) =>
                        setDraft({ ...draft, maintenanceMessage: e.target.value })
                      }
                      className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white/75 mb-1.5">
                      ملاحظة إضافية (اختياري)
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={draft.maintenanceReturnNote}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          maintenanceReturnNote: e.target.value,
                        })
                      }
                      className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Pause Orders Card */}
              <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <PauseCircle
                        className={`w-5 h-5 ${
                          draft.ordersPaused
                            ? 'text-amber-400'
                            : 'text-white/50'
                        }`}
                      />
                      <h2 className="text-base font-extrabold text-white">
                        إيقاف استقبال طلبات جديدة مؤقتًا
                      </h2>
                    </div>
                    <p className="text-xs text-white/60">
                      الموقع والمنتجات تفضل شغالة للتصفح، لكن زر إرسال الطلبات
                      بيتوقف برسالة تنبيه واضحة للعميل.
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none shrink-0">
                    <input
                      type="checkbox"
                      checked={draft.ordersPaused}
                      onChange={(e) =>
                        setDraft({ ...draft, ordersPaused: e.target.checked })
                      }
                      className="w-5 h-5 accent-[#FF6A13]"
                    />
                    <span className="text-sm font-bold text-white">
                      {draft.ordersPaused ? 'الطلبات متوقفة' : 'الطلبات متاحة'}
                    </span>
                  </label>
                </div>

                <input
                  type="text"
                  maxLength={300}
                  value={draft.ordersPausedMessage}
                  onChange={(e) =>
                    setDraft({ ...draft, ordersPausedMessage: e.target.value })
                  }
                  placeholder="الرسالة التي تظهر للعميل عند إيقاف الطلبات"
                  className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              {/* Announcement Strip */}
              <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      شريط إعلان علوي بالموقع
                    </h2>
                    <p className="text-xs text-white/60">
                      اعرض خصم أو تنبيه مواعيد إجازة أعلى المتجر فورًا.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.announcementEnabled}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          announcementEnabled: e.target.checked,
                        })
                      }
                      className="w-5 h-5 accent-[#FF6A13]"
                    />
                    <span className="text-sm font-bold text-white">
                      {draft.announcementEnabled ? 'ظاهر' : 'مخفي'}
                    </span>
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={220}
                  value={draft.announcementText}
                  onChange={(e) =>
                    setDraft({ ...draft, announcementText: e.target.value })
                  }
                  placeholder="مثال: خصم 10% على طلبات الكميات خلال هذا الأسبوع!"
                  className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => handleSaveConfig(draft)}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white font-bold text-sm transition-colors"
                >
                  {savingConfig ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>حفظ جميع إعدادات الحالة</span>
                </button>
              </div>
            </div>
          )}

          {/* SITE DATA / CONTACT TAB */}
          {activeTab === 'site' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveConfig(draft, 'تم تحديث بيانات الموقع والاتصال فورًا.');
              }}
              className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-white/75 mb-1.5">
                    اسم البراند / المتجر
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={draft.brandName}
                    onChange={(e) =>
                      setDraft({ ...draft, brandName: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/75 mb-1.5">
                    رقم الواتساب المحلي (يتحدث في كل أزرار الموقع)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={30}
                    value={draft.whatsappLocal}
                    onChange={(e) =>
                      setDraft({ ...draft, whatsappLocal: e.target.value })
                    }
                    placeholder="01142288411"
                    className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/75 mb-1.5">
                    رابط صفحة الفيسبوك
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={300}
                    value={draft.facebookUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, facebookUrl: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-xs text-white outline-none text-left"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/75 mb-1.5">
                    رابط خرائط جوجل
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={300}
                    value={draft.mapsUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, mapsUrl: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-xs text-white outline-none text-left"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-white/75 mb-1.5">
                    العنوان المعروض للعملاء
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={draft.address}
                    onChange={(e) =>
                      setDraft({ ...draft, address: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-white/75 mb-1.5">
                    الدومين المعروض
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={160}
                    value={draft.domain}
                    onChange={(e) =>
                      setDraft({ ...draft, domain: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm transition-colors"
                >
                  {savingConfig ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>حفظ بيانات الموقع</span>
                </button>
              </div>
            </form>
          )}

          {/* SUBSCRIPTION, SUPPORT BUTTON, FEATURE FLAGS & BACKUP TAB */}
          {activeTab === 'features' && (() => {
            const sub = getSubscriptionStatus(draft);
            const supportPreviewUrl = draft.supportWhatsApp?.trim()
              ? buildDynamicWhatsAppUrl(
                  draft.supportWhatsApp,
                  `السلام عليكم، تجربة رابط الدعم الفني لموقع ${draft.brandName}.`
                )
              : '';
            const featureItems: Array<{
              key:
                | 'featureDirectOrder'
                | 'featureOrderTracking'
                | 'featureAiReceiptCheck'
                | 'featureShipping'
                | 'featureProfits';
              title: string;
              desc: string;
            }> = [
              {
                key: 'featureDirectOrder',
                title: 'الطلب المباشر من الموقع',
                desc: 'عند الإغلاق يتحوّل زر الطلب في صفحات المنتجات إلى طلب عبر واتساب فقط.',
              },
              {
                key: 'featureOrderTracking',
                title: 'صفحة تتبع الطلبات (#/track)',
                desc: 'إظهار أو إخفاء رابط وصفحة تتبع حالة الطلب في الهيدر والفوتر ولوحة العميل.',
              },
              {
                key: 'featureAiReceiptCheck',
                title: 'فحص إيصال التحويل بالذكاء الاصطناعي',
                desc: 'إظهار أو إخفاء زر «تحقق ذكي من الإيصال» داخل طلبات لوحة العميل.',
              },
              {
                key: 'featureShipping',
                title: 'نظام أسعار ومناطق الشحن',
                desc: 'تفعيل أو إخفاء اختيار المحافظة وحساب رسوم الشحن وتبويب الشحن عند العميل.',
              },
              {
                key: 'featureProfits',
                title: 'تبويب الأرباح والمكسب للعميل',
                desc: 'إظهار أو إخفاء قسم «الأرباح والمكسب» داخل لوحة تحكم العميل (ويظل ظاهرًا لك هنا).',
              },
            ];

            return (
              <div className="space-y-6">
                {/* Subscription & Expiry Card */}
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <CalendarClock className="w-5 h-5 text-[#FF6A13] shrink-0 mt-0.5" />
                      <div>
                        <h2 className="text-base font-extrabold text-white">
                          إدارة الاشتراك وتاريخ الانتهاء
                        </h2>
                        <p className="text-xs text-white/55 mt-0.5">
                          يعرض تنبيهًا تلقائيًا في لوحة العميل قبل الانتهاء، ويمكن قفل الموقع تلقائيًا عند الانتهاء.
                        </p>
                      </div>
                    </div>
                    <span
                      className={`self-start sm:self-center px-3 py-1 rounded-lg border text-xs font-extrabold whitespace-nowrap ${
                        !sub.hasExpiry
                          ? 'bg-white/[0.06] border-white/15 text-white/75'
                          : sub.isExpired
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                            : sub.isExpiringSoon
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      {!sub.hasExpiry
                        ? 'مفتوح بدون انتهاء'
                        : sub.isExpired
                          ? 'منتهي الصلاحية'
                          : sub.isExpiringSoon
                            ? `ينتهي خلال ${sub.daysLeft} يوم`
                            : `نشط · متبقي ${sub.daysLeft} يوم`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-white/75 mb-1.5">
                        اسم الباقة / الاشتراك
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={draft.subscriptionPlan}
                        onChange={(e) =>
                          setDraft({ ...draft, subscriptionPlan: e.target.value })
                        }
                        placeholder="الباقة الاحترافية"
                        className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white/75 mb-1.5">
                        تاريخ انتهاء الاشتراك
                      </label>
                      <input
                        type="date"
                        dir="ltr"
                        value={draft.subscriptionExpiresAt}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            subscriptionExpiresAt: e.target.value,
                          })
                        }
                        className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white/75 mb-1.5">
                        تنبيه العميل قبل (أيام)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={draft.subscriptionWarnDays}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            subscriptionWarnDays: Math.max(
                              0,
                              Math.min(90, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-white/50">تمديد سريع:</span>
                    {[
                      { label: '+30 يوم', days: 30 },
                      { label: '+90 يوم', days: 90 },
                      { label: '+سنة كاملة', days: 365 },
                    ].map((opt) => (
                      <button
                        key={opt.days}
                        type="button"
                        onClick={() => extendSubscriptionDays(opt.days)}
                        className="px-3 py-1.5 rounded-lg bg-[#0B0B0D] border border-white/15 hover:border-[#FF6A13] text-xs font-bold text-white/85 transition-colors"
                      >
                        {opt.label}
                      </button>
                    ))}
                    {draft.subscriptionExpiresAt && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, subscriptionExpiresAt: '' })}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-300"
                      >
                        إلغاء تاريخ الانتهاء
                      </button>
                    )}
                  </div>

                  <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0B0B0D] border border-white/[0.08] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.subscriptionAutoLock}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          subscriptionAutoLock: e.target.checked,
                        })
                      }
                      className="w-5 h-5 mt-0.5 accent-[#FF6A13] shrink-0"
                    />
                    <div>
                      <p className="text-sm font-bold text-white">
                        قفل المتجر ولوحة العميل تلقائيًا بعد انتهاء الاشتراك
                      </p>
                      <p className="text-xs text-white/55 mt-0.5">
                        لوحة المطور (#/dev) تظل مفتوحة لك دائمًا حتى بعد انتهاء المدة.
                      </p>
                    </div>
                  </label>
                </div>

                {/* ASAS Technical Support Button Config */}
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-2.5">
                    <Headphones className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-extrabold text-white">
                        زر الدعم الفني داخل لوحة العميل (ASAS)
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        يظهر للعميل زر مباشر لمراسلتك على واتساب لأي دعم فني أو تجديد. اترك الرقم فارغًا لإخفاء الزر.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-white/75 mb-1.5">
                        نص الزر
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={draft.supportLabel}
                        onChange={(e) =>
                          setDraft({ ...draft, supportLabel: e.target.value })
                        }
                        placeholder="دعم فني — ASAS"
                        className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-white/75 mb-1.5">
                        رقم واتساب المطور (للدعم الفني)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          maxLength={30}
                          value={draft.supportWhatsApp}
                          onChange={(e) =>
                            setDraft({ ...draft, supportWhatsApp: e.target.value })
                          }
                          placeholder="01142288411"
                          className="flex-1 rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left tabular-nums"
                        />
                        {supportPreviewUrl && (
                          <a
                            href={supportPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[42px] px-3 rounded-xl bg-[#25D366]/15 border border-[#25D366]/40 text-xs font-bold text-[#4ADE80] inline-flex items-center whitespace-nowrap"
                          >
                            تجربة
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feature Flags Card */}
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-2.5">
                    <SlidersHorizontal className="w-5 h-5 text-[#FF6A13] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-extrabold text-white">
                        مفاتيح تشغيل / إيقاف ميزات الموقع
                      </h2>
                      <p className="text-xs text-white/55 mt-0.5">
                        فعّل أو عطّل أي ميزة حسب باقة العميل بدون تعديل الكود.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-white/[0.07]">
                    {featureItems.map((item) => {
                      const enabled = draft[item.key] !== false;
                      return (
                        <div
                          key={item.key}
                          className="py-3.5 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white">{item.title}</p>
                            <p className="text-xs text-white/55 mt-0.5 leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            onClick={() =>
                              setDraft({ ...draft, [item.key]: !enabled })
                            }
                            className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${
                              enabled ? 'bg-[#FF6A13]' : 'bg-white/15'
                            }`}
                          >
                            <span
                              className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                                enabled ? 'right-1' : 'left-1'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingConfig}
                    onClick={() =>
                      handleSaveConfig(
                        draft,
                        'تم حفظ إعدادات الاشتراك والدعم والميزات وتطبيقها فورًا.'
                      )
                    }
                    className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white font-bold text-sm transition-colors"
                  >
                    {savingConfig ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>حفظ إعدادات الاشتراك والميزات</span>
                  </button>
                </div>

                {/* Full JSON Backup & Restore Card */}
                <div className="rounded-2xl bg-[#111114] border border-sky-500/30 p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-2.5">
                    <DatabaseBackup className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-extrabold text-white">
                        النسخ الاحتياطي الكامل والاستعادة (JSON)
                      </h2>
                      <p className="text-xs text-white/60 mt-0.5 leading-relaxed">
                        حمّل نسخة كاملة من إعدادات الموقع والمنتجات والتكاليف ومناطق الشحن وطرق الدفع والطلبات. الاستعادة لا تحذف ولا تستبدل الطلبات أبدًا لحماية بيانات العميل.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={exportingBackup}
                      onClick={handleExportBackup}
                      className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      {exportingBackup ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>تحميل نسخة احتياطية كاملة</span>
                    </button>

                    <input
                      ref={backupInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handlePickBackupFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={restoringBackup}
                      onClick={() => backupInputRef.current?.click()}
                      className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B0B0D] border border-white/15 hover:border-sky-400 text-white/90 text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Upload className="w-4 h-4 text-sky-400" />
                      <span>رفع ملف للاستعادة</span>
                    </button>
                  </div>

                  {pendingRestore && (
                    <div className="p-4 rounded-xl bg-sky-950/35 border border-sky-500/40 space-y-3">
                      <p className="text-xs sm:text-sm font-extrabold text-sky-200">
                        معاينة ملف الاستعادة قبل التنفيذ
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/80 tabular-nums">
                        {pendingRestore.siteConfig && <span>✓ إعدادات الموقع</span>}
                        {Array.isArray(pendingRestore.products) && (
                          <span>منتجات: {pendingRestore.products.length}</span>
                        )}
                        {Array.isArray(pendingRestore.shippingZones) && (
                          <span>مناطق شحن: {pendingRestore.shippingZones.length}</span>
                        )}
                        {Array.isArray(pendingRestore.paymentMethods) && (
                          <span>طرق دفع: {pendingRestore.paymentMethods.length}</span>
                        )}
                        {pendingRestore.productCosts && (
                          <span>تكاليف: {Object.keys(pendingRestore.productCosts).length}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-amber-200/90">
                        ملاحظة: سيتم تحديث الإعدادات والمنتجات والشحن والدفع والتكاليف فقط، ولن يتم مسح أو تعديل سجل الطلبات.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={restoringBackup}
                          onClick={handleConfirmRestore}
                          className="min-h-[40px] px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2"
                        >
                          {restoringBackup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>تأكيد الاستعادة الآن</span>
                        </button>
                        <button
                          type="button"
                          disabled={restoringBackup}
                          onClick={() => setPendingRestore(null)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] text-white/80 text-xs font-bold"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* STATS & PROFIT SUMMARY TAB */}
          {activeTab === 'stats' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-white/60">
                  إجمالي السجل:{' '}
                  <strong className="text-white tabular-nums">{orders.length}</strong> طلب (
                  <span className="text-emerald-300 tabular-nums">{profitSummary.activeOrders} نشط</span>
                  {profitSummary.cancelledOrders > 0 && (
                    <span className="text-rose-300 tabular-nums">
                      {' '}
                      · {profitSummary.cancelledOrders} ملغي
                    </span>
                  )}
                  )
                  {profitSummary.missingCostOrders > 0 && (
                    <span className="text-amber-300 mr-2 tabular-nums">
                      · {profitSummary.missingCostOrders} طلب بدون تكلفة مسجلة
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#111114] border border-white/15 hover:border-[#FF6A13] text-xs font-bold text-white transition-colors"
                >
                  <Download className="w-4 h-4 text-[#FF6A13]" />
                  <span>تصدير نسخة CSV / Excel</span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-4 sm:p-5">
                  <p className="text-xs text-white/55">إجمالي المبيعات (شامل الشحن)</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-white tabular-nums">
                    {profitSummary.grossRevenue > 0
                      ? formatEgp(profitSummary.grossRevenue)
                      : '0 ج.م'}
                  </p>
                  <p className="mt-1 text-[11px] text-white/45 tabular-nums">
                    صافي المنتجات: {new Intl.NumberFormat('ar-EG').format(Math.round(profitSummary.productRevenue))} ج.م
                  </p>
                </div>
                <div className="rounded-2xl bg-[#111114] border border-emerald-500/35 p-4 sm:p-5">
                  <p className="text-xs text-emerald-300">صافي المكسب التقديري</p>
                  <p
                    className={`mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums ${
                      profitSummary.netProfit < 0 ? 'text-rose-400' : 'text-emerald-300'
                    }`}
                  >
                    {new Intl.NumberFormat('ar-EG').format(
                      Math.round(profitSummary.netProfit)
                    )}{' '}
                    ج.م
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-200/70 tabular-nums">
                    هامش الربح: {Math.round(profitSummary.marginPercent)}%
                  </p>
                </div>
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-4 sm:p-5">
                  <p className="text-xs text-white/55">إجمالي التكاليف</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-rose-300 tabular-nums">
                    {new Intl.NumberFormat('ar-EG').format(
                      Math.round(profitSummary.totalCost)
                    )}{' '}
                    ج.م
                  </p>
                </div>
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-4 sm:p-5">
                  <p className="text-xs text-white/55">إجمالي رسوم الشحن</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-sky-300 tabular-nums">
                    {new Intl.NumberFormat('ar-EG').format(
                      Math.round(profitSummary.shippingTotal)
                    )}{' '}
                    ج.م
                  </p>
                </div>
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-4 sm:p-5">
                  <p className="text-xs text-white/55">المدفوع فعليًا</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-[#FF8A3D] tabular-nums">
                    {new Intl.NumberFormat('ar-EG').format(
                      Math.round(profitSummary.paidRevenue)
                    )}{' '}
                    ج.م
                  </p>
                </div>
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-4 sm:p-5">
                  <p className="text-xs text-white/55">مبالغ معلّقة غير محصّلة</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-amber-300 tabular-nums">
                    {new Intl.NumberFormat('ar-EG').format(
                      Math.round(profitSummary.pendingRevenue)
                    )}{' '}
                    ج.م
                  </p>
                </div>
              </div>

              {/* Breakdown Grid: Statuses + Payment Methods */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-white">توزيع حالات الطلبات</h3>
                  <div className="space-y-2.5">
                    {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((statusKey) => {
                      const count = profitSummary.statusCounts[statusKey] ?? 0;
                      const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
                      return (
                        <div key={statusKey} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white/80">
                              {ORDER_STATUS_META[statusKey].label}
                            </span>
                            <span className="text-white/55 tabular-nums">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#FF6A13]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-white">المبيعات حسب طريقة الدفع</h3>
                  {profitSummary.byMethod.length === 0 ? (
                    <p className="text-xs text-white/50 py-4">لا توجد طلبات مسجّلة بعد.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {profitSummary.byMethod.map((m) => (
                        <div
                          key={m.name}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-white/[0.07]"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{m.name}</p>
                            <p className="text-[11px] text-white/45 tabular-nums">
                              {m.count} طلب
                            </p>
                          </div>
                          <p className="text-sm font-extrabold text-[#FF8A3D] tabular-nums shrink-0">
                            {new Intl.NumberFormat('ar-EG').format(Math.round(m.total))} ج.م
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Top Products */}
              {profitSummary.topProducts.length > 0 && (
                <div className="rounded-2xl bg-[#111114] border border-white/10 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/[0.08]">
                    <h3 className="text-sm font-extrabold text-white">أعلى المنتجات ربحًا ومبيعًا</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs min-w-[500px]">
                      <thead className="bg-[#0B0B0D] text-white/50">
                        <tr>
                          <th className="py-2.5 px-4 font-bold">المنتج</th>
                          <th className="py-2.5 px-3 font-bold">الطلبات</th>
                          <th className="py-2.5 px-3 font-bold">الكمية</th>
                          <th className="py-2.5 px-3 font-bold">المبيعات</th>
                          <th className="py-2.5 px-3 font-bold">التكلفة</th>
                          <th className="py-2.5 px-4 font-bold">المكسب</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {profitSummary.topProducts.map((p) => (
                          <tr key={p.name}>
                            <td className="py-2.5 px-4 font-bold text-white">{p.name}</td>
                            <td className="py-2.5 px-3 text-white/70 tabular-nums">{p.orders}</td>
                            <td className="py-2.5 px-3 text-white/70 tabular-nums">{p.qty}</td>
                            <td className="py-2.5 px-3 text-white/85 tabular-nums">
                              {new Intl.NumberFormat('ar-EG').format(Math.round(p.revenue))} ج.م
                            </td>
                            <td className="py-2.5 px-3 text-amber-300 tabular-nums">
                              {new Intl.NumberFormat('ar-EG').format(Math.round(p.cost))} ج.م
                            </td>
                            <td
                              className={`py-2.5 px-4 font-extrabold tabular-nums ${
                                p.profit < 0 ? 'text-rose-400' : 'text-emerald-300'
                              }`}
                            >
                              {new Intl.NumberFormat('ar-EG').format(Math.round(p.profit))} ج.م
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Recent Orders Mini-Feed */}
              {orders.length > 0 && (
                <div className="rounded-2xl bg-[#111114] border border-white/10 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-white">أحدث الطلبات المسجّلة</h3>
                    <span className="text-[11px] text-white/45 tabular-nums">
                      آخر {Math.min(8, orders.length)} طلبات
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs min-w-[680px]">
                      <thead className="bg-[#0B0B0D] text-white/50">
                        <tr>
                          <th className="py-2.5 px-4 font-bold">الطلب</th>
                          <th className="py-2.5 px-3 font-bold">العميل</th>
                          <th className="py-2.5 px-3 font-bold">المنتج</th>
                          <th className="py-2.5 px-3 font-bold">الإجمالي</th>
                          <th className="py-2.5 px-3 font-bold">الشحن</th>
                          <th className="py-2.5 px-3 font-bold">المكسب</th>
                          <th className="py-2.5 px-4 font-bold">الحالة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {orders.slice(0, 8).map((o) => {
                          const total = Math.max(0, Number(o.estimatedTotal) || 0);
                          const ship = Math.max(0, Number(o.shippingFee) || 0);
                          const explicitCost = Math.max(0, Number(o.orderCost) || 0);
                          const cost =
                            explicitCost > 0
                              ? explicitCost
                              : (productCosts[o.productId] ?? 0) * Math.max(1, Number(o.quantityCount) || 1);
                          const net = total > 0 ? total - ship - cost : 0;
                          return (
                            <tr key={o.id}>
                              <td className="py-2.5 px-4">
                                <span dir="ltr" className="font-extrabold text-[#FF6A13] tabular-nums block text-right">
                                  {o.orderCode}
                                </span>
                                <span className="text-[10px] text-white/45">
                                  {formatTimestamp(o.createdAt)}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="font-semibold text-white block">{o.customerName}</span>
                                <span dir="ltr" className="text-[10px] text-white/50 tabular-nums block text-right">
                                  {o.customerPhone}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-white/80">
                                {o.productName} <span className="text-white/45 tabular-nums">×{o.quantityCount}</span>
                              </td>
                              <td className="py-2.5 px-3 font-bold text-white tabular-nums">
                                {total > 0 ? formatEgp(total) : 'غير مسعّر'}
                              </td>
                              <td className="py-2.5 px-3 text-sky-300 tabular-nums">
                                {ship > 0 ? formatEgp(ship) : '0 ج.م'}
                              </td>
                              <td
                                className={`py-2.5 px-3 font-extrabold tabular-nums ${
                                  o.status === 'cancelled' || total <= 0
                                    ? 'text-white/35'
                                    : net < 0
                                      ? 'text-rose-400'
                                      : 'text-emerald-300'
                                }`}
                              >
                                {o.status === 'cancelled' || total <= 0
                                  ? '—'
                                  : `${new Intl.NumberFormat('ar-EG').format(Math.round(net))} ج.م`}
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap ${ORDER_STATUS_META[o.status].className}`}
                                >
                                  {ORDER_STATUS_META[o.status].label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Database Totals */}
              <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-2xl font-extrabold text-white tabular-nums">
                    {activeProductsCount}/{productsCount}
                  </p>
                  <p className="text-xs text-white/55 mt-1">منتجات نشطة / إجمالي</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white tabular-nums">
                    {activeZonesCount}/{zonesCount}
                  </p>
                  <p className="text-xs text-white/55 mt-1">مناطق شحن مفعّلة</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white tabular-nums">
                    {activePaymentsCount}/{paymentsCount}
                  </p>
                  <p className="text-xs text-white/55 mt-1">طرق دفع مفعّلة</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white tabular-nums">
                    {clientAdmins.length}
                  </p>
                  <p className="text-xs text-white/55 mt-1">مشرفو العميل</p>
                </div>
              </div>
            </div>
          )}

          {/* IMMUTABLE AUDIT LOG TAB */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {([
                    { key: 'all', label: `الكل (${auditLogs.length})` },
                    { key: 'admin', label: 'العميل' },
                    { key: 'developer', label: 'المطور' },
                  ] as const).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setLogRoleFilter(f.key)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
                        logRoleFilter === f.key
                          ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                          : 'bg-[#111114] border-white/10 text-white/75 hover:border-white/25'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-white/40 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="بحث في السجل..."
                      className="w-full min-h-[38px] rounded-xl bg-[#111114] border border-white/10 focus:border-[#FF6A13] pr-9 pl-3 py-1.5 text-xs text-white outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={logsLoading}
                    onClick={loadLogs}
                    title="تحديث السجل"
                    className="min-w-[38px] min-h-[38px] rounded-xl bg-[#111114] border border-white/10 hover:border-[#FF6A13] flex items-center justify-center text-white/80"
                  >
                    <RefreshCw className={`w-4 h-4 ${logsLoading ? 'animate-spin text-[#FF6A13]' : ''}`} />
                  </button>
                </div>
              </div>

              {logsLoading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-white/55">
                  <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
                  <p className="text-xs font-bold">جاري تحميل سجل النشاط...</p>
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="py-14 px-4 text-center rounded-2xl bg-[#111114] border border-white/10">
                  <History className="w-7 h-7 text-white/30 mx-auto mb-2" />
                  <p className="text-sm font-extrabold text-white">
                    لا توجد عمليات مسجّلة مطابقة بعد
                  </p>
                  <p className="mt-1 text-xs text-white/50">
                    أي تعديل جديد في المنتجات أو الطلبات أو الأسعار أو الإعدادات سيُسجّل هنا تلقائيًا ولا يمكن حذفه أو تعديله.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#111114] border border-white/10 divide-y divide-white/[0.07] overflow-hidden">
                  {filteredLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold whitespace-nowrap ${
                              entry.actorRole === 'developer'
                                ? 'bg-[#FF6A13]/15 border-[#FF6A13]/40 text-[#FF8A3D]'
                                : 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                            }`}
                          >
                            {entry.actorRole === 'developer' ? 'المطور' : 'العميل'}
                          </span>
                          <span className="text-sm font-extrabold text-white">
                            {entry.action}
                          </span>
                          {entry.target && (
                            <span
                              dir="ltr"
                              className="text-[11px] font-semibold text-white/50 bg-white/[0.04] px-2 py-0.5 rounded"
                            >
                              {entry.target}
                            </span>
                          )}
                        </div>
                        {entry.details && (
                          <p className="text-xs text-white/70 leading-relaxed">
                            {entry.details}
                          </p>
                        )}
                      </div>
                      <div className="sm:text-left shrink-0 text-[11px] space-y-0.5">
                        <p className="text-white/60 font-semibold">
                          {formatTimestamp(entry.createdAt)}
                        </p>
                        <p dir="ltr" className="text-white/40 truncate max-w-[200px]">
                          {entry.actorEmail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MASTER ACCESS TAB */}
          {activeTab === 'access' && (
            <div className="space-y-6">
              {/* Client Admin Rescue & Management */}
              <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      مشرفو لوحة تحكم العميل (#/admin)
                    </h2>
                    <p className="text-xs text-white/55 mt-0.5">
                      تقدر تضيف أو تحذف أي أدمن للعميل أو تعيد تفعيل الحساب المبدئي
                      لو العميل قفل اللوحة بالغلط.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await setBootstrapOwnerEnabled(!bootstrapEnabled);
                      await loadMeta();
                      notify(
                        !bootstrapEnabled
                          ? 'تم إعادة تفعيل الحساب المبدئي في لوحة العميل.'
                          : 'تم تعطيل الحساب المبدئي في لوحة العميل.'
                      );
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0B0B0D] border border-white/15 hover:border-[#FF6A13] text-xs font-bold text-white/85 whitespace-nowrap"
                  >
                    الحساب المبدئي: {bootstrapEnabled ? 'مفعّل' : 'موقوف'}
                  </button>
                </div>

                <form
                  onSubmit={handleAddClientAdmin}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                >
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="client-admin@gmail.com"
                    className="sm:col-span-5 rounded-xl bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white text-left outline-none"
                  />
                  <input
                    type="text"
                    value={newClientLabel}
                    onChange={(e) => setNewClientLabel(e.target.value)}
                    placeholder="الاسم / الصفة"
                    className="sm:col-span-4 rounded-xl bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                  <button
                    type="submit"
                    disabled={Boolean(busyEmail)}
                    className="sm:col-span-3 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-bold"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>إضافة أدمن للعميل</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {clientAdmins.map((a) => (
                    <div
                      key={a.email}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0B0B0D] border border-white/[0.07]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {a.label}
                        </p>
                        <p
                          dir="ltr"
                          className="text-xs text-white/60 truncate text-right"
                        >
                          {a.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeAdminEmail(a.email);
                          await loadMeta();
                          notify(`تمت إزالة "${a.email}".`);
                        }}
                        aria-label={`حذف ${a.email}`}
                        className="w-9 h-9 rounded-lg hover:bg-rose-500/15 text-rose-300/80 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {clientAdmins.length === 0 && (
                    <p className="text-xs text-white/45 py-2">
                      لا يوجد مشرفون مضافون يدويًا بعد.
                    </p>
                  )}
                </div>
              </div>

              {/* Hidden Developer Emails */}
              <div className="rounded-2xl bg-[#111114] border border-[#FF6A13]/30 p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    إيميلات المطورين المصرّح لها (#/dev)
                  </h2>
                  <p className="text-xs text-white/55 mt-0.5">
                    الحساب الرئيسي الثابت:{' '}
                    <span dir="ltr" className="text-[#FF8A3D] font-bold">
                      {BOOTSTRAPPED_ADMIN_EMAIL}
                    </span>{' '}
                    — هذه القائمة منفصلة تمامًا ولا تظهر للعميل.
                  </p>
                </div>

                <form
                  onSubmit={handleAddDev}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                >
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={newDevEmail}
                    onChange={(e) => setNewDevEmail(e.target.value)}
                    placeholder="dev@gmail.com"
                    className="sm:col-span-5 rounded-xl bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white text-left outline-none"
                  />
                  <input
                    type="text"
                    value={newDevLabel}
                    onChange={(e) => setNewDevLabel(e.target.value)}
                    placeholder="مثال: مطور احتياطي"
                    className="sm:col-span-4 rounded-xl bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                  <button
                    type="submit"
                    disabled={Boolean(busyEmail)}
                    className="sm:col-span-3 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-bold"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>إضافة مطور</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {devEmails.map((d) => (
                    <div
                      key={d.email}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0B0B0D] border border-white/[0.07]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {d.label}
                        </p>
                        <p
                          dir="ltr"
                          className="text-xs text-white/60 truncate text-right"
                        >
                          {d.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeDevEmail(d.email);
                          await loadMeta();
                          notify(`تمت إزالة "${d.email}" من المطورين.`);
                        }}
                        aria-label={`حذف ${d.email}`}
                        className="w-9 h-9 rounded-lg hover:bg-rose-500/15 text-rose-300/80 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {devEmails.length === 0 && (
                    <p className="text-xs text-white/45 py-2">
                      حساب المطور الرئيسي فقط له الصلاحية حاليًا.
                    </p>
                  )}
                </div>
              </div>

              {/* Direct Copyable Route Links for Developer */}
              <div className="rounded-2xl bg-[#111114] border border-white/10 p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#FF6A13]" />
                  <h2 className="text-base font-extrabold text-white">
                    الروابط المباشرة للنظام
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'home', label: 'المتجر الرئيسي (للعملاء)', url: baseOrigin },
                    { key: 'track', label: 'صفحة تتبع الطلب', url: `${baseOrigin}#/track` },
                    { key: 'admin', label: 'لوحة تحكم العميل (سلّمها للعميل)', url: `${baseOrigin}#/admin` },
                    { key: 'dev', label: 'لوحة المطور السرية (ليك أنت فقط)', url: `${baseOrigin}#/dev` },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#0B0B0D] border border-white/[0.07]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{item.label}</p>
                        <p dir="ltr" className="text-[11px] text-white/45 truncate text-right mt-0.5">
                          {item.url}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyValue(item.key, item.url)}
                        className="min-w-[36px] min-h-[36px] rounded-lg bg-white/[0.06] hover:bg-[#FF6A13]/20 text-white/80 hover:text-[#FF8A3D] flex items-center justify-center shrink-0 transition-colors"
                        title="نسخ الرابط"
                      >
                        {copiedKey === item.key ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Nav */}
      <nav
        aria-label="تنقل لوحة المطور"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0E0E11]/95 backdrop-blur-md border-t border-white/[0.09] pb-safe"
      >
        <div className="grid grid-cols-6 h-16 items-center">
          {DEV_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTabChange(item.key)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors px-0.5 ${
                  active ? 'text-[#FF6A13]' : 'text-white/55'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 inset-x-4 lg:inset-x-auto lg:left-6 lg:max-w-md z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold shadow-2xl ${
            toast.isError
              ? 'bg-[#2A1014] border-rose-500/50 text-rose-100'
              : 'bg-[#0F241A] border-emerald-500/45 text-emerald-100'
          }`}
        >
          <span>{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
