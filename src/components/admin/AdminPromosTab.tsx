import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CalendarClock,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Megaphone,
  Pencil,
  Percent,
  Plus,
  Tag,
  Ticket,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { compressOrderImage } from '../../lib/imageUpload';
import {
  deletePromoBannerAdmin,
  savePromoBannerAdmin,
} from '../../lib/storeService';
import {
  LIMITS,
  isPromoExpired,
  isSafeImageDataUrl,
  normalizeCouponCode,
  slugifyProductId,
  type FirestoreProductDoc,
  type PromoBannerPlacement,
  type PromoBannerRecord,
  type PromoBannerTone,
} from '../../types/store';
import { PromoBannerCard } from '../PromoBannerStrip';

interface AdminPromosTabProps {
  promos: PromoBannerRecord[];
  products: FirestoreProductDoc[];
  loading: boolean;
  onReload: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

const TONE_OPTIONS: Array<{ key: PromoBannerTone; label: string; dot: string }> = [
  { key: 'orange', label: 'برتقالي الجوكر', dot: 'bg-[#FF6A13]' },
  { key: 'emerald', label: 'أخضر عروض', dot: 'bg-emerald-500' },
  { key: 'rose', label: 'أحمر عاجل', dot: 'bg-rose-500' },
  { key: 'sky', label: 'أزرق حديث', dot: 'bg-sky-500' },
  { key: 'gold', label: 'ذهبي فاخر', dot: 'bg-amber-400' },
];

const PLACEMENT_OPTIONS: Array<{ key: PromoBannerPlacement; label: string }> = [
  { key: 'both', label: 'شريط علوي + بانر عريض في الصفحة' },
  { key: 'hero', label: 'بانر عريض فقط فوق المنتجات' },
  { key: 'top', label: 'شريط علوي رفيع فقط' },
  { key: 'none', label: 'كود خصم فقط (بدون أي بانر على الموقع)' },
];

interface PromoFormState {
  isNew: boolean;
  id: string;
  title: string;
  badgeText: string;
  description: string;
  discountPercent: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  tone: PromoBannerTone;
  placement: PromoBannerPlacement;
  couponCode: string;
  expiresAt: string;
  active: boolean;
  sortOrder: string;
}

interface QuickCouponFormState {
  isNew: boolean;
  id: string;
  couponCode: string;
  discountPercent: string;
  expiresAt: string;
  note: string;
  active: boolean;
}

const EMPTY_FORM: PromoFormState = {
  isNew: true,
  id: '',
  title: '',
  badgeText: 'عرض لفترة محدودة',
  description: '',
  discountPercent: '15',
  ctaLabel: 'اطلب الآن',
  ctaUrl: '#products',
  imageUrl: '',
  tone: 'orange',
  placement: 'both',
  couponCode: '',
  expiresAt: '',
  active: true,
  sortOrder: '1',
};

const EMPTY_COUPON: QuickCouponFormState = {
  isNew: true,
  id: '',
  couponCode: '',
  discountPercent: '15',
  expiresAt: '',
  note: '',
  active: true,
};

export function AdminPromosTab({
  promos,
  products,
  loading,
  onReload,
  onNotify,
}: AdminPromosTabProps) {
  const [couponForm, setCouponForm] = useState<QuickCouponFormState | null>(null);
  const [savingCoupon, setSavingCoupon] = useState(false);

  const [form, setForm] = useState<PromoFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const couponFormRef = useRef<HTMLFormElement | null>(null);

  const standaloneCoupons = useMemo(
    () => promos.filter((p) => p.placement === 'none'),
    [promos]
  );

  const visualBanners = useMemo(
    () => promos.filter((p) => p.placement !== 'none'),
    [promos]
  );

  const openNewCoupon = () => {
    setForm(null);
    setCouponForm({ ...EMPTY_COUPON });
    window.setTimeout(() => {
      couponFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openEditCoupon = (item: PromoBannerRecord) => {
    setForm(null);
    setCouponForm({
      isNew: false,
      id: item.id,
      couponCode: item.couponCode,
      discountPercent: String(item.discountPercent || 0),
      expiresAt: item.expiresAt,
      note: item.description === `خصم ${item.discountPercent}% عند إدخال الكود ${item.couponCode} في صفحة المنتج` ? '' : item.description,
      active: item.active,
    });
    window.setTimeout(() => {
      couponFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openNewBanner = () => {
    setCouponForm(null);
    setForm({
      ...EMPTY_FORM,
      ctaUrl: '/',
      sortOrder: String(visualBanners.length + 1),
    });
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openEditBanner = (item: PromoBannerRecord) => {
    setCouponForm(null);
    setForm({
      isNew: false,
      id: item.id,
      title: item.title,
      badgeText: item.badgeText,
      description: item.description,
      discountPercent: String(item.discountPercent || 0),
      ctaLabel: item.ctaLabel,
      ctaUrl: item.ctaUrl,
      imageUrl: item.imageUrl,
      tone: item.tone,
      placement: item.placement,
      couponCode: item.couponCode,
      expiresAt: item.expiresAt,
      active: item.active,
      sortOrder: String(item.sortOrder || 1),
    });
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponForm) return;
    const cleanCode = normalizeCouponCode(couponForm.couponCode);
    const pct = Math.round(Number(couponForm.discountPercent) || 0);

    if (cleanCode.length < 2) {
      onNotify('اكتب كود الخصم (حرفين أو أرقام على الأقل) مثل: JOKER15', true);
      return;
    }
    if (pct <= 0 || pct > 100) {
      onNotify('اكتب نسبة خصم صحيحة بين 1% و 100%.', true);
      return;
    }

    const duplicate = promos.find(
      (p) =>
        p.id !== couponForm.id &&
        normalizeCouponCode(p.couponCode) === cleanCode
    );
    if (duplicate) {
      onNotify(`كود الخصم "${cleanCode}" موجود بالفعل، اختر كودًا آخر.`, true);
      return;
    }

    const finalId = couponForm.isNew
      ? slugifyProductId(`coupon-${cleanCode}`, 'coupon')
      : couponForm.id;

    setSavingCoupon(true);
    try {
      await savePromoBannerAdmin({
        id: finalId,
        title: `كود خصم ${cleanCode}`,
        badgeText: 'كود خصم مباشر',
        description:
          couponForm.note.trim() ||
          `خصم ${pct}% عند إدخال الكود ${cleanCode} في صفحة المنتج`,
        discountPercent: pct,
        ctaLabel: '',
        ctaUrl: '',
        imageUrl: '',
        tone: 'orange',
        placement: 'none',
        couponCode: cleanCode,
        expiresAt: couponForm.expiresAt.trim(),
        active: couponForm.active,
        sortOrder: 99,
        isNew: couponForm.isNew,
      });
      await onReload();
      setCouponForm(null);
      onNotify(
        couponForm.isNew
          ? `تم إنشاء كود الخصم "${cleanCode}" (${pct}%) — جاهز للاستخدام داخل صفحات المنتجات بدون بانر!`
          : `تم تحديث كود الخصم "${cleanCode}" (${pct}%)`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حفظ كود الخصم.', true);
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !form) return;
    setUploadingImage(true);
    try {
      const compressed = await compressOrderImage(file, {
        preserveTransparency: true,
        maxDim: 1200,
      });
      setForm((prev) => (prev ? { ...prev, imageUrl: compressed.dataUrl } : prev));
      onNotify(`تم تجهيز صورة البانر (${compressed.approxKb} KB).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر رفع الصورة.', true);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const cleanTitle = form.title.trim();
    if (cleanTitle.length < 2) {
      onNotify('يرجى كتابة عنوان الإعلان أو الخصم.', true);
      return;
    }

    const finalId = form.isNew
      ? slugifyProductId(form.id.trim() || cleanTitle, 'promo')
      : form.id;

    setSaving(true);
    try {
      await savePromoBannerAdmin({
        id: finalId,
        title: cleanTitle,
        badgeText: form.badgeText.trim(),
        description: form.description.trim(),
        discountPercent: Math.max(0, Math.min(100, Number(form.discountPercent) || 0)),
        ctaLabel: form.ctaLabel.trim(),
        ctaUrl: form.ctaUrl.trim(),
        imageUrl: form.imageUrl.trim(),
        tone: form.tone,
        placement: form.placement,
        couponCode: normalizeCouponCode(form.couponCode),
        expiresAt: form.expiresAt.trim(),
        active: form.active,
        sortOrder: Math.max(0, parseInt(form.sortOrder, 10) || 1),
        isNew: form.isNew,
      });
      await onReload();
      setForm(null);
      onNotify(
        form.isNew
          ? `تم نشر الإعلان "${cleanTitle}" على الموقع فورًا!`
          : `تم تحديث الإعلان "${cleanTitle}"`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حفظ الإعلان.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: PromoBannerRecord) => {
    setTogglingId(item.id);
    try {
      await savePromoBannerAdmin({
        ...item,
        active: !item.active,
        isNew: false,
      });
      await onReload();
      onNotify(
        !item.active
          ? item.placement === 'none'
            ? `تم تفعيل الكود "${item.couponCode}"`
            : `تم إظهار الإعلان "${item.title}"`
          : item.placement === 'none'
            ? `تم إيقاف الكود "${item.couponCode}"`
            : `تم إخفاء الإعلان "${item.title}"`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر تحديث الحالة.', true);
    } finally {
      setTogglingId('');
    }
  };

  const handleDelete = async (item: PromoBannerRecord) => {
    setDeletingId(item.id);
    try {
      await deletePromoBannerAdmin(item.id);
      await onReload();
      setConfirmDeleteId('');
      onNotify(
        item.placement === 'none'
          ? `تم حذف الكود "${item.couponCode}"`
          : `تم حذف الإعلان "${item.title}"`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر الحذف.', true);
    } finally {
      setDeletingId('');
    }
  };

  const handleCopyCode = async (item: PromoBannerRecord) => {
    if (!item.couponCode) return;
    try {
      await navigator.clipboard.writeText(item.couponCode);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(''), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const previewBanner: PromoBannerRecord | null = form
    ? {
        id: form.id || 'preview',
        title: form.title || 'خصم خاص على جميع دروع التكريم!',
        badgeText: form.badgeText || 'عرض لفترة محدودة',
        description:
          form.description ||
          'اطلب الآن واستفد بخصم حصري مع توصيل سريع لجميع محافظات مصر.',
        discountPercent: Math.max(0, Math.min(100, Number(form.discountPercent) || 0)),
        ctaLabel: form.ctaLabel,
        ctaUrl: form.ctaUrl,
        imageUrl: form.imageUrl,
        tone: form.tone,
        placement: form.placement,
        couponCode: form.couponCode.toUpperCase(),
        expiresAt: form.expiresAt,
        active: true,
        sortOrder: 1,
      }
    : null;

  return (
    <div className="space-y-7">
      {/* Top Action Bar — Two Clear Choices */}
      <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <Ticket className="w-5 h-5 text-[#FF6A13]" />
            <span>أكواد الخصم والإعلانات</span>
          </h2>
          <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
            اعمل <strong className="text-white/90">كود خصم سريع بدون بانر</strong> يدخله العميل في صفحة المنتج مباشرة، أو أضف بانر إعلاني كامل على الصفحة الرئيسية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openNewCoupon}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>كود خصم سريع (بدون بانر)</span>
          </button>

          <button
            type="button"
            onClick={openNewBanner}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Megaphone className="w-4 h-4 text-[#FF8A3D]" />
            <span>بانر إعلان / عرض</span>
          </button>
        </div>
      </div>

      {/* Quick Standalone Coupon Form (NO Banner Needed!) */}
      {couponForm && (
        <form
          ref={couponFormRef}
          onSubmit={handleSaveCoupon}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/50 p-5 sm:p-6 space-y-5 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/35 flex items-center justify-center">
                <Ticket className="w-4 h-4 text-[#FF6A13]" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {couponForm.isNew
                    ? 'إنشاء كود خصم سريع (بدون بانر)'
                    : `تعديل الكود: ${couponForm.couponCode}`}
                </h3>
                <p className="text-xs text-white/55">
                  الكود لا يظهر كبانر على الموقع — العميل يكتبه فقط داخل خانة الخصم في صفحة المنتج.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCouponForm(null)}
              aria-label="إغلاق النموذج"
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                كود الخصم <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="text"
                dir="ltr"
                required
                maxLength={40}
                value={couponForm.couponCode}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    couponCode: e.target.value.toUpperCase().replace(/\s+/g, ''),
                  })
                }
                placeholder="JOKER15"
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm font-extrabold text-white outline-none text-left tracking-widest"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                نسبة الخصم (%) <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                max={100}
                value={couponForm.discountPercent}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountPercent: e.target.value })
                }
                placeholder="15"
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm font-extrabold text-white outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                تاريخ الانتهاء (اختياري)
              </label>
              <input
                type="date"
                value={couponForm.expiresAt}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, expiresAt: e.target.value })
                }
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              ملاحظة قصيرة لتمييز الكود (اختياري — لك فقط أو عند تطبيق الكود)
            </label>
            <input
              type="text"
              maxLength={140}
              value={couponForm.note}
              onChange={(e) =>
                setCouponForm({ ...couponForm, note: e.target.value })
              }
              placeholder="مثال: خصم خاص لعملاء إنستجرام أو طلبات الشركات"
              className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-bold text-white/85">
              <input
                type="checkbox"
                checked={couponForm.active}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, active: e.target.checked })
                }
                className="w-4 h-4 accent-[#FF6A13]"
              />
              <span>تفعيل الكود فورًا</span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCouponForm(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.06] text-white/80 text-sm font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingCoupon}
                className="min-h-[42px] inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-extrabold transition-colors"
              >
                {savingCoupon && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{couponForm.isNew ? 'حفظ الكود الآن' : 'حفظ التعديل'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Full Promo Banner Form */}
      {form && previewBanner && (
        <form
          ref={formRef}
          onSubmit={handleSubmitBanner}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-5 sm:p-6 space-y-5 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FF6A13]" />
              <h3 className="text-base font-extrabold text-white">
                {form.isNew ? 'إضافة بانر إعلان / عرض جديد' : `تعديل: ${form.title}`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setForm(null)}
              aria-label="إغلاق النموذج"
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {form.placement !== 'none' && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-white/55">معاينة شكل البانر على الموقع:</p>
              <PromoBannerCard banner={previewBanner} previewMode />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                عنوان الإعلان أو العرض <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.NAME_MAX}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="مثال: خصم 20% على جميع دروع التكريم والفيستات!"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                نسبة الخصم (%) — اختياري
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.discountPercent}
                onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                placeholder="مثال: 20"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm font-bold text-white outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                شارة صغيرة أعلى العنوان
              </label>
              <input
                type="text"
                maxLength={60}
                value={form.badgeText}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                placeholder="مثال: عرض لفترة محدودة"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                كود الخصم / الكوبون (اختياري)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={40}
                value={form.couponCode}
                onChange={(e) =>
                  setForm({ ...form, couponCode: e.target.value.toUpperCase() })
                }
                placeholder="JOKER20"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm font-bold text-white outline-none text-left tracking-wider"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                تاريخ انتهاء العرض (اختياري)
              </label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              تفاصيل العرض أو الإعلان
            </label>
            <textarea
              rows={2}
              maxLength={LIMITS.SUMMARY_MAX}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="اكتب تفاصيل الخصم أو شروط العرض للعملاء..."
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-white/80">لون البانر:</p>
              <div className="flex flex-wrap gap-2">
                {TONE_OPTIONS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setForm({ ...form, tone: t.key })}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
                      form.tone === t.key
                        ? 'border-[#FF6A13] bg-[#FF6A13]/15 text-white'
                        : 'border-white/10 bg-[#0B0B0D] text-white/70 hover:border-white/25'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${t.dot}`} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-2">
                مكان الظهور في الموقع:
              </label>
              <select
                value={form.placement}
                onChange={(e) =>
                  setForm({
                    ...form,
                    placement: e.target.value as PromoBannerPlacement,
                  })
                }
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              >
                {PLACEMENT_OPTIONS.map((p) => (
                  <option key={p.key} value={p.key} className="bg-[#0B0B0D]">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                نص الزر (اختياري)
              </label>
              <input
                type="text"
                maxLength={LIMITS.PRICE_LABEL_MAX}
                value={form.ctaLabel}
                onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                placeholder="مثال: اطلب الآن"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-bold text-white/80">
                رابط الزر (أو اختر منتجًا مباشرة):
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  dir="ltr"
                  maxLength={100}
                  value={form.ctaUrl}
                  onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                  placeholder="/product/shields أو https://wa.me/..."
                  className="flex-1 rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-xs text-white outline-none text-left"
                />
                {products.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setForm({ ...form, ctaUrl: `/product/${e.target.value}` });
                    }}
                    className="sm:w-52 rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-xs text-white outline-none"
                  >
                    <option value="" className="bg-[#0B0B0D]">
                      اختر منتجًا للربط...
                    </option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#0B0B0D]">
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-[#0B0B0D] border border-white/10">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#FF6A13] text-xs font-bold text-white transition-colors"
            >
              {uploadingImage ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{form.imageUrl ? 'تغيير صورة البانر' : 'إضافة صورة للبانر (اختياري)'}</span>
            </button>
            {form.imageUrl && (
              <>
                <span className="text-[11px] font-bold text-emerald-300">
                  {isSafeImageDataUrl(form.imageUrl) ? 'تم رفع صورة' : 'صورة مربوطة'}
                </span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: '' })}
                  className="text-xs font-bold text-rose-300 hover:text-rose-200 underline underline-offset-2"
                >
                  إزالة الصورة
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-bold text-white/85">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-[#FF6A13]"
              />
              <span>إظهار الإعلان للعملاء فورًا</span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-white/[0.06] text-white/80 text-sm font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{form.isNew ? 'نشر الإعلان الآن' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
          <p className="text-sm font-semibold">جاري تحميل الأكواد والعروض...</p>
        </div>
      ) : (
        <>
          {/* Section 1: Standalone Quick Discount Codes (No Banner) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#FF6A13]" />
                <span>أكواد الخصم السريعة (بدون بانر)</span>
                <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[11px] text-white/60 tabular-nums">
                  {standaloneCoupons.length}
                </span>
              </h3>
            </div>

            {standaloneCoupons.length === 0 ? (
              <div className="rounded-2xl bg-[#141417] border border-dashed border-white/12 px-5 py-8 text-center space-y-3">
                <p className="text-sm font-bold text-white/80">
                  لسه مفيش أكواد خصم سريعة بدون بانر
                </p>
                <p className="text-xs text-white/50 max-w-md mx-auto">
                  تقدر تعمل كود زي <span dir="ltr" className="text-white/80 font-bold">VIP15</span> بنقرة واحدة ويدخله العميل في صفحة المنتج والخصم يتحسب تلقائي من غير أي بانر على الموقع.
                </p>
                <button
                  type="button"
                  onClick={openNewCoupon}
                  className="min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13]/15 hover:bg-[#FF6A13] border border-[#FF6A13]/40 text-[#FF8A3D] hover:text-white text-xs font-extrabold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>أنشئ أول كود خصم</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {standaloneCoupons.map((item) => {
                  const expired = isPromoExpired(item.expiresAt);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl bg-[#141417] border p-4 space-y-3 ${
                        item.active && !expired ? 'border-[#FF6A13]/30' : 'border-white/5 opacity-70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(item)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B0B0D] border border-dashed border-[#FF6A13]/50 hover:border-[#FF6A13] text-sm font-black text-[#FF8A3D] tracking-widest"
                            dir="ltr"
                          >
                            <span>{item.couponCode}</span>
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-white/55" />
                            )}
                          </button>
                          <span className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-[#FF6A13] text-white text-xs font-black tabular-nums">
                            <span>{item.discountPercent}</span>
                            <Percent className="w-3 h-3" />
                          </span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold shrink-0 ${
                            expired
                              ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                              : item.active
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : 'bg-white/[0.06] border-white/10 text-white/55'
                          }`}
                        >
                          {expired ? 'منتهي' : item.active ? 'شغّال' : 'موقوف'}
                        </span>
                      </div>

                      {item.description && (
                        <p className="text-xs text-white/60 leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                        <span className="text-[11px] text-white/45 inline-flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>
                            {item.expiresAt ? `ينتهي: ${item.expiresAt}` : 'بدون تاريخ انتهاء'}
                          </span>
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCoupon(item)}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-bold text-white"
                          >
                            <Pencil className="w-3 h-3 text-[#FF6A13]" />
                            <span>تعديل</span>
                          </button>

                          <button
                            type="button"
                            disabled={togglingId === item.id}
                            onClick={() => handleToggle(item)}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#0B0B0D] border border-white/10 text-[11px] font-bold text-white/80"
                          >
                            {item.active ? (
                              <>
                                <EyeOff className="w-3 h-3" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3 text-emerald-400" />
                                <span>تفعيل</span>
                              </>
                            )}
                          </button>

                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleDelete(item)}
                                className="min-h-[30px] px-2 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId('')}
                                className="min-h-[30px] px-2 rounded-lg bg-white/[0.06] text-white/75 text-[11px] font-bold"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`حذف ${item.couponCode}`}
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 hover:text-rose-200 flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Full Visual Promo Banners */}
          <div className="space-y-3 pt-4 border-t border-white/[0.08]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#FF6A13]" />
                <span>بانرات الإعلانات والعروض</span>
                <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[11px] text-white/60 tabular-nums">
                  {visualBanners.length}
                </span>
              </h3>
            </div>

            {visualBanners.length === 0 ? (
              <div className="rounded-2xl bg-[#141417] border border-white/[0.08] px-5 py-8 text-center space-y-3">
                <p className="text-sm font-bold text-white/75">
                  لا توجد بانرات إعلانات معروضة حاليًا
                </p>
                <button
                  type="button"
                  onClick={openNewBanner}
                  className="min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-bold transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#FF6A13]" />
                  <span>إضافة بانر إعلان</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {visualBanners.map((item) => {
                  const expired = isPromoExpired(item.expiresAt);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl bg-[#141417] border p-4 space-y-3 ${
                        item.active && !expired ? 'border-white/12' : 'border-white/5 opacity-75'
                      }`}
                    >
                      <PromoBannerCard banner={item} previewMode />
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                          <span
                            className={`px-2.5 py-1 rounded-lg border ${
                              expired
                                ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                                : item.active
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                  : 'bg-white/[0.06] border-white/10 text-white/60'
                            }`}
                          >
                            {expired ? 'منتهي الصلاحية' : item.active ? 'ظاهر الآن' : 'مخفي'}
                          </span>
                          <span className="text-white/50">
                            {item.placement === 'both'
                              ? 'شريط علوي + بانر'
                              : item.placement === 'hero'
                                ? 'بانر فقط'
                                : 'شريط علوي فقط'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditBanner(item)}
                            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#FF6A13]" />
                            <span>تعديل</span>
                          </button>

                          <button
                            type="button"
                            disabled={togglingId === item.id}
                            onClick={() => handleToggle(item)}
                            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-white/25 text-xs font-bold text-white/80"
                          >
                            {item.active ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>إخفاء</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                                <span>إظهار</span>
                              </>
                            )}
                          </button>

                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleDelete(item)}
                                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId('')}
                                className="min-h-[32px] px-2 py-1 rounded-lg bg-white/[0.06] text-white/75 text-[11px] font-bold"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`حذف ${item.title}`}
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 hover:text-rose-200 flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
