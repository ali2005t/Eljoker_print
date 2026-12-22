import { useRef, useState, type FormEvent } from 'react';
import {
  Clock,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  deleteShippingZoneAdmin,
  saveShippingZoneAdmin,
  seedDefaultShippingZonesAdmin,
} from '../../lib/storeService';
import {
  DEFAULT_SHIPPING_ZONES,
  formatEgp,
  slugifyProductId,
  type ShippingZoneRecord,
} from '../../types/store';

interface AdminShippingTabProps {
  zones: ShippingZoneRecord[];
  loading: boolean;
  onReload: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface ZoneFormState {
  isNew: boolean;
  id: string;
  name: string;
  fee: string;
  estimatedDays: string;
  sortOrder: string;
  active: boolean;
}

const EMPTY_FORM: ZoneFormState = {
  isNew: true,
  id: '',
  name: '',
  fee: '50',
  estimatedDays: '2 - 3 أيام عمل',
  sortOrder: '1',
  active: true,
};

export function AdminShippingTab({
  zones,
  loading,
  onReload,
  onNotify,
}: AdminShippingTabProps) {
  const [form, setForm] = useState<ZoneFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const formRef = useRef<HTMLFormElement | null>(null);

  const missingCount = DEFAULT_SHIPPING_ZONES.filter(
    (def) => !zones.some((z) => z.id === def.id)
  ).length;

  const scrollToForm = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const openNewForm = () => {
    setForm({
      ...EMPTY_FORM,
      sortOrder: String(zones.length + 1),
    });
    scrollToForm();
  };

  const openEditForm = (zone: ShippingZoneRecord) => {
    setForm({
      isNew: false,
      id: zone.id,
      name: zone.name,
      fee: String(zone.fee ?? 0),
      estimatedDays: zone.estimatedDays ?? '',
      sortOrder: String(zone.sortOrder ?? 1),
      active: Boolean(zone.active),
    });
    scrollToForm();
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const added = await seedDefaultShippingZonesAdmin();
      await onReload();
      if (added > 0) {
        onNotify(`تم استيراد ${added} منطقة شحن افتراضية بنجاح.`);
      } else {
        onNotify('جميع مناطق الشحن الافتراضية موجودة بالفعل.');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر استيراد أسعار الشحن.',
        true
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const cleanName = form.name.trim();
    if (cleanName.length < 2) {
      onNotify('يرجى إدخال اسم المنطقة أو المحافظة.', true);
      return;
    }

    const finalId = form.isNew
      ? slugifyProductId(form.id.trim() || cleanName, 'zone')
      : form.id;

    setSaving(true);
    try {
      await saveShippingZoneAdmin({
        id: finalId,
        name: cleanName,
        fee: Math.max(0, Number(form.fee) || 0),
        estimatedDays: form.estimatedDays.trim() || '2 - 4 أيام عمل',
        sortOrder: Math.max(0, parseInt(form.sortOrder, 10) || 1),
        active: form.active,
        isNew: form.isNew,
      });
      await onReload();
      setForm(null);
      onNotify(
        form.isNew
          ? `تمت إضافة منطقة "${cleanName}"`
          : `تم تحديث سعر شحن "${cleanName}"`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حفظ منطقة الشحن.',
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (zone: ShippingZoneRecord) => {
    setTogglingId(zone.id);
    try {
      await saveShippingZoneAdmin({
        id: zone.id,
        name: zone.name,
        fee: Number(zone.fee) || 0,
        estimatedDays: zone.estimatedDays ?? '',
        sortOrder: Number(zone.sortOrder) || 1,
        active: !zone.active,
        isNew: false,
      });
      await onReload();
      onNotify(
        !zone.active
          ? `تم تفعيل الشحن إلى "${zone.name}"`
          : `تم إيقاف الشحن إلى "${zone.name}"`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تحديث الحالة.',
        true
      );
    } finally {
      setTogglingId('');
    }
  };

  const handleDelete = async (zone: ShippingZoneRecord) => {
    setDeletingId(zone.id);
    try {
      await deleteShippingZoneAdmin(zone.id);
      await onReload();
      setConfirmDeleteId('');
      onNotify(`تم حذف منطقة "${zone.name}"`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حذف منطقة الشحن.',
        true
      );
    } finally {
      setDeletingId('');
    }
  };

  const activeCount = zones.filter((z) => z.active).length;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-white/60">
          مناطق الشحن المفعّلة:{' '}
          <span className="font-extrabold text-white tabular-nums">
            {activeCount}
          </span>{' '}
          من{' '}
          <span className="font-bold text-white/80 tabular-nums">
            {zones.length}
          </span>{' '}
          — تظهر تلقائيًا في نموذج الطلب للعملاء.
        </p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          {missingCount > 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#141417] border border-[#FF6A13]/45 hover:bg-[#FF6A13]/15 text-xs sm:text-sm font-bold text-[#FF8A3D] transition-colors whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>استيراد الأسعار الافتراضية ({missingCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={openNewForm}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة منطقة شحن</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {form && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-5 sm:p-6 space-y-4 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <h3 className="text-base font-extrabold text-white">
              {form.isNew ? 'إضافة منطقة شحن جديدة' : `تعديل: ${form.name}`}
            </h3>
            <button
              type="button"
              onClick={() => setForm(null)}
              aria-label="إغلاق النموذج"
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                اسم المنطقة أو المحافظة <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: القاهرة الكبرى"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                سعر التوصيل (ج.م) — 0 مجاني
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={form.fee}
                onChange={(e) => setForm({ ...form, fee: e.target.value })}
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm font-bold text-white outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                مدة التوصيل المتوقعة
              </label>
              <input
                type="text"
                maxLength={60}
                value={form.estimatedDays}
                onChange={(e) =>
                  setForm({ ...form, estimatedDays: e.target.value })
                }
                placeholder="مثال: 1 - 3 أيام عمل"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                ترتيب الظهور
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: e.target.value })
                }
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-bold text-white/85">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-[#FF6A13]"
              />
              <span>تفعيل هذه المنطقة للعملاء</span>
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
                <span>{form.isNew ? 'إضافة المنطقة' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* List */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
          <p className="text-sm font-semibold">جاري تحميل أسعار الشحن...</p>
        </div>
      ) : zones.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-4">
          <Truck className="w-8 h-8 text-[#FF6A13] mx-auto" />
          <p className="text-base font-extrabold text-white">
            لم يتم تخصيص أسعار الشحن بعد
          </p>
          <p className="text-sm text-white/60 max-w-md mx-auto">
            المتجر يستخدم حاليًا الأسعار الافتراضية تلقائيًا. اضغط على الزر
            بالأسفل لاستيراد {DEFAULT_SHIPPING_ZONES.length} مناطق شحن وتعديلها
            بحرية.
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>استيراد الأسعار الافتراضية الآن</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {zones.map((zone) => {
            const isFree = (Number(zone.fee) || 0) <= 0;
            return (
              <div
                key={zone.id}
                className={`rounded-2xl bg-[#141417] border p-4 sm:p-5 flex flex-col gap-3 ${
                  zone.active ? 'border-white/10' : 'border-white/5 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#0B0B0D] border border-white/10 flex items-center justify-center shrink-0">
                      <Truck className="w-5 h-5 text-[#FF6A13]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-white truncate">
                        {zone.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/50">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {zone.estimatedDays || 'غير محدد'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-white/40 tabular-nums shrink-0">
                    #{zone.sortOrder}
                  </span>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-white/[0.06]">
                  <span className="text-xs text-white/55 font-semibold">
                    تكلفة الشحن
                  </span>
                  <span
                    className={`text-sm font-extrabold tabular-nums ${
                      isFree ? 'text-emerald-400' : 'text-[#FF6A13]'
                    }`}
                  >
                    {isFree ? 'مجاني (0 ج.م)' : formatEgp(zone.fee)}
                  </span>
                </div>

                <div className="mt-auto pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(zone)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#FF6A13]" />
                      <span>تعديل</span>
                    </button>

                    <button
                      type="button"
                      disabled={togglingId === zone.id}
                      onClick={() => handleToggleActive(zone)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-white/25 text-xs font-bold text-white/80"
                    >
                      {zone.active ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          <span>تفعيل</span>
                        </>
                      )}
                    </button>
                  </div>

                  {confirmDeleteId === zone.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === zone.id}
                        onClick={() => handleDelete(zone)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                      >
                        حذف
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
                      aria-label={`حذف ${zone.name}`}
                      onClick={() => setConfirmDeleteId(zone.id)}
                      className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 hover:text-rose-200 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
