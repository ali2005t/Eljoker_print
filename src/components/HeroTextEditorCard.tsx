import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  Save,
  Type,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { saveHeroContentAdmin } from '../lib/storeService';
import {
  DEFAULT_HERO_CONTENT,
  LIMITS,
  type HeroContentRecord,
} from '../types/store';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeroTextEditorCardProps {
  onNotify: (msg: string, isError?: boolean) => void;
  defaultExpanded?: boolean;
}

export function HeroTextEditorCard({
  onNotify,
  defaultExpanded = true,
}: HeroTextEditorCardProps) {
  const { heroContent } = useStore();
  const [draft, setDraft] = useState<HeroContentRecord>(heroContent);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setDraft(heroContent);
  }, [heroContent]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.titlePrefix.trim() && !draft.titleHighlight.trim() && !draft.titleSuffix.trim()) {
      onNotify('يرجى كتابة العنوان الرئيسي أولًا.', true);
      return;
    }
    setSaving(true);
    try {
      await saveHeroContentAdmin(draft);
      onNotify('تم حفظ ونشر نصوص الواجهة الرئيسية فورًا!');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حفظ نصوص الواجهة الرئيسية.',
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft(DEFAULT_HERO_CONTENT);
  };

  return (
    <div className="rounded-2xl bg-[#141417] border border-white/10 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/35 flex items-center justify-center shrink-0">
            <Type className="w-5 h-5 text-[#FF6A13]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
              نصوص الواجهة الرئيسية (أول شاشة في الموقع)
            </h3>
            <p className="text-xs text-white/55 truncate">
              عدّل العنوان الرئيسي والوصف وأسماء أزرار البداية وتحديثها يظهر فورًا.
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
        <form
          onSubmit={handleSave}
          className="px-5 pb-5 pt-2 border-t border-white/[0.07] space-y-5"
        >
          {/* Live Miniature Preview */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-white/55">
              معاينة مباشرة لشكل النص في الصفحة الرئيسية:
            </p>
            <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-5 sm:p-6 text-right relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 intro-grid-bg opacity-[0.12]"
              />
              <div className="relative space-y-3 max-w-xl">
                <p className="text-xl sm:text-2xl font-extrabold text-white leading-[1.3]">
                  {draft.titlePrefix && <>{draft.titlePrefix} </>}
                  {draft.titleHighlight && (
                    <span className="text-[#FF6A13]">{draft.titleHighlight}</span>
                  )}
                  {draft.titleSuffix && <> {draft.titleSuffix}</>}
                </p>
                {draft.subtitle && (
                  <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                    {draft.subtitle}
                  </p>
                )}
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  {draft.primaryCtaLabel && (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6A13] text-white text-xs font-bold">
                      <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{draft.primaryCtaLabel}</span>
                    </span>
                  )}
                  {draft.secondaryCtaLabel && (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/25 text-white text-xs font-bold">
                      <span>{draft.secondaryCtaLabel}</span>
                      <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                بداية العنوان (أبيض)
              </label>
              <input
                type="text"
                maxLength={LIMITS.VARIANT_MAX}
                value={draft.titlePrefix}
                onChange={(e) =>
                  setDraft({ ...draft, titlePrefix: e.target.value })
                }
                placeholder="كل ما تحتاجه من"
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#FF8A3D] mb-1.5">
                الجزء المميّز (برتقالي)
              </label>
              <input
                type="text"
                maxLength={LIMITS.VARIANT_MAX}
                value={draft.titleHighlight}
                onChange={(e) =>
                  setDraft({ ...draft, titleHighlight: e.target.value })
                }
                placeholder="الطباعة والتكريم"
                className="w-full rounded-xl bg-[#0B0B0D] border border-[#FF6A13]/45 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                نهاية العنوان (أبيض)
              </label>
              <input
                type="text"
                maxLength={LIMITS.VARIANT_MAX}
                value={draft.titleSuffix}
                onChange={(e) =>
                  setDraft({ ...draft, titleSuffix: e.target.value })
                }
                placeholder="في مكان واحد"
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              الوصف أسفل العنوان
            </label>
            <textarea
              rows={3}
              maxLength={LIMITS.SUMMARY_MAX}
              value={draft.subtitle}
              onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
              placeholder="اكتب نبذة جذابة عن خدمات الطباعة والمنتجات..."
              className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none resize-none leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                نص الزر البرتقالي (واتساب)
              </label>
              <input
                type="text"
                maxLength={LIMITS.PRICE_LABEL_MAX}
                value={draft.primaryCtaLabel}
                onChange={(e) =>
                  setDraft({ ...draft, primaryCtaLabel: e.target.value })
                }
                placeholder="اطلب عبر واتساب"
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                نص الزر الثاني (المنتجات)
              </label>
              <input
                type="text"
                maxLength={LIMITS.VARIANT_MAX}
                value={draft.secondaryCtaLabel}
                onChange={(e) =>
                  setDraft({ ...draft, secondaryCtaLabel: e.target.value })
                }
                placeholder="شاهد المنتجات"
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                رسالة واتساب الجاهزة عند الضغط على الزر الأول (اختياري)
              </label>
              <input
                type="text"
                maxLength={LIMITS.VARIANT_MAX}
                value={draft.whatsappMessage}
                onChange={(e) =>
                  setDraft({ ...draft, whatsappMessage: e.target.value })
                }
                placeholder="السلام عليكم، أريد الاستفسار عن الطباعة ودروع التكريم من الجوكر برنت."
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-xs sm:text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-white/75 text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استرجاع النص الافتراضي</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>حفظ ونشر النصوص</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
