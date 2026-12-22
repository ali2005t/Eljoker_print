import { useState, type FormEvent } from 'react';
import {
  Banknote,
  Building2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  deletePaymentMethodAdmin,
  savePaymentMethodAdmin,
  seedDefaultPaymentMethodsAdmin,
} from '../../lib/storeService';
import {
  DEFAULT_PAYMENT_METHODS,
  LIMITS,
  PAYMENT_TYPE_LABELS,
  slugifyProductId,
  type PaymentMethodRecord,
  type PaymentMethodType,
} from '../../types/store';

interface AdminPaymentsTabProps {
  methods: PaymentMethodRecord[];
  loading: boolean;
  onReload: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface PaymentFormState {
  isNew: boolean;
  id: string;
  name: string;
  type: PaymentMethodType;
  accountDetails: string;
  instructions: string;
  sortOrder: string;
  active: boolean;
}

const EMPTY_PAYMENT_FORM: PaymentFormState = {
  isNew: true,
  id: '',
  name: '',
  type: 'wallet',
  accountDetails: '',
  instructions: '',
  sortOrder: '1',
  active: true,
};

function getMethodIcon(type: PaymentMethodType) {
  switch (type) {
    case 'wallet':
      return Wallet;
    case 'instapay':
      return Smartphone;
    case 'bank':
      return Building2;
    case 'cod':
    default:
      return Banknote;
  }
}

export function AdminPaymentsTab({
  methods,
  loading,
  onReload,
  onNotify,
}: AdminPaymentsTabProps) {
  const [form, setForm] = useState<PaymentFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const missingCount = DEFAULT_PAYMENT_METHODS.filter(
    (m) => !methods.some((existing) => existing.id === m.id)
  ).length;

  const openEdit = (m: PaymentMethodRecord) => {
    setForm({
      isNew: false,
      id: m.id,
      name: m.name,
      type: m.type,
      accountDetails: m.accountDetails ?? '',
      instructions: m.instructions ?? '',
      sortOrder: String(m.sortOrder ?? 1),
      active: Boolean(m.active),
    });
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const added = await seedDefaultPaymentMethodsAdmin();
      await onReload();
      if (added > 0) {
        onNotify(`تم استيراد ${added} من طرق الدفع الافتراضية.`);
      } else {
        onNotify('جميع طرق الدفع الافتراضية موجودة بالفعل.');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر استيراد طرق الدفع.',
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
      onNotify('يرجى إدخال اسم طريقة الدفع.', true);
      return;
    }

    const finalId = form.isNew
      ? slugifyProductId(form.id.trim() || `${form.type}-${cleanName}`, 'pay')
      : form.id;

    setSaving(true);
    try {
      await savePaymentMethodAdmin({
        id: finalId,
        name: cleanName,
        type: form.type,
        accountDetails: form.accountDetails.trim(),
        instructions: form.instructions.trim(),
        sortOrder: Math.max(0, parseInt(form.sortOrder, 10) || 1),
        active: form.active,
        isNew: form.isNew,
      });
      await onReload();
      setForm(null);
      onNotify(
        form.isNew
          ? `تمت إضافة طريقة الدفع "${cleanName}"`
          : `تم تحديث "${cleanName}"`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حفظ طريقة الدفع.',
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (m: PaymentMethodRecord) => {
    setTogglingId(m.id);
    try {
      await savePaymentMethodAdmin({
        ...m,
        active: !m.active,
        isNew: false,
      });
      await onReload();
      onNotify(!m.active ? `تم تفعيل "${m.name}"` : `تم إيقاف "${m.name}"`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تحديث الحالة.',
        true
      );
    } finally {
      setTogglingId('');
    }
  };

  const handleDelete = async (m: PaymentMethodRecord) => {
    setDeletingId(m.id);
    try {
      await deletePaymentMethodAdmin(m.id);
      await onReload();
      setConfirmDeleteId('');
      onNotify(`تم حذف طريقة الدفع "${m.name}"`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حذف طريقة الدفع.',
        true
      );
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-white/60">
          طرق الدفع المسجّلة:{' '}
          <span className="font-extrabold text-white tabular-nums">
            {methods.length}
          </span>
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
              <span>استيراد الطرق الافتراضية ({missingCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setForm({
                ...EMPTY_PAYMENT_FORM,
                sortOrder: String(methods.length + 1),
              })
            }
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة طريقة دفع</span>
          </button>
        </div>
      </div>

      {form && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <h3 className="text-base font-extrabold text-white">
              {form.isNew ? 'إضافة طريقة دفع جديدة' : `تعديل: ${form.name}`}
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
            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                اسم طريقة الدفع <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.METHOD_NAME_MAX}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: فودافون كاش"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                النوع
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as PaymentMethodType })
                }
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              >
                {Object.entries(PAYMENT_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key} className="bg-[#0B0B0D]">
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                رقم المحفظة / الحساب / إنستاباي
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={LIMITS.ACCOUNT_DETAILS_MAX}
                value={form.accountDetails}
                onChange={(e) =>
                  setForm({ ...form, accountDetails: e.target.value })
                }
                placeholder="01xxxxxxxxx / name@instapay"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                الترتيب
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

          <div>
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              تعليمات تظهر للعميل عند اختيار هذه الطريقة
            </label>
            <textarea
              rows={2}
              maxLength={LIMITS.INSTRUCTIONS_MAX}
              value={form.instructions}
              onChange={(e) =>
                setForm({ ...form, instructions: e.target.value })
              }
              placeholder="مثال: يرجى تأكيد المبلغ قبل التحويل ثم كتابة رقم العملية..."
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-bold text-white/85">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-[#FF6A13]"
              />
              <span>مفعّلة وتظهر للعملاء عند الطلب</span>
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
                <span>{form.isNew ? 'إضافة الطريقة' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
          <p className="text-sm font-semibold">جاري تحميل طرق الدفع...</p>
        </div>
      ) : methods.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-4">
          <p className="text-base font-extrabold text-white">
            لا توجد طرق دفع مخصصة في قاعدة البيانات بعد
          </p>
          <p className="text-sm text-white/60 max-w-md mx-auto">
            المتجر يفعّل حاليًا الدفع عند الاستلام وفودافون كاش افتراضيًا. اضغط
            لاستيراد كل الطرق وإضافة بيانات حساباتك.
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>استيراد طرق الدفع الافتراضية</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {methods.map((method) => {
            const Icon = getMethodIcon(method.type);
            return (
              <div
                key={method.id}
                className={`rounded-2xl bg-[#141417] border p-5 flex flex-col gap-4 ${
                  method.active ? 'border-white/10' : 'border-white/5 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#0B0B0D] border border-white/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#FF6A13]" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {method.name}
                      </h3>
                      <p className="text-xs text-white/55">
                        {PAYMENT_TYPE_LABELS[method.type]}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                      method.active
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-white/10 border-white/15 text-white/60'
                    }`}
                  >
                    {method.active ? 'مفعّلة' : 'موقوفة'}
                  </span>
                </div>

                {method.accountDetails && (
                  <p
                    dir="ltr"
                    className="text-sm font-extrabold text-[#FF6A13] bg-[#0B0B0D] border border-white/[0.08] rounded-lg px-3 py-2 text-left tabular-nums"
                  >
                    {method.accountDetails}
                  </p>
                )}

                {method.instructions && (
                  <p className="text-xs text-white/65 leading-relaxed">
                    {method.instructions}
                  </p>
                )}

                <div className="mt-auto pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(method)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#FF6A13]" />
                      <span>تعديل</span>
                    </button>

                    <button
                      type="button"
                      disabled={togglingId === method.id}
                      onClick={() => handleToggle(method)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-white/25 text-xs font-bold text-white/80"
                    >
                      {method.active ? (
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

                  {confirmDeleteId === method.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === method.id}
                        onClick={() => handleDelete(method)}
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
                      aria-label={`حذف ${method.name}`}
                      onClick={() => setConfirmDeleteId(method.id)}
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
