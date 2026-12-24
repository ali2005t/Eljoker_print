import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  RotateCcw,
  Save,
  Store,
  Upload,
} from 'lucide-react';
import { IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { compressOrderImage } from '../lib/imageUpload';
import {
  saveBrandOverrideAdmin,
  saveStoreSectionAdmin,
} from '../lib/storeService';
import {
  DEFAULT_STORE_SECTIONS,
  LIMITS,
  isSafeImageDataUrl,
  sanitizeImageUrl,
  splitBrandName,
  type StoreSectionKey,
  type StoreSectionRecord,
} from '../types/store';

interface StoreBrandingAndSectionsCardProps {
  onNotify: (msg: string, isError?: boolean) => void;
  showBrandEditor?: boolean;
  defaultExpanded?: boolean;
}

const SECTION_META: Array<{
  key: StoreSectionKey;
  title: string;
  subtitle: string;
  recommendedSize: string;
  aspectLabel: string;
  previewAspectClass: string;
  maxUploadDim: number;
  defaultImage: string;
  hasHighlight: boolean;
  hasDescription: boolean;
  hasCta: boolean;
  prefixLabel: string;
}> = [
  {
    key: 'workshop',
    title: 'بانر الورشة والحفر بالليزر',
    subtitle: 'الخلفية العريضة والنص والزر في منتصف الصفحة',
    recommendedSize: '1920 × 680 px',
    aspectLabel: 'عرضي بانورامي (16:5)',
    previewAspectClass: 'aspect-[16/6]',
    maxUploadDim: 1200,
    defaultImage: IMAGES.workshopDivider,
    hasHighlight: true,
    hasDescription: true,
    hasCta: true,
    prefixLabel: 'بداية العنوان (أبيض)',
  },
  {
    key: 'vests',
    title: 'قسم فيستات الأمن الصناعي وتجهيز الشركات',
    subtitle: 'الصورة الجانبية والعنوان والوصف وزر عرض السعر',
    recommendedSize: '1200 × 900 px',
    aspectLabel: 'عرضي معتدل (4:3) أو مربع',
    previewAspectClass: 'aspect-[4/3]',
    maxUploadDim: 1100,
    defaultImage: IMAGES.safetyVests,
    hasHighlight: true,
    hasDescription: true,
    hasCta: true,
    prefixLabel: 'بداية العنوان (أبيض)',
  },
  {
    key: 'showcase',
    title: 'البانر العريض أسفل الصفحة (عرض المنتجات)',
    subtitle: 'الصورة السينمائية العريضة والنص المكتوب أسفلها',
    recommendedSize: '1600 × 900 px',
    aspectLabel: 'عرضي سينمائي (16:9)',
    previewAspectClass: 'aspect-[16/9]',
    maxUploadDim: 1200,
    defaultImage: IMAGES.ogShowcase,
    hasHighlight: false,
    hasDescription: false,
    hasCta: false,
    prefixLabel: 'النص المعروض على الصورة',
  },
  {
    key: 'intro',
    title: 'شاشة المقدمة المتحركة (أول دخول للموقع)',
    subtitle: 'الصورة السينمائية والوصف الصغير تحت اسم المتجر',
    recommendedSize: '1080 × 1920 px (موبايل) أو 1600 × 900 px',
    aspectLabel: 'عمودي للموبايل / عرضي للكمبيوتر',
    previewAspectClass: 'aspect-[16/9]',
    maxUploadDim: 1200,
    defaultImage: IMAGES.jokerSuitIntro,
    hasHighlight: false,
    hasDescription: false,
    hasCta: false,
    prefixLabel: 'الوصف تحت الاسم في المقدمة',
  },
];

export function StoreBrandingAndSectionsCard({
  onNotify,
  showBrandEditor = true,
  defaultExpanded = false,
}: StoreBrandingAndSectionsCardProps) {
  const { siteConfig, storeSections } = useStore();
  const [brandInput, setBrandInput] = useState(siteConfig.brandName);
  const [savingBrand, setSavingBrand] = useState(false);

  const [expanded, setExpanded] = useState(defaultExpanded);
  const [activeKey, setActiveKey] = useState<StoreSectionKey | null>('workshop');
  const [drafts, setDrafts] = useState<Record<StoreSectionKey, StoreSectionRecord>>(storeSections);
  const [savingKey, setSavingKey] = useState<StoreSectionKey | null>(null);
  const [uploadingKey, setUploadingKey] = useState<StoreSectionKey | null>(null);

  const fileInputRefs = useRef<Partial<Record<StoreSectionKey, HTMLInputElement | null>>>({});

  useEffect(() => {
    setBrandInput(siteConfig.brandName);
  }, [siteConfig.brandName]);

  useEffect(() => {
    setDrafts(storeSections);
  }, [storeSections]);

  const handleSaveBrand = async (e: FormEvent) => {
    e.preventDefault();
    const clean = brandInput.trim();
    if (clean.length < 2) {
      onNotify('يرجى كتابة اسم المتجر (حرفين على الأقل).', true);
      return;
    }
    setSavingBrand(true);
    try {
      await saveBrandOverrideAdmin(clean);
      onNotify(`تم تغيير اسم المتجر إلى "${clean}" وتحديثه في الموقع فورًا!`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تغيير اسم المتجر.',
        true
      );
    } finally {
      setSavingBrand(false);
    }
  };

  const handleImageUpload = async (
    key: StoreSectionKey,
    maxDim: number,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingKey(key);
    try {
      const compressed = await compressOrderImage(file, {
        preserveTransparency: true,
        maxDim,
      });
      setDrafts((prev) => ({
        ...prev,
        [key]: { ...prev[key], imageUrl: compressed.dataUrl },
      }));
      onNotify(`تم تجهيز الصورة بنجاح (${compressed.approxKb} KB) — اضغط حفظ القسم للنشر.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر رفع الصورة.', true);
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSaveSection = async (key: StoreSectionKey) => {
    setSavingKey(key);
    try {
      await saveStoreSectionAdmin(drafts[key]);
      onNotify('تم حفظ وتحديث صور ونصوص القسم على الموقع فورًا!');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حفظ تعديلات القسم.',
        true
      );
    } finally {
      setSavingKey(null);
    }
  };

  const handleResetSection = (key: StoreSectionKey) => {
    setDrafts((prev) => ({
      ...prev,
      [key]: DEFAULT_STORE_SECTIONS[key],
    }));
  };

  const brandPreviewParts = splitBrandName(brandInput);

  return (
    <div className="space-y-4">
      {/* 1) Store Name / Brand Editor */}
      {showBrandEditor && (
        <form
          onSubmit={handleSaveBrand}
          className="rounded-2xl bg-[#141417] border border-white/10 p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/35 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5 text-[#FF6A13]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  اسم المتجر والبراند
                </h3>
                <p className="text-xs text-white/55">
                  يتغيّر فورًا في الهيدر، الفوتر، عنوان المتصفح، المقدمة، وشاشة الصيانة.
                </p>
              </div>
            </div>

            <div className="px-4 py-2 rounded-xl bg-[#0B0B0D] border border-white/10 text-base font-extrabold whitespace-nowrap self-start sm:self-center">
              {brandPreviewParts.first && (
                <span className="text-white">{brandPreviewParts.first} </span>
              )}
              <span className="text-[#FF6A13]">{brandPreviewParts.accent}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              maxLength={80}
              value={brandInput}
              onChange={(e) => setBrandInput(e.target.value)}
              placeholder="مثال: الجوكر برنت"
              className="flex-1 rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-4 py-2.5 text-sm font-bold text-white outline-none"
            />
            <button
              type="submit"
              disabled={savingBrand}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {savingBrand ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>حفظ اسم المتجر</span>
            </button>
          </div>
        </form>
      )}

      {/* 2) Storefront Images & Texts Editor */}
      <div className="rounded-2xl bg-[#141417] border border-white/10 overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5 text-sky-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                تعديل صور ونصوص الواجهة والمقاسات الموصى بها
              </h3>
              <p className="text-xs text-white/55 truncate">
                غيّر صور بانر الورشة والفيستات والبانر العريض والمقدمة مع دليل المقاسات المثالية.
              </p>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-5 h-5 text-white/60 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-white/60 shrink-0" />
          )}
        </button>

        {expanded && (
          <div className="px-5 pb-5 pt-3 border-t border-white/[0.07] space-y-5">
            {/* Quick Image Size Reference Guide */}
            <div className="rounded-xl bg-[#0B0B0D] border border-sky-500/25 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-sky-300">
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span>دليل المقاسات المثالية لصور الموقع (JPG / PNG / WebP)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] sm:text-xs text-white/75">
                <div className="px-3 py-2 rounded-lg bg-[#141417] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span>صور المنتجات</span>
                  <span dir="ltr" className="font-bold text-[#FF8A3D] tabular-nums">1000 × 1000 px</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#141417] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span>بانر الإعلانات والخصم</span>
                  <span dir="ltr" className="font-bold text-[#FF8A3D] tabular-nums">1200 × 500 px</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#141417] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span>بانر الورشة العريض</span>
                  <span dir="ltr" className="font-bold text-sky-300 tabular-nums">1920 × 680 px</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#141417] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span>قسم الفيستات</span>
                  <span dir="ltr" className="font-bold text-sky-300 tabular-nums">1200 × 900 px</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#141417] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span>بانر العرض السفلي</span>
                  <span dir="ltr" className="font-bold text-sky-300 tabular-nums">1600 × 900 px</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#141417] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span>شاشة المقدمة</span>
                  <span dir="ltr" className="font-bold text-sky-300 tabular-nums">1080 × 1920 px</span>
                </div>
              </div>
            </div>

            {/* Section Selector Pills */}
            <div className="flex flex-wrap gap-2">
              {SECTION_META.map((meta) => {
                const isActive = activeKey === meta.key;
                return (
                  <button
                    key={meta.key}
                    type="button"
                    onClick={() => setActiveKey(meta.key)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      isActive
                        ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                        : 'bg-[#0B0B0D] border-white/12 text-white/75 hover:border-white/25'
                    }`}
                  >
                    {meta.title.split(' ')[0]} {meta.title.split(' ')[1]}
                  </button>
                );
              })}
            </div>

            {/* Active Section Editor */}
            {SECTION_META.filter((m) => m.key === activeKey).map((meta) => {
              const draft = drafts[meta.key];
              const previewSrc = sanitizeImageUrl(draft.imageUrl, meta.defaultImage);
              const isUploading = uploadingKey === meta.key;
              const isSaving = savingKey === meta.key;

              return (
                <div
                  key={meta.key}
                  className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                    <div>
                      <h4 className="text-sm sm:text-base font-extrabold text-white">
                        {meta.title}
                      </h4>
                      <p className="text-xs text-white/55">{meta.subtitle}</p>
                    </div>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sky-500/12 border border-sky-500/30 text-[11px] font-bold text-sky-200 self-start sm:self-center">
                      <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        المقاس المقترح:{' '}
                        <span dir="ltr" className="tabular-nums">
                          {meta.recommendedSize}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Image Preview + Upload Controls */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-5 space-y-2">
                      <div
                        className={`relative w-full ${meta.previewAspectClass} max-h-56 rounded-xl overflow-hidden border border-white/12 bg-[#141417]`}
                      >
                        <img
                          src={previewSrc}
                          alt={meta.title}
                          className="w-full h-full object-cover"
                        />
                        {!draft.imageUrl && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold text-white/85">
                            الصورة الافتراضية الحالية
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-white/50">
                        النسبة: {meta.aspectLabel} — يتم ضغط الصورة تلقائيًا لتعمل بسرعة.
                      </p>
                    </div>

                    <div className="lg:col-span-7 space-y-3">
                      <input
                        ref={(el) => {
                          fileInputRefs.current[meta.key] = el;
                        }}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          handleImageUpload(meta.key, meta.maxUploadDim, e)
                        }
                        className="hidden"
                      />

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => fileInputRefs.current[meta.key]?.click()}
                          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-[#FF6A13] text-xs font-bold text-white transition-colors"
                        >
                          {isUploading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          <span>
                            {draft.imageUrl ? 'تغيير الصورة من جهازك' : 'رفع صورة جديدة'}
                          </span>
                        </button>

                        {draft.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setDrafts((prev) => ({
                                ...prev,
                                [meta.key]: { ...prev[meta.key], imageUrl: '' },
                              }))
                            }
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
                          >
                            رجوع للصورة الافتراضية
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-white/60 mb-1">
                          أو الصق رابط صورة مباشر (HTTPS)
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={isSafeImageDataUrl(draft.imageUrl) ? '' : draft.imageUrl}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [meta.key]: { ...prev[meta.key], imageUrl: e.target.value },
                            }))
                          }
                          placeholder={
                            isSafeImageDataUrl(draft.imageUrl)
                              ? 'تم رفع صورة من جهازك بنجاح ✓'
                              : 'https://example.com/banner.jpg'
                          }
                          className="w-full rounded-xl bg-[#141417] border border-white/12 focus:border-[#FF6A13] px-3 py-2 text-xs text-white outline-none text-left"
                        />
                      </div>

                      {/* Text Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className={meta.hasHighlight ? '' : 'sm:col-span-2'}>
                          <label className="block text-xs font-bold text-white/80 mb-1">
                            {meta.prefixLabel}
                          </label>
                          <input
                            type="text"
                            maxLength={LIMITS.VARIANT_MAX}
                            value={draft.titlePrefix}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [meta.key]: {
                                  ...prev[meta.key],
                                  titlePrefix: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-sm text-white outline-none"
                          />
                        </div>

                        {meta.hasHighlight && (
                          <div>
                            <label className="block text-xs font-bold text-[#FF8A3D] mb-1">
                              الجزء المميّز (برتقالي)
                            </label>
                            <input
                              type="text"
                              maxLength={LIMITS.VARIANT_MAX}
                              value={draft.titleHighlight}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [meta.key]: {
                                    ...prev[meta.key],
                                    titleHighlight: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-xl bg-[#141417] border border-[#FF6A13]/40 focus:border-[#FF6A13] px-3 py-2 text-sm text-white outline-none"
                            />
                          </div>
                        )}

                        {meta.hasDescription && (
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-white/80 mb-1">
                              الوصف
                            </label>
                            <textarea
                              rows={2}
                              maxLength={LIMITS.SUMMARY_MAX}
                              value={draft.description}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [meta.key]: {
                                    ...prev[meta.key],
                                    description: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-xl bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-sm text-white outline-none resize-none"
                            />
                          </div>
                        )}

                        {meta.hasCta && (
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-white/80 mb-1">
                              نص الزر
                            </label>
                            <input
                              type="text"
                              maxLength={LIMITS.PRICE_LABEL_MAX}
                              value={draft.ctaLabel}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [meta.key]: {
                                    ...prev[meta.key],
                                    ctaLabel: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-xl bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-sm text-white outline-none"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => handleResetSection(meta.key)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-white/75 text-xs font-bold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>استرجاع الافتراضي</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveSection(meta.key)}
                      className="min-h-[42px] inline-flex items-center justify-center gap-2 px-6 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-50"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>حفظ ونشر هذا القسم</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
