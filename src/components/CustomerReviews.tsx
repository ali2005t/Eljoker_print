import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, MessageSquarePlus, Quote, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { submitCustomerReview } from '../lib/storeService';

const RATING_LABELS: Record<number, string> = {
  1: 'يحتاج تحسين',
  2: 'مقبول',
  3: 'جيد',
  4: 'جيد جدًا',
  5: 'ممتاز',
};

function StarRow({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const safe = Math.max(1, Math.min(5, Math.round(rating)));
  const iconCls = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`التقييم ${safe} من 5 نجوم`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconCls} ${
            star <= safe
              ? 'fill-amber-400 text-amber-400'
              : 'fill-transparent text-white/20'
          }`}
        />
      ))}
    </div>
  );
}

export function CustomerReviews() {
  const { reviews, products, siteConfig } = useStore();

  const [formOpen, setFormOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [productName, setProductName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedOk, setSubmittedOk] = useState(false);

  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return { average: 0, count: 0 };
    }
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return {
      average: Math.round((sum / reviews.length) * 10) / 10,
      count: reviews.length,
    };
  }, [reviews]);

  const activeStarPreview = hoveredRating || rating;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedOk(false);

    const cleanName = customerName.trim();
    const cleanComment = comment.trim();
    if (cleanName.length < 2) {
      setErrorMsg('اكتب اسمك الأول أو الكامل (حرفين على الأقل).');
      return;
    }
    if (cleanComment.length < 4) {
      setErrorMsg('اكتب تعليقك أو تجربتك معنا (4 أحرف على الأقل).');
      return;
    }

    setSubmitting(true);
    try {
      await submitCustomerReview({
        customerName: cleanName,
        rating,
        comment: cleanComment,
        productName: productName.trim(),
        customerPhone: customerPhone.trim(),
      });
      setSubmittedOk(true);
      setCustomerName('');
      setRating(5);
      setProductName('');
      setCustomerPhone('');
      setComment('');
      setFormOpen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'تعذّر إرسال تقييمك حاليًا. حاول مرة أخرى.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      className="relative py-16 sm:py-24 bg-[#0B0B0D] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF6A13] tracking-wide">
              <Star className="w-4 h-4 fill-[#FF6A13] text-[#FF6A13]" />
              <span>آراء العملاء</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight">
              ثقة عملائنا في{' '}
              <span className="text-[#FF6A13]">{siteConfig.brandName}</span>
            </h2>
            <p className="text-sm sm:text-base text-white/65 leading-relaxed">
              شاركنا تجربتك معانا ورأيك في جودة الطباعة والخدمة — كل التقييمات بتتراجع الأول عشان نحافظ على مصداقية الآراء المعروضة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {stats.count > 0 && (
              <div className="rounded-2xl bg-[#141417] border border-white/10 px-5 py-3 flex items-center gap-3.5">
                <div className="text-right">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-white tabular-nums">
                      {stats.average.toFixed(1)}
                    </span>
                    <span className="text-xs font-bold text-white/45">/ 5</span>
                  </div>
                  <p className="text-[11px] font-semibold text-white/55">
                    من {stats.count} {stats.count === 1 ? 'تقييم' : 'تقييمات'}
                  </p>
                </div>
                <div className="h-9 w-px bg-white/10" />
                <StarRow rating={Math.round(stats.average)} />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSubmittedOk(false);
                setErrorMsg('');
                setFormOpen((prev) => !prev);
              }}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-extrabold transition-colors whitespace-nowrap"
            >
              {formOpen ? (
                <>
                  <X className="w-4 h-4" />
                  <span>إغلاق النموذج</span>
                </>
              ) : (
                <>
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>أضف تقييمك ورأيك</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Success Message Banner */}
        {submittedOk && (
          <div
            role="status"
            className="rounded-2xl bg-emerald-950/45 border border-emerald-500/40 p-4 sm:p-5 flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-extrabold text-emerald-200">
                شكرًا لرأيك! وصل تقييمك للمراجعة بنجاح.
              </p>
              <p className="text-xs sm:text-sm text-emerald-100/80">
                هيظهر تعليقك وتقييمك هنا على الموقع مباشرة بعد موافقة الإدارة.
              </p>
            </div>
          </div>
        )}

        {/* Expandable Review Submission Form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-[#141417] border border-[#FF6A13]/40 p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  شاركنا رأيك وتقييمك
                </h3>
                <p className="text-xs text-white/55 mt-0.5">
                  اختر عدد النجوم واكتب تجربتك مع الطلب أو جودة الطباعة.
                </p>
              </div>

              {/* Interactive Star Selector */}
              <div className="flex items-center gap-3">
                <div
                  className="inline-flex items-center gap-1"
                  role="radiogroup"
                  aria-label="اختيار عدد النجوم"
                  onMouseLeave={() => setHoveredRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= activeStarPreview;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`${star} من 5 نجوم`}
                        onMouseEnter={() => setHoveredRating(star)}
                        onClick={() => setRating(star)}
                        className="p-1 rounded-lg hover:bg-white/[0.06] transition-transform hover:scale-110 focus:outline-none"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            filled
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-transparent text-white/25'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-extrabold text-amber-300 min-w-[68px]">
                  {RATING_LABELS[activeStarPreview] || 'ممتاز'}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-950/45 border border-rose-500/40 px-4 py-3 text-xs sm:text-sm font-bold text-rose-200">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-white/80 mb-1.5">
                  الاسم <span className="text-[#FF6A13]">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-white/80 mb-1.5">
                  المنتج أو الخدمة (اختياري)
                </label>
                <select
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  <option value="" className="bg-[#0B0B0D]">
                    تقييم عام للمتجر
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.name} className="bg-[#0B0B0D]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-1">
                <label className="block text-xs font-bold text-white/80 mb-1.5">
                  رقم واتساب / هاتف (اختياري — لا يظهر للجمهور)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={24}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none text-left"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                تعليقك ورأيك <span className="text-[#FF6A13]">*</span>
              </label>
              <textarea
                rows={3}
                required
                minLength={4}
                maxLength={600}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="احكيلنا عن رأيك في جودة الطباعة، التغليف، وسرعة التسليم..."
                className="w-full rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-white/50">
                سيتم مراجعة تعليقك من قبل الإدارة قبل نشره على الصفحة الرئيسية.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white/80 text-xs sm:text-sm font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[42px] inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>إرسال التقييم</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Approved Reviews Grid */}
        {reviews.length === 0 ? (
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] py-12 px-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF6A13]/12 border border-[#FF6A13]/25 flex items-center justify-center">
              <Star className="w-7 h-7 text-[#FF6A13]" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-white">
                كن أول من يشاركنا رأيه!
              </h3>
              <p className="text-sm text-white/60 max-w-md mx-auto">
                لسه مفيش تقييمات منشورة — لو تعاملت مع {siteConfig.brandName}، اكتب رأيك وقيّم تجربتك معانا.
              </p>
            </div>
            {!formOpen && (
              <button
                type="button"
                onClick={() => {
                  setSubmittedOk(false);
                  setFormOpen(true);
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white/[0.07] hover:bg-[#FF6A13] border border-white/10 hover:border-[#FF6A13] text-white text-sm font-bold transition-colors"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>اكتب أول تقييم</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {reviews.map((review) => {
              const initial = (review.customerName || 'ع').trim().charAt(0) || 'ع';
              return (
                <article
                  key={review.id}
                  className="rounded-2xl bg-[#141417] border border-white/[0.08] hover:border-[#FF6A13]/35 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <StarRow rating={review.rating} />
                      <Quote className="w-5 h-5 text-[#FF6A13]/40 shrink-0" />
                    </div>

                    <p className="text-sm text-white/85 leading-relaxed whitespace-pre-line">
                      {review.comment}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/30 flex items-center justify-center text-sm font-black text-[#FF8A3D] shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-white truncate">
                          {review.customerName}
                        </p>
                        {review.productName && (
                          <p className="text-[11px] font-semibold text-[#FF8A3D]/90 truncate">
                            {review.productName}
                          </p>
                        )}
                      </div>
                    </div>

                    {review.dateLabel && (
                      <span className="text-[11px] text-white/45 shrink-0">
                        {review.dateLabel}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
