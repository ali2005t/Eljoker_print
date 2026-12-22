import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Hash,
  Loader2,
  Package,
  Phone,
  Printer,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/catalog';
import { trackOrderByCode, trackOrdersByPhone } from '../lib/storeService';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatEgp,
  sanitizeOrderCodeInput,
  toLatinDigits,
  type OrderStatus,
  type OrderTrackingRecord,
} from '../types/store';
import { WhatsAppIcon } from './WhatsAppIcon';

interface OrderTrackingPageProps {
  initialCode?: string;
  onBackHome: (sectionId?: string) => void;
}

const PROGRESS_STEPS: Array<{
  key: Exclude<OrderStatus, 'cancelled'>;
  label: string;
  icon: typeof Clock;
}> = [
  { key: 'new', label: 'طلب جديد', icon: Clock },
  { key: 'reviewing', label: 'قيد المراجعة', icon: ClipboardCheck },
  { key: 'in_production', label: 'جاري التنفيذ', icon: Printer },
  { key: 'shipped', label: 'تم الشحن', icon: Truck },
  { key: 'completed', label: 'تم التسليم', icon: CheckCircle2 },
];

function formatTrackingDate(value: OrderTrackingRecord['updatedAt']): string {
  if (!value) return 'الآن';
  try {
    const date =
      typeof value.toDate === 'function'
        ? value.toDate()
        : typeof value.seconds === 'number'
          ? new Date(value.seconds * 1000)
          : null;
    if (!date) return 'الآن';
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return 'الآن';
  }
}

export function OrderTrackingPage({
  initialCode = '',
  onBackHome,
}: OrderTrackingPageProps) {
  const [mode, setMode] = useState<'code' | 'phone'>('code');
  const [queryText, setQueryText] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<OrderTrackingRecord[]>([]);

  const runSearch = async (targetMode: 'code' | 'phone', rawValue: string) => {
    const clean = toLatinDigits(rawValue).trim();
    if (!clean) {
      setError(
        targetMode === 'code'
          ? 'اكتب رقم الطلب مثل: JK-AB12345'
          : 'اكتب رقم الهاتف أو الواتساب المسجّل مع الطلب.'
      );
      return;
    }

    // Auto-detect format so searching works even if the user didn't switch tabs
    let effectiveMode = targetMode;
    const codeCandidate = sanitizeOrderCodeInput(clean);
    const digitsOnly = clean.replace(/[\s+\-()]/g, '');
    if (
      targetMode === 'code' &&
      /^\d{8,15}$/.test(digitsOnly) &&
      !codeCandidate.startsWith('JK-')
    ) {
      effectiveMode = 'phone';
      setMode('phone');
    } else if (
      targetMode === 'phone' &&
      /^JK-[A-Z0-9-]{2,20}$/.test(codeCandidate)
    ) {
      effectiveMode = 'code';
      setMode('code');
    }

    setLoading(true);
    setError('');
    setSearched(true);
    try {
      if (effectiveMode === 'code') {
        const one = await trackOrderByCode(codeCandidate);
        setResults(one ? [one] : []);
      } else {
        const list = await trackOrdersByPhone(clean);
        setResults(list);
      }
    } catch (err) {
      setResults([]);
      setError(
        err instanceof Error
          ? err.message
          : 'تعذّر البحث عن الطلب حاليًا. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      setMode('code');
      setQueryText(initialCode);
      runSearch('code', initialCode);
    }
  }, [initialCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(mode, queryText);
  };

  return (
    <div className="pt-24 sm:pt-28 pb-20 sm:pb-28 bg-[#0B0B0D] min-h-screen relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-[560px] h-[300px] rounded-full bg-[#FF6A13]/[0.07] blur-[120px]"
      />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
              تتبع <span className="text-[#FF6A13]">الطلب</span>
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/65 leading-relaxed">
              اعرف حالة طلبك ومراجعة الدفع فورًا باستخدام رقم الطلب أو رقم الهاتف
              اللي سجّلت بيه.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onBackHome()}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#141417] border border-white/10 hover:border-[#FF6A13] text-sm font-bold text-white/90 transition-colors"
          >
            <ArrowRight className="w-4 h-4 text-[#FF6A13]" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </button>
        </div>

        {/* Search Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#141417] border border-white/10 p-5 sm:p-7 space-y-5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.8)]"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('code');
                setError('');
                setSearched(false);
                setResults([]);
              }}
              aria-pressed={mode === 'code'}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${
                mode === 'code'
                  ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                  : 'bg-[#0B0B0D] border-white/10 text-white/75 hover:border-white/25'
              }`}
            >
              <Hash className="w-4 h-4 shrink-0" />
              <span>برقم الطلب</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setError('');
                setSearched(false);
                setResults([]);
              }}
              aria-pressed={mode === 'phone'}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${
                mode === 'phone'
                  ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                  : 'bg-[#0B0B0D] border-white/10 text-white/75 hover:border-white/25'
              }`}
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>برقم الهاتف</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-white/40 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type={mode === 'phone' ? 'tel' : 'text'}
                dir="ltr"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={
                  mode === 'code' ? 'مثال: JK-AB12345' : 'مثال: 01142288411'
                }
                className="w-full min-h-[50px] rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] pr-11 pl-4 py-3 text-sm sm:text-base font-bold text-white placeholder:text-white/35 outline-none transition-colors text-right tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[50px] px-7 py-3 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري البحث...</span>
                </>
              ) : (
                <span>تتبع الآن</span>
              )}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs sm:text-sm font-semibold text-rose-200"
            >
              {error}
            </p>
          )}
        </form>

        {/* Results */}
        {searched && !loading && !error && results.length === 0 && (
          <div className="rounded-2xl bg-[#141417] border border-white/10 p-8 text-center space-y-3">
            <Package className="w-10 h-10 text-white/30 mx-auto" />
            <h2 className="text-lg font-extrabold text-white">
              لم نجد طلبًا مطابقًا
            </h2>
            <p className="text-sm text-white/60 max-w-md mx-auto">
              تأكد من كتابة{' '}
              {mode === 'code'
                ? 'رقم الطلب بشكل صحيح (مثال: JK-...).'
                : 'رقم الهاتف الذي استخدمته وقت إرسال الطلب.'}{' '}
              لو لسه مش ظاهر معاك تواصل معانا مباشرة على واتساب.
            </p>
            <div className="pt-2">
              <a
                href={buildWhatsAppUrl(
                  `السلام عليكم، أريد الاستفسار عن حالة طلبي: ${queryText}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/45 text-[#4ADE80] text-sm font-bold transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-5">
            {results.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status];
              const payMeta = PAYMENT_STATUS_META[order.paymentStatus];
              const isCancelled = order.status === 'cancelled';
              const activeStepIndex = PROGRESS_STEPS.findIndex(
                (s) => s.key === order.status
              );

              return (
                <div
                  key={order.orderCode}
                  className="rounded-2xl bg-[#141417] border border-white/10 p-5 sm:p-7 space-y-6"
                >
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
                    <div>
                      <p className="text-xs text-white/50">رقم الطلب</p>
                      <p
                        dir="ltr"
                        className="text-xl font-extrabold text-[#FF6A13] tracking-wider tabular-nums"
                      >
                        {order.orderCode}
                      </p>
                      <p className="mt-1 text-xs text-white/45">
                        آخر تحديث: {formatTrackingDate(order.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-md border text-xs font-bold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-md border text-xs font-bold ${payMeta.className}`}
                      >
                        {payMeta.label}
                      </span>
                    </div>
                  </div>

                  {/* Visual Stepper */}
                  {isCancelled ? (
                    <div className="p-4 rounded-xl bg-rose-500/12 border border-rose-500/35 flex items-center gap-3 text-rose-200">
                      <XCircle className="w-5 h-5 shrink-0" />
                      <p className="text-sm font-bold">
                        تم إلغاء هذا الطلب. للاستفسار يمكنك التواصل معنا على
                        واتساب.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {PROGRESS_STEPS.map((step, idx) => {
                        const StepIcon = step.icon;
                        const completed = idx <= activeStepIndex;
                        const current = idx === activeStepIndex;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-xl p-3 border text-center flex flex-col items-center gap-2 transition-colors ${
                              current
                                ? 'bg-[#FF6A13]/15 border-[#FF6A13] text-white'
                                : completed
                                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                                  : 'bg-[#0B0B0D] border-white/[0.08] text-white/40'
                            }`}
                          >
                            <StepIcon
                              className={`w-5 h-5 ${
                                current
                                  ? 'text-[#FF6A13]'
                                  : completed
                                    ? 'text-emerald-400'
                                    : 'text-white/30'
                              }`}
                            />
                            <span className="text-[11px] sm:text-xs font-bold">
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Order Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-sm">
                    <div className="p-3.5 rounded-xl bg-[#0B0B0D] border border-white/[0.07]">
                      <p className="text-xs text-white/50">المنتج</p>
                      <p className="mt-1 font-extrabold text-white">
                        {order.productName}
                      </p>
                      {order.variantLabel && (
                        <p className="text-xs text-white/65 mt-0.5">
                          {order.variantLabel}
                        </p>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0B0D] border border-white/[0.07]">
                      <p className="text-xs text-white/50">الكمية</p>
                      <p className="mt-1 font-extrabold text-white tabular-nums">
                        {order.quantityCount}
                      </p>
                      <p className="text-xs text-white/65 mt-0.5">
                        {order.quantityTier}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0B0D] border border-white/[0.07]">
                      <p className="text-xs text-white/50">
                        طريقة الدفع والإجمالي
                      </p>
                      <p className="mt-1 font-bold text-white">
                        {order.paymentMethodName}
                      </p>
                      <p className="text-xs font-extrabold text-[#FF6A13] mt-0.5 tabular-nums">
                        {order.estimatedTotal > 0
                          ? formatEgp(order.estimatedTotal)
                          : 'يُحدد بعد المراجعة'}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <a
                      href={buildWhatsAppUrl(
                        `السلام عليكم، أستفسر عن حالة طلبي رقم: ${order.orderCode} (${order.productName})`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/45 text-[#4ADE80] text-xs font-bold transition-colors"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>استفسر عن الطلب على واتساب</span>
                    </a>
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
