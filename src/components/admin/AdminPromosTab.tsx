import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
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

export function AdminPromosTab({
  promos,
  products,
  loading,
  onReload,
  onNotify,
}: AdminPromosTabProps) {
  const [form, setForm] = useState<PromoFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const openNew = () => {
    setForm({
      ...EMPTY_FORM,
      ctaUrl: '/',
      sortOrder: String(promos.length + 1),
    });
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openEdit = (item: PromoBannerRecord) => {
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

  const handleSubmit = async (e: FormEvent) => {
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
        couponCode: form.couponCode.trim(),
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
          ? `تم إظهار الإعلان "${item.title}"`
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
      onNotify(`تم حذف الإعلان "${item.title}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حذف الإعلان.', true);
    } finally {
      setDeletingId('');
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs sm:text-sm text-white/65">
            أضف بانرات إعلانات وخصومات وكوبونات تظهر للعملاء مباشرة أعلى المتجر وفوق المنتجات.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة إعلان أو خصم جديد</span>
        </button>
      </div>

      {form && previewBanner && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-5 sm:p-6 space-y-5 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FF6A13]" />
              <h3 className="text-base font-extrabold text-white">
                {form.isNew ? 'إضافة بانر إعلان / خصم جديد' : `تعديل: ${form.title}`}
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

          {/* Live Preview */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-white/55">معاينة شكل البانر على الموقع:</p>
            <PromoBannerCard banner={previewBanner} previewMode />
          </div>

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

          {/* Theme + Placement */}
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

          {/* Button + Link + Image */}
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

          {/* Optional Image Upload */}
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

      {/* Existing Banners List */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
          <p className="text-sm font-semibold">جاري تحميل الإعلانات والعروض...</p>
        </div>
      ) : promos.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-4">
          <Megaphone className="w-10 h-10 text-[#FF6A13]/80 mx-auto" />
          <p className="text-base font-extrabold text-white">
            لا توجد إعلانات أو عروض خصم حاليًا
          </p>
          <p className="text-sm text-white/60 max-w-md mx-auto">
            أضف أول بانر خصم أو إعلان موسمي بكود خصم وصورة ليظهر مباشرة لعملائك في الصفحة الرئيسية.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة أول عرض الآن</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {promos.map((item) => {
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
                      onClick={() => openEdit(item)}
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
  );
}
