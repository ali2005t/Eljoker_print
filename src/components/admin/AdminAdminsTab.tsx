import { useState, type FormEvent } from 'react';
import {
  Loader2,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  provisionEmailPasswordAccount,
} from '../../lib/firebase';
import {
  addAdminEmail,
  removeAdminEmail,
  setBootstrapOwnerEnabled,
} from '../../lib/storeService';
import { EMAIL_KEY_PATTERN, type AdminEmailRecord } from '../../types/store';

interface AdminAdminsTabProps {
  admins: AdminEmailRecord[];
  bootstrapEnabled: boolean;
  currentEmail: string;
  loading: boolean;
  onReload: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AdminAdminsTab({
  admins,
  bootstrapEnabled,
  currentEmail,
  loading,
  onReload,
  onNotify,
}: AdminAdminsTabProps) {
  const [emailInput, setEmailInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [removingEmail, setRemovingEmail] = useState('');
  const [confirmRemoveEmail, setConfirmRemoveEmail] = useState('');
  const [togglingBootstrap, setTogglingBootstrap] = useState(false);
  const [confirmDisableBootstrap, setConfirmDisableBootstrap] = useState(false);

  const normalizedCurrent = currentEmail.trim().toLowerCase();
  const isCurrentInList = admins.some((a) => a.email === normalizedCurrent);
  const otherAdminsExist = admins.some(
    (a) => a.email !== BOOTSTRAPPED_ADMIN_EMAIL
  );

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!EMAIL_KEY_PATTERN.test(cleanEmail)) {
      onNotify('يرجى إدخال بريد إلكتروني صحيح.', true);
      return;
    }
    if (passwordInput && passwordInput.length < 6) {
      onNotify('كلمة المرور يجب ألا تقل عن 6 أحرف.', true);
      return;
    }
    setSaving(true);
    try {
      let note = ' يقدر الآن يسجّل الدخول بحساب جوجل أو بحسابه المؤكّد.';
      if (passwordInput) {
        const res = await provisionEmailPasswordAccount(cleanEmail, passwordInput);
        if (res === 'created_email_sent') {
          note = ' وتم إنشاء حساب الدخول وإرسال رابط تأكيد لبريده الإلكتروني.';
        } else if (res === 'created_email_failed') {
          note = ' وتم إنشاء حساب الدخول (يمكنه طلب رابط التفعيل عند أول دخول).';
        } else {
          note = ' (الحساب موجود بالفعل في Firebase Auth).';
        }
      }
      await addAdminEmail(cleanEmail, labelInput.trim() || 'مشرف متجر');
      setEmailInput('');
      setLabelInput('');
      setPasswordInput('');
      await onReload();
      onNotify(`تمت إضافة "${cleanEmail}" كمشرف.${note}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّرت إضافة المشرف.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (targetEmail: string) => {
    const isLastWayIn =
      admins.length === 1 &&
      !bootstrapEnabled &&
      admins[0]?.email === targetEmail;
    if (isLastWayIn) {
      onNotify(
        'لا يمكن حذف آخر مشرف نشط حتى لا تُغلق لوحة التحكم بالكامل. أضف مشرفًا آخر أولًا.',
        true
      );
      setConfirmRemoveEmail('');
      return;
    }
    setRemovingEmail(targetEmail);
    try {
      await removeAdminEmail(targetEmail);
      setConfirmRemoveEmail('');
      await onReload();
      onNotify(`تمت إزالة صلاحية "${targetEmail}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حذف المشرف.', true);
    } finally {
      setRemovingEmail('');
    }
  };

  const handleToggleBootstrap = async (enable: boolean) => {
    if (!enable && !otherAdminsExist) {
      onNotify(
        'أضف بريد جوجل جديدًا في القائمة بالأعلى أولًا قبل تعطيل الحساب المبدئي، حتى لا تفقد الدخول للوحة التحكم.',
        true
      );
      setConfirmDisableBootstrap(false);
      return;
    }
    setTogglingBootstrap(true);
    try {
      await setBootstrapOwnerEnabled(enable);
      setConfirmDisableBootstrap(false);
      await onReload();
      onNotify(
        enable
          ? 'تم إعادة تفعيل صلاحية الحساب المبدئي.'
          : 'تم نقل الإدارة وتعطيل صلاحية الحساب المبدئي بنجاح.'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تعديل إعدادات الأمان.',
        true
      );
    } finally {
      setTogglingBootstrap(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
        أضف أي حساب جوجل جديد ليصبح مشرفًا كامل الصلاحية فورًا من غير ما ترجع
        للمبرمج، وتقدر بعد ما تتأكد من دخوله تعطل صلاحية الإيميل المبدئي
        وتستبدله بالكامل.
      </p>

      {/* Add Admin Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#141417] border border-white/10 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-white">
          <UserPlus className="w-4 h-4 text-[#FF6A13]" />
          <span>إضافة مشرف جديد بحساب جوجل</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              البريد الإلكتروني <span className="text-[#FF6A13]">*</span>
            </label>
            <input
              type="email"
              dir="ltr"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="name@gmail.com"
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              الاسم أو الصفة (اختياري)
            </label>
            <input
              type="text"
              maxLength={80}
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="صاحب المتجر"
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              كلمة المرور (اختياري)
            </label>
            <input
              type="password"
              dir="ltr"
              minLength={6}
              autoComplete="new-password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="6 أحرف فأكثر"
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white text-sm font-bold transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>إضافة</span>
            </button>
          </div>
        </div>
        <p className="text-[11px] text-white/45 leading-relaxed">
          عند كتابة كلمة مرور، يتم إنشاء حساب الدخول وإرسال رابط تأكيد للبريد تلقائيًا دون تسجيل خروجك (ولا تُحفظ كلمة المرور داخل قاعدة البيانات).
        </p>
      </form>

      {/* Initial Bootstrap Owner Card */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          bootstrapEnabled
            ? 'bg-[#141417] border-[#FF6A13]/35'
            : 'bg-[#141417] border-white/10 opacity-85'
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#FF6A13]" />
            <span className="text-sm font-extrabold text-white">
              الحساب المبدئي للوحة التحكم
            </span>
            <span
              className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                bootstrapEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-white/10 border-white/15 text-white/60'
              }`}
            >
              {bootstrapEnabled ? 'مفعّل' : 'موقوف'}
            </span>
          </div>
          <p dir="ltr" className="text-xs font-bold text-[#FF8A3D] text-right">
            {BOOTSTRAPPED_ADMIN_EMAIL}
          </p>
          <p className="text-xs text-white/55">
            {bootstrapEnabled
              ? 'يمكنك تعطيل هذا الحساب بعد إضافة بريد جوجل آخر والتأكد من أنه يعمل.'
              : 'تم تعطيل الصلاحية التلقائية لهذا الحساب؛ الدخول الآن مقتصر على الإيميلات المضافة بالقائمة بالأسفل فقط.'}
          </p>
        </div>

        <div className="shrink-0">
          {bootstrapEnabled ? (
            confirmDisableBootstrap ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={togglingBootstrap}
                  onClick={() => handleToggleBootstrap(false)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
                >
                  {togglingBootstrap ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserX className="w-3.5 h-3.5" />
                  )}
                  <span>تأكيد التعطيل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDisableBootstrap(false)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/[0.06] text-white/75 text-xs font-bold"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDisableBootstrap(true)}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0D] border border-white/15 hover:border-rose-500/60 text-xs font-bold text-rose-200 transition-colors"
              >
                <UserX className="w-4 h-4" />
                <span>تعطيل الحساب المبدئي</span>
              </button>
            )
          ) : (
            <button
              type="button"
              disabled={togglingBootstrap}
              onClick={() => handleToggleBootstrap(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0D] border border-emerald-500/45 hover:bg-emerald-500/15 text-xs font-bold text-emerald-300 transition-colors"
            >
              {togglingBootstrap ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
              <span>إعادة التفعيل</span>
            </button>
          )}
        </div>
      </div>

      {/* Admins List */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-white">
          المشرفون المضافون يدويًا ({admins.length})
        </h3>

        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
            <p className="text-sm font-semibold">جاري تحميل المشرفين...</p>
          </div>
        ) : admins.length === 0 ? (
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-8 text-center text-sm text-white/55">
            لا يوجد مشرفون مضافون بعد. أضف أي حساب جوجل بالأعلى لمنحه صلاحية
            إدارة المتجر بالكامل.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {admins.map((admin) => {
              const isSelf = admin.email === normalizedCurrent;
              return (
                <div
                  key={admin.email}
                  className="rounded-2xl bg-[#141417] border border-white/10 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-white truncate">
                        {admin.label || 'مشرف متجر'}
                      </p>
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded bg-[#FF6A13]/15 border border-[#FF6A13]/35 text-[10px] font-bold text-[#FF8A3D]">
                          حسابك الحالي
                        </span>
                      )}
                    </div>
                    <p
                      dir="ltr"
                      className="text-xs font-bold text-white/70 truncate text-right"
                    >
                      {admin.email}
                    </p>
                  </div>

                  {confirmRemoveEmail === admin.email ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={removingEmail === admin.email}
                        onClick={() => handleRemove(admin.email)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                      >
                        {removingEmail === admin.email ? 'جاري...' : 'تأكيد'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveEmail('')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/[0.06] text-white/75 text-xs font-bold"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`إزالة صلاحية ${admin.email}`}
                      onClick={() => setConfirmRemoveEmail(admin.email)}
                      className="w-9 h-9 rounded-lg hover:bg-rose-500/15 text-rose-300/80 hover:text-rose-200 flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!isCurrentInList && normalizedCurrent === BOOTSTRAPPED_ADMIN_EMAIL && (
          <p className="text-[11px] text-white/50">
            نصيحة: لو عايز تنقل لوحة التحكم لإيميل تاني، ضيف الإيميل الجديد هنا،
            جرب تسجّل دخول بيه من متصفح تاني أو بعد الخروج، وبعدها تقدر تعطل
            الحساب المبدئي بأمان.
          </p>
        )}
      </div>
    </div>
  );
}
