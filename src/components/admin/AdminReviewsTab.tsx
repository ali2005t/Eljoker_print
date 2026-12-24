import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  MessageSquareQuote,
  Phone,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  deletePublishedReviewAdmin,
  deleteReviewSubmissionAdmin,
  publishReviewAdmin,
  rejectReviewSubmissionAdmin,
} from '../../lib/storeService';
import type {
  CustomerReviewRecord,
  FirestoreProductDoc,
  OrderRecord,
} from '../../types/store';

interface AdminReviewsTabProps {
  submissions: OrderRecord[];
  published: CustomerReviewRecord[];
  products: FirestoreProductDoc[];
  loading: boolean;
  onReloadPublished: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

type ReviewSubTab = 'pending' | 'published' | 'rejected';

function StarsDisplay({ rating }: { rating: number }) {
  const safe = Math.max(1, Math.min(5, Math.round(rating)));
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${safe} من 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`w-4 h-4 ${
            n <= safe
              ? 'fill-amber-400 text-amber-400'
              : 'fill-transparent text-white/20'
          }`}
        />
      ))}
    </div>
  );
}

function formatCreatedAt(ts?: { seconds?: number; toDate?: () => Date } | null): string {
  try {
    const d = ts?.toDate ? ts.toDate() : ts?.seconds ? new Date(ts.seconds * 1000) : null;
    if (!d) return '';
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(d);
  } catch {
    return '';
  }
}

export function AdminReviewsTab({
  submissions,
  published,
  products,
  loading,
  onReloadPublished,
  onNotify,
}: AdminReviewsTabProps) {
  const [subTab, setSubTab] = useState<ReviewSubTab>('pending');
  const [busyId, setBusyId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');

  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualRating, setManualRating] = useState(5);
  const [manualProduct, setManualProduct] = useState('');
  const [manualComment, setManualComment] = useState('');
  const [manualSaving, setManualSaving] = useState(false);

  const pendingList = useMemo(
    () => submissions.filter((s) => s.status === 'new'),
    [submissions]
  );

  const rejectedList = useMemo(
    () => submissions.filter((s) => s.status === 'cancelled'),
    [submissions]
  );

  const activePublishedCount = useMemo(
    () => published.filter((r) => r.active).length,
    [published]
  );

  const handleApproveSubmission = async (sub: OrderRecord) => {
    setBusyId(sub.id);
    try {
      const productLabel =
        sub.governorate && sub.governorate !== 'عام' ? sub.governorate : '';
      await publishReviewAdmin({
        submissionOrderId: sub.id,
        customerName: sub.customerName,
        rating: sub.quantityCount || 5,
        comment: sub.notes || '',
        productName: productLabel,
        dateLabel: formatCreatedAt(sub.createdAt),
        active: true,
        sortOrder: 1,
      });
      await onReloadPublished();
      onNotify(`تمت الموافقة ونشر تقييم "${sub.customerName}" على الموقع!`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر نشر التقييم.',
        true
      );
    } finally {
      setBusyId('');
    }
  };

  const handleRejectSubmission = async (sub: OrderRecord) => {
    setBusyId(sub.id);
    try {
      await rejectReviewSubmissionAdmin(sub.id);
      onNotify(`تم رفض تقييم "${sub.customerName}" ونقله للمرفوضة.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر رفض التقييم.',
        true
      );
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteSubmission = async (sub: OrderRecord) => {
    setBusyId(sub.id);
    try {
      await deleteReviewSubmissionAdmin(sub.id);
      setConfirmDeleteId('');
      onNotify(`تم حذف تقييم "${sub.customerName}".`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حذف التقييم.',
        true
      );
    } finally {
      setBusyId('');
    }
  };

  const handleTogglePublished = async (review: CustomerReviewRecord) => {
    setBusyId(review.id);
    try {
      await publishReviewAdmin({
        id: review.id,
        customerName: review.customerName,
        rating: review.rating,
        comment: review.comment,
        productName: review.productName,
        dateLabel: review.dateLabel,
        active: !review.active,
        sortOrder: review.sortOrder,
      });
      await onReloadPublished();
      onNotify(
        !review.active
          ? `تم إظهار تقييم "${review.customerName}" على الموقع.`
          : `تم إخفاء تقييم "${review.customerName}" مؤقتًا.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تحديث حالة التقييم.',
        true
      );
    } finally {
      setBusyId('');
    }
  };

  const handleDeletePublished = async (review: CustomerReviewRecord) => {
    setBusyId(review.id);
    try {
      await deletePublishedReviewAdmin(review.id);
      await onReloadPublished();
      setConfirmDeleteId('');
      onNotify(`تم حذف تقييم "${review.customerName}" نهائيًا.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حذف التقييم المنشور.',
        true
      );
    } finally {
      setBusyId('');
    }
  };

  const handleAddManual = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = manualName.trim();
    const cleanComment = manualComment.trim();
    if (cleanName.length < 2) {
      onNotify('اكتب اسم العميل (حرفين على الأقل).', true);
      return;
    }
    if (cleanComment.length < 4) {
      onNotify('اكتب نص التقييم (4 أحرف على الأقل).', true);
      return;
    }

    setManualSaving(true);
    try {
      await publishReviewAdmin({
        customerName: cleanName,
        rating: manualRating,
        comment: cleanComment,
        productName: manualProduct.trim(),
        active: true,
        sortOrder: 1,
      });
      await onReloadPublished();
      setManualName('');
      setManualRating(5);
      setManualProduct('');
      setManualComment('');
      setManualOpen(false);
      setSubTab('published');
      onNotify(`تمت إضافة ونشر تقييم "${cleanName}" مباشرة!`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر إضافة التقييم.',
        true
      );
    } finally {
      setManualSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#141417] border border-white/10 gap-1">
          <button
            type="button"
            onClick={() => setSubTab('pending')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              subTab === 'pending'
                ? 'bg-[#FF6A13] text-white'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>بانتظار المراجعة</span>
            {pendingList.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                  subTab === 'pending'
                    ? 'bg-black/20 text-white'
                    : 'bg-[#FF6A13]/20 text-[#FF8A3D]'
                }`}
              >
                {pendingList.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('published')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              subTab === 'published'
                ? 'bg-[#FF6A13] text-white'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>المنشورة ({activePublishedCount})</span>
          </button>

          {rejectedList.length > 0 && (
            <button
              type="button"
              onClick={() => setSubTab('rejected')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                subTab === 'rejected'
                  ? 'bg-[#FF6A13] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <span>المرفوضة ({rejectedList.length})</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setManualOpen((prev) => !prev)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
        >
          {manualOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{manualOpen ? 'إغلاق النموذج' : 'إضافة تقييم يدويًا'}</span>
        </button>
      </div>

      {/* Manual Review Add Form (e.g., real WhatsApp/Facebook feedback) */}
      {manualOpen && (
        <form
          onSubmit={handleAddManual}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                إضافة تقييم عميل يدويًا ونشره فورًا
              </h3>
              <p className="text-xs text-white/55">
                مناسب لإضافة آراء حقيقية وصلتك عبر واتساب أو فيسبوك.
              </p>
            </div>
            <div className="inline-flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setManualRating(n)}
                  aria-label={`${n} نجوم`}
                  className="p-1"
                >
                  <Star
                    className={`w-5 h-5 ${
                      n <= manualRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-white/25'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                اسم العميل <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="text"
                required
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="مثال: م/ كريم عبد الله"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                المنتج (اختياري)
              </label>
              <select
                value={manualProduct}
                onChange={(e) => setManualProduct(e.target.value)}
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              >
                <option value="" className="bg-[#0B0B0D]">
                  عام
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.name} className="bg-[#0B0B0D]">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              نص التقييم / التعليق <span className="text-[#FF6A13]">*</span>
            </label>
            <textarea
              rows={2}
              required
              minLength={4}
              value={manualComment}
              onChange={(e) => setManualComment(e.target.value)}
              placeholder="اكتب رأي العميل كما أرسله لك..."
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              className="min-h-[40px] px-4 rounded-lg bg-white/[0.06] text-white/80 text-xs font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={manualSaving}
              className="min-h-[40px] inline-flex items-center gap-2 px-5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-extrabold"
            >
              {manualSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>نشر التقييم الآن</span>
            </button>
          </div>
        </form>
      )}

      {/* Pending Submissions */}
      {subTab === 'pending' && (
        loading && pendingList.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
            <p className="text-sm font-semibold">جاري تحميل التقييمات...</p>
          </div>
        ) : pendingList.length === 0 ? (
          <div className="py-14 px-6 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-3">
            <MessageSquareQuote className="w-10 h-10 text-[#FF6A13]/75 mx-auto" />
            <p className="text-base font-extrabold text-white">
              لا توجد تقييمات بانتظار المراجعة حاليًا
            </p>
            <p className="text-xs sm:text-sm text-white/55 max-w-md mx-auto">
              عندما يضيف أي عميل تقييمًا أو تعليقًا من الصفحة الرئيسية، سيظهر هنا فورًا للموافقة عليه أو رفضه.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingList.map((sub) => {
              const hasRealPhone =
                sub.customerPhone && sub.customerPhone !== '01000000000';
              const productLabel =
                sub.governorate && sub.governorate !== 'عام'
                  ? sub.governorate
                  : '';
              const isBusy = busyId === sub.id;

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl bg-[#141417] border border-amber-500/30 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm sm:text-base font-extrabold text-white">
                          {sub.customerName}
                        </span>
                        <StarsDisplay rating={sub.quantityCount || 5} />
                        {productLabel && (
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[11px] font-bold text-[#FF8A3D]">
                            {productLabel}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/50">
                        {formatCreatedAt(sub.createdAt) && (
                          <span>{formatCreatedAt(sub.createdAt)}</span>
                        )}
                        {hasRealPhone && (
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1 text-white/65"
                          >
                            <Phone className="w-3 h-3" />
                            {sub.customerPhone}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproveSubmission(sub)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>موافقة ونشر</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRejectSubmission(sub)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-amber-500/20 border border-white/10 text-white/80 text-xs font-bold transition-colors"
                      >
                        <span>رفض</span>
                      </button>

                      {confirmDeleteId === sub.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteSubmission(sub)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                          >
                            تأكيد
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId('')}
                            className="min-h-[32px] px-2 rounded-lg bg-white/[0.06] text-white/75 text-[11px] font-bold"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(sub.id)}
                          aria-label="حذف التقييم"
                          className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 hover:text-rose-200 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-white/85 leading-relaxed bg-[#0B0B0D] rounded-xl p-3.5 border border-white/[0.06] whitespace-pre-line">
                    {sub.notes}
                  </p>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Published Reviews */}
      {subTab === 'published' && (
        published.length === 0 ? (
          <div className="py-14 px-6 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-3">
            <Star className="w-10 h-10 text-amber-400/70 mx-auto" />
            <p className="text-base font-extrabold text-white">
              لا توجد تقييمات منشورة بعد
            </p>
            <p className="text-xs sm:text-sm text-white/55 max-w-md mx-auto">
              وافق على تقييمات العملاء من تبويب «بانتظار المراجعة» أو أضف تقييمًا يدويًا من الزر بالأعلى.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {published.map((review) => {
              const isBusy = busyId === review.id;
              return (
                <div
                  key={review.id}
                  className={`rounded-2xl bg-[#141417] border p-4 sm:p-5 space-y-3 ${
                    review.active ? 'border-white/12' : 'border-white/5 opacity-70'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm sm:text-base font-extrabold text-white">
                          {review.customerName}
                        </span>
                        <StarsDisplay rating={review.rating} />
                        {review.productName && (
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[11px] font-bold text-[#FF8A3D]">
                            {review.productName}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            review.active
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-white/[0.06] border-white/10 text-white/55'
                          }`}
                        >
                          {review.active ? 'ظاهر الآن' : 'مخفي'}
                        </span>
                      </div>
                      {review.dateLabel && (
                        <p className="text-[11px] text-white/45">
                          {review.dateLabel}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePublished(review)}
                        className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-white/25 text-xs font-bold text-white/80"
                      >
                        {review.active ? (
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

                      {confirmDeleteId === review.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeletePublished(review)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                          >
                            تأكيد
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId('')}
                            className="min-h-[32px] px-2 rounded-lg bg-white/[0.06] text-white/75 text-[11px] font-bold"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(review.id)}
                          aria-label="حذف التقييم"
                          className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 hover:text-rose-200 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-white/85 leading-relaxed bg-[#0B0B0D] rounded-xl p-3.5 border border-white/[0.06] whitespace-pre-line">
                    {review.comment}
                  </p>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Rejected Submissions */}
      {subTab === 'rejected' && (
        <div className="space-y-3">
          {rejectedList.map((sub) => {
            const isBusy = busyId === sub.id;
            return (
              <div
                key={sub.id}
                className="rounded-2xl bg-[#141417] border border-white/[0.06] p-4 space-y-2.5 opacity-80"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white/85">
                      {sub.customerName}
                    </span>
                    <StarsDisplay rating={sub.quantityCount || 5} />
                    <span className="px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-[10px] font-bold text-rose-300">
                      مرفوض
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApproveSubmission(sub)}
                      className="min-h-[32px] px-3 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 text-white text-[11px] font-bold"
                    >
                      استعادة ونشر
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteSubmission(sub)}
                      aria-label="حذف نهائي"
                      className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-white/65 whitespace-pre-line">
                  {sub.notes}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
