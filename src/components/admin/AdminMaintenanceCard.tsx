import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Power,
  Save,
  Wrench,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { saveAdminMaintenanceAdmin } from '../../lib/storeService';
import {
  LIMITS,
  isAdminMaintenanceActive,
  parseMaintenanceEndMs,
  toDatetimeLocalValue,
  type AdminMaintenanceRecord,
} from '../../types/store';

interface AdminMaintenanceCardProps {
  onNotify: (msg: string, isError?: boolean) => void;
}

const DURATION_PRESETS: Array<{ label: string; hours: number | null }> = [
  { label: 'ساعة واحدة', hours: 1 },
  { label: '3 ساعات', hours: 3 },
  { label: '6 ساعات', hours: 6 },
  { label: 'يوم كامل (24 ساعة)', hours: 24 },
  { label: 'بدون مؤقت (إغلاق مفتوح)', hours: null },
];

export function AdminMaintenanceCard({ onNotify }: AdminMaintenanceCardProps) {
  const { adminMaintenance, siteConfig } = useStore();
  const [draft, setDraft] = useState<AdminMaintenanceRecord>(adminMaintenance);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(adminMaintenance);
  }, [adminMaintenance]);

  const currentlyActive = isAdminMaintenanceActive(adminMaintenance);
  const endMs = parseMaintenanceEndMs(draft.endsAt);
  const isEndInPast = endMs !== null && endMs <= Date.now();
  const formattedEnd =
    endMs !== null
      ? new Intl.DateTimeFormat('ar-EG', {
          dateStyle: 'full',
          timeStyle: 'short',
        }).format(new Date(endMs))
      : '';

  const applyPreset = (hours: number | null) => {
    if (hours === null) {
      setDraft((prev) => ({ ...prev, endsAt: '' }));
      return;
    }
    const target = new Date(Date.now() + hours * 60 * 60 * 1000);
    setDraft((prev) => ({ ...prev, endsAt: toDatetimeLocalValue(target) }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAdminMaintenanceAdmin(draft);
      if (draft.enabled) {
        onNotify(
          draft.endsAt
            ? 'تم تفعيل وضع الصيانة مع مؤقت الفتح التلقائي للزوار.'
            : 'تم تفعيل وضع الصيانة للزوار — لوحة التحكم ستظل مفتوحة لك.'
        );
      } else {
        onNotify('تم إيقاف وضع الصيانة وفتح المتجر للعملاء فورًا.');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تحديث وضع الصيانة.',
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (nextEnabled: boolean) => {
    const nextDraft = { ...draft, enabled: nextEnabled };
    setDraft(nextDraft);
    setSaving(true);
    try {
      await saveAdminMaintenanceAdmin(nextDraft);
      onNotify(
        nextEnabled
          ? 'تم إغلاق المتجر مؤقتًا للزوار (وضع الصيانة مفعّل).'
          : 'تم فتح المتجر للزوار فورًا!'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تغيير حالة الصيانة.',
        true
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#141417] border border-white/10 p-5 sm:p-6 space-y-5">
      {siteConfig.maintenanceMode && (
        <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 flex items-start gap-2.5 text-xs sm:text-sm font-bold text-rose-100">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <span>
            تنبيه: وضع الصيانة العام مفعّل حاليًا من قِبل المطوّر. أي تغيير هنا لن يفتح الموقع إلا بعد إلغاء القفل من لوحة المطوّر.
          </span>
        </div>
      )}

      {/* Current Live Status */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          currentlyActive
            ? 'bg-amber-950/30 border-amber-500/45'
            : 'bg-emerald-950/25 border-emerald-500/35'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              currentlyActive
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {currentlyActive ? (
              <Wrench className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </div>
          <div className="space-y-0.5">
            <p className="text-sm sm:text-base font-extrabold text-white">
              {currentlyActive
                ? 'وضع الصيانة مفعّل الآن للزوار'
                : 'المتجر مفتوح ويعمل بشكل طبيعي'}
            </p>
            <p className="text-xs text-white/65 leading-relaxed">
              {currentlyActive
                ? 'الزوار يرون شاشة الصيانة حاليًا، لكن لوحة التحكم تظل مفتوحة لك لمتابعة الطلبات أو إعادة الفتح في أي وقت.'
                : 'يمكنك تفعيل وضع الصيانة مؤقتًا أثناء تحديث الأسعار أو الجرد مع عدّاد تنازلي يفتح الموقع تلقائيًا.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleQuickToggle(!draft.enabled)}
          className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
            draft.enabled
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-amber-500 hover:bg-amber-400 text-[#1A1200]'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{draft.enabled ? 'فتح المتجر الآن' : 'تفعيل وضع الصيانة'}</span>
        </button>
      </div>

      {/* Form Details & Timer */}
      <form onSubmit={handleSave} className="space-y-5">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-white">
            <Clock className="w-4 h-4 text-[#FF6A13]" />
            <span>تحديد موعد انتهاء الصيانة (العودة التلقائية)</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.hours)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0B0B0D] border border-white/12 hover:border-[#FF6A13] text-xs font-bold text-white/80 hover:text-white transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                أو اختر التاريخ والوقت المحدد للفتح التلقائي
              </label>
              <input
                type="datetime-local"
                value={draft.endsAt}
                onChange={(e) => setDraft({ ...draft, endsAt: e.target.value })}
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div className="text-xs leading-relaxed">
              {draft.endsAt ? (
                isEndInPast ? (
                  <p className="text-amber-300 font-bold">
                    تنبيه: الموعد المحدد في الماضي — سيتم فتح المتجر تلقائيًا ما لم تختر وقتًا قادمًا.
                  </p>
                ) : (
                  <p className="text-emerald-300 font-bold">
                    سيفتح المتجر تلقائيًا للزوار في: {formattedEnd}
                  </p>
                )
              ) : (
                <p className="text-white/50">
                  بدون مؤقت: يظل الموقع في وضع الصيانة حتى تضغط «فتح المتجر الآن».
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              الرسالة التي تظهر للزوار أثناء الصيانة
            </label>
            <textarea
              rows={3}
              maxLength={LIMITS.SUMMARY_MAX}
              value={draft.message}
              onChange={(e) => setDraft({ ...draft, message: e.target.value })}
              placeholder="نقوم حاليًا بتحديث المنتجات والأسعار، وسنعود للعمل قريبًا."
              className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none resize-none leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              ملاحظة إضافية أسفل الرسالة (اختياري)
            </label>
            <input
              type="text"
              maxLength={LIMITS.DETAILS_MAX}
              value={draft.returnNote}
              onChange={(e) => setDraft({ ...draft, returnNote: e.target.value })}
              placeholder="للطلبات العاجلة تواصل معنا عبر واتساب."
              className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>حفظ إعدادات الصيانة</span>
          </button>
        </div>
      </form>
    </div>
  );
}
