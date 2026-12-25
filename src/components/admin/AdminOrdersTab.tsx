import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  MapPin,
  ReceiptText,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../../data/catalog';
import {
  deleteOrderAdmin,
  updateOrderAdmin,
  verifyReceiptWithAi,
  getPrivateOrderImageDataUrl,
  getPrivateOrderImageUrls,
  migrateLegacyOrderImagesToR2Admin,
  migrateLegacyStoreImagesToR2Admin,
} from '../../lib/storeService';
import {
  LIMITS,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatEgp,
  toLatinDigits,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethodRecord,
  type PaymentStatus,
  type ReceiptVerificationResult,
} from '../../types/store';
import { WhatsAppIcon } from '../WhatsAppIcon';

interface AdminOrdersTabProps {
  orders: OrderRecord[];
  paymentMethods: PaymentMethodRecord[];
  productCosts: Record<string, number>;
  loading: boolean;
  error: string;
  aiCheckEnabled?: boolean;
  statusFilter?: 'all' | OrderStatus;
  onStatusFilterChange?: (next: 'all' | OrderStatus) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const ORDER_STATUS_KEYS: OrderStatus[] = [
  'new',
  'reviewing',
  'in_production',
  'shipped',
  'completed',
  'cancelled',
];

const PAYMENT_STATUS_KEYS: PaymentStatus[] = [
  'unpaid',
  'pending_review',
  'paid',
];

function formatOrderDate(value: OrderRecord['createdAt']): string {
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

function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0')) return `2${digits}`;
  return digits;
}

interface OrderDraft {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  unitPrice: string;
  shippingFee: string;
  estimatedTotal: string;
  orderCost: string;
  adminNote: string;
}

export function AdminOrdersTab({
  orders,
  paymentMethods,
  productCosts,
  loading,
  error,
  aiCheckEnabled = true,
  statusFilter: externalFilter,
  onStatusFilterChange,
  onNotify,
}: AdminOrdersTabProps) {
  const [internalFilter, setInternalFilter] = useState<'all' | OrderStatus>('all');
  const statusFilter = externalFilter ?? internalFilter;
  const setStatusFilter = (next: 'all' | OrderStatus) => {
    if (onStatusFilterChange) {
      onStatusFilterChange(next);
    } else {
      setInternalFilter(next);
    }
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [drafts, setDrafts] = useState<Record<string, OrderDraft>>({});
  const [savingId, setSavingId] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string>('');
  const [verifyingId, setVerifyingId] = useState<string>('');
  const [verifyResults, setVerifyResults] = useState<
    Record<string, ReceiptVerificationResult>
  >({});
  const [verifyErrors, setVerifyErrors] = useState<Record<string, string>>({});
  const [migratingAttachments, setMigratingAttachments] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState('');

  const handleMigrateAttachments = async () => {
    const confirmed = window.confirm('تنبيه: هذه العملية ستنقل الصور والمرفقات من قاعدة بيانات Firestore الحالية المتصلة بالموقع، وقد تحدّث بيانات المتجر والطلبات الفعلية. لن تُمسح النسخة القديمة إلا بعد التحقق من رفع الملف وتحديث مرجعه. يجب نشر قواعد Firestore المحدثة من الفرع أولًا حتى ينجح نقل مرفقات الطلبات. هل تريد المتابعة؟');
    if (!confirmed) return;
    setMigratingAttachments(true);
    setMigrationProgress('بدء فحص مرفقات الطلبات...');
    try {
      const storeResult = await migrateLegacyStoreImagesToR2Admin((done, total, itemName) => {
        setMigrationProgress(`صور المتجر: ${done} من ${total} — ${itemName}`);
      });
      const orderResult = await migrateLegacyOrderImagesToR2Admin((done, total, orderCode) => {
        setMigrationProgress(`مرفقات الطلبات: ${done} من ${total} — ${orderCode}`);
      });
      const migrated = storeResult.migrated + orderResult.migrated;
      const failed = storeResult.failed + orderResult.failed;
      onNotify(`اكتمل النقل: ${migrated} عنصر، تعذّر ${failed}.`, failed > 0);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذّر نقل مرفقات الطلبات.', true);
    } finally {
      setMigratingAttachments(false);
      setMigrationProgress('');
    }
  };

  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, { design?: string; receipt?: string }>>({});

  useEffect(() => {
    let cancelled = false;
    const pending = orders.filter((order) => order.designImageKey || order.paymentReceiptKey);
    if (!pending.length) {
      setAttachmentUrls({});
      return;
    }
    const keys = pending.flatMap((order) => [order.designImageKey, order.paymentReceiptKey].filter((key): key is string => Boolean(key)));
    void getPrivateOrderImageUrls(keys).then((urls) => {
      if (cancelled) return;
      setAttachmentUrls(Object.fromEntries(pending.map((order) => [
        order.id,
        {
          design: order.designImageKey ? urls[order.designImageKey] || '' : '',
          receipt: order.paymentReceiptKey ? urls[order.paymentReceiptKey] || '' : '',
        },
      ])));
    }).catch(() => {
      if (!cancelled) setAttachmentUrls({});
    });
    return () => { cancelled = true; };
  }, [orders]);

  const [previewImage, setPreviewImage] = useState<{
    title: string;
    fileName: string;
    dataUrl: string;
  } | null>(null);

  const getSafeAttachment = (raw?: string): string => {
    if (!raw) return '';
    if (
      raw.startsWith('data:image/jpeg;base64,') ||
      raw.startsWith('data:image/png;base64,') ||
      raw.startsWith('data:image/webp;base64,')
    ) {
      return raw;
    }
    return '';
  };

  const filteredOrders = useMemo(() => {
    const q = toLatinDigits(searchTerm).replace(/^#/, '').trim().toLowerCase();
    const qCompact = q.replace(/\s+/g, '');
    return orders.filter((ord) => {
      if (statusFilter !== 'all' && ord.status !== statusFilter) return false;
      if (!q) return true;
      const phoneLatin = toLatinDigits(ord.customerPhone).replace(/\s+/g, '');
      return (
        ord.orderCode.toLowerCase().includes(qCompact) ||
        ord.customerName.toLowerCase().includes(q) ||
        phoneLatin.toLowerCase().includes(qCompact) ||
        ord.productName.toLowerCase().includes(q)
      );
    });
  }, [orders, searchTerm, statusFilter]);

  const getDraft = (order: OrderRecord): OrderDraft => {
    if (drafts[order.id]) return drafts[order.id];
    const hasExplicitCost =
      typeof order.orderCost === 'number' && order.orderCost > 0;
    const inferredCost =
      (productCosts[order.productId] ?? 0) * Math.max(1, order.quantityCount || 1);
    return {
      status: order.status,
      paymentStatus: order.paymentStatus,
      unitPrice: String(order.unitPrice ?? 0),
      shippingFee: String(order.shippingFee ?? 0),
      estimatedTotal: String(order.estimatedTotal ?? 0),
      orderCost: String(hasExplicitCost ? order.orderCost : Math.round(inferredCost)),
      adminNote: order.adminNote ?? '',
    };
  };

  const patchDraft = (order: OrderRecord, patch: Partial<OrderDraft>) => {
    const current = getDraft(order);
    setDrafts((prev) => ({
      ...prev,
      [order.id]: { ...current, ...patch },
    }));
  };

  const handleSave = async (order: OrderRecord) => {
    const draft = getDraft(order);
    setSavingId(order.id);
    try {
      const unitPrice = Math.max(0, Number(draft.unitPrice) || 0);
      const shippingFee = Math.max(0, Number(draft.shippingFee) || 0);
      const estimatedTotal = Math.max(0, Number(draft.estimatedTotal) || 0);
      const orderCost = Math.max(0, Number(draft.orderCost) || 0);
      await updateOrderAdmin(
        order.id,
        {
          status: draft.status,
          paymentStatus: draft.paymentStatus,
          unitPrice,
          estimatedTotal,
          shippingFee,
          orderCost,
          adminNote: draft.adminNote.slice(0, LIMITS.ADMIN_NOTE_MAX),
        },
        order
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      onNotify(`تم حفظ تحديثات الطلب ${order.orderCode}`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تحديث الطلب.',
        true
      );
    } finally {
      setSavingId('');
    }
  };

  const handleDelete = async (order: OrderRecord) => {
    setDeletingId(order.id);
    try {
      await deleteOrderAdmin(order.id, order.orderCode);
      setConfirmDeleteId('');
      onNotify(`تم حذف الطلب ${order.orderCode}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حذف الطلب.', true);
    } finally {
      setDeletingId('');
    }
  };

  const handleVerifyReceipt = async (order: OrderRecord, imageDataUrl: string) => {
    setVerifyingId(order.id);
    setVerifyErrors((prev) => {
      const next = { ...prev };
      delete next[order.id];
      return next;
    });

    try {
      const matchedMethod = paymentMethods.find(
        (m) => m.id === order.paymentMethodId
      );
      const draft = getDraft(order);
      const expectedAmount =
        Number(draft.estimatedTotal) || Number(order.estimatedTotal) || 0;

      const receiptDataUrl = order.paymentReceiptKey
        ? await getPrivateOrderImageDataUrl(order.paymentReceiptKey)
        : imageDataUrl;
      const result = await verifyReceiptWithAi({
        imageDataUrl: receiptDataUrl,
        orderCode: order.orderCode,
        paymentMethodName: order.paymentMethodName,
        expectedAccount: matchedMethod?.accountDetails ?? '',
        expectedAmount,
        paymentReference: order.paymentReference ?? '',
      });
      setVerifyResults((prev) => ({ ...prev, [order.id]: result }));
      onNotify(`تم إتمام فحص إيصال الطلب ${order.orderCode}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'تعذّر فحص الإيصال بالذكاء الاصطناعي.';
      setVerifyErrors((prev) => ({ ...prev, [order.id]: msg }));
      onNotify(msg, true);
    } finally {
      setVerifyingId('');
    }
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(''), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <button
            type="button"
            onClick={() => void handleMigrateAttachments()}
            disabled={migratingAttachments}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/15 disabled:opacity-50"
          >
            {migratingAttachments ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
            {migratingAttachments ? 'جاري نقل المرفقات...' : 'نقل صور المتجر ومرفقات الطلبات إلى R2'}
          </button>
          {migrationProgress && <span className="text-[11px] text-white/50">{migrationProgress}</span>}
        </div>
        <div className="relative w-full lg:w-72 shrink-0 lg:order-2">
          <Search
            className="w-4 h-4 text-white/40 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث بالاسم أو الرقم أو كود الطلب..."
            className="w-full min-h-[44px] rounded-xl bg-[#141417] border border-white/10 focus:border-[#FF6A13] pr-10 pl-3.5 py-2.5 text-sm text-white placeholder:text-white/40 outline-none transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap lg:order-1">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === 'all'
                ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                : 'bg-[#141417] border-white/10 text-white/75 hover:border-white/25'
            }`}
          >
            الكل ({orders.length})
          </button>
          {ORDER_STATUS_KEYS.map((key) => {
            const count = orders.filter((o) => o.status === key).length;
            const active = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                    : 'bg-[#141417] border-white/10 text-white/75 hover:border-white/25'
                }`}
              >
                {ORDER_STATUS_META[key].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-white/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
          <p className="text-sm font-semibold">جاري تحميل الطلبات...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 px-4 text-center rounded-2xl bg-[#141417] border border-white/[0.08]">
          <p className="text-base font-extrabold text-white">
            لا توجد طلبات مطابقة حاليًا
          </p>
          <p className="mt-1.5 text-sm text-white/55">
            أي طلب يرسله عميل من صفحة أي منتج هيظهر هنا فورًا وبشكل مباشر.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const draft = getDraft(order);
            const statusMeta = ORDER_STATUS_META[order.status];
            const payMeta = PAYMENT_STATUS_META[order.paymentStatus];
            const isDirty = Boolean(drafts[order.id]);
            const waDigits = toWhatsAppDigits(order.customerPhone);
            const replyUrl = waDigits
              ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                  `السلام عليكم أ. ${order.customerName}، بخصوص طلبك رقم ${order.orderCode} (${order.productName}) من الجوكر برنت.`
                )}`
              : buildWhatsAppUrl(
                  `متابعة الطلب ${order.orderCode} - ${order.customerName}`
                );

            return (
              <div
                key={order.id}
                className="rounded-2xl bg-[#141417] border border-white/[0.09] p-4 sm:p-6 space-y-4"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="text-base font-extrabold text-[#FF6A13] tabular-nums"
                      >
                        {order.orderCode}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${payMeta.className}`}
                      >
                        {payMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-white/50">
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleCopy(order.id, order.customerPhone)}
                      className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B0B0D] border border-white/10 hover:border-white/25 text-xs font-bold text-white/85 transition-colors whitespace-nowrap"
                    >
                      {copiedId === order.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                          <span dir="ltr" className="tabular-nums">
                            {order.customerPhone}
                          </span>
                        </>
                      )}
                    </button>

                    <a
                      href={replyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/45 text-xs font-bold text-[#4ADE80] transition-colors whitespace-nowrap"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>واتساب</span>
                    </a>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="space-y-1">
                    <p className="text-xs text-white/50">بيانات العميل</p>
                    <p className="font-extrabold text-white">
                      {order.customerName}
                    </p>
                    {(order.governorate || order.address) && (
                      <p className="flex items-start gap-1.5 text-xs text-white/65 leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 text-[#FF6A13] shrink-0 mt-0.5" />
                        <span>
                          {[order.governorate, order.address]
                            .filter(Boolean)
                            .join(' — ')}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs text-white/50">المنتج والمواصفات</p>
                    <p className="font-extrabold text-white">
                      {order.productName}
                    </p>
                    <p className="text-xs text-white/70">
                      {order.variantLabel ? `${order.variantLabel} · ` : ''}
                      الكمية: {order.quantityCount} ({order.quantityTier})
                    </p>
                    {order.notes && (
                      <p className="text-xs text-amber-200/85 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 mt-1.5">
                        ملاحظة العميل: {order.notes}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs text-white/50">الدفع والإجمالي</p>
                    <p className="font-bold text-white">
                      {order.paymentMethodName}
                    </p>
                    <p className="text-sm font-extrabold text-[#FF6A13] tabular-nums">
                      {order.estimatedTotal > 0
                        ? formatEgp(order.estimatedTotal)
                        : 'لم يُحدد السعر بعد'}
                    </p>
                    {(order.shippingFee ?? 0) > 0 && (
                      <p className="text-[11px] text-sky-300/90 font-semibold tabular-nums">
                        شامل شحن: {formatEgp(order.shippingFee!)}
                      </p>
                    )}
                    {order.paymentReference && (
                      <p className="text-xs text-white/75">
                        مرجع التحويل:{' '}
                        <span className="font-bold text-white">
                          {order.paymentReference}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Uploaded Attachments (Print Design + Payment Receipt) */}
                {(() => {
                  const safeDesign = getSafeAttachment(order.designImageData) || attachmentUrls[order.id]?.design || '';
                  const safeReceipt = getSafeAttachment(order.paymentReceiptData) || attachmentUrls[order.id]?.receipt || '';
                  if (!safeDesign && !safeReceipt) return null;
                  return (
                    <div className="pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {safeDesign && (
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B0B0D] border border-white/10">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                title: `صورة التصميم / اللوجو — ${order.orderCode}`,
                                fileName:
                                  order.designImageName ||
                                  `${order.orderCode}-design.webp`,
                                dataUrl: safeDesign,
                              })
                            }
                            className="w-16 h-16 rounded-lg overflow-hidden border border-white/15 hover:border-[#FF6A13] bg-black/50 shrink-0 transition-colors"
                          >
                            <img
                              src={safeDesign}
                              alt="صورة التصميم المطلوب طباعته"
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                              <ImageIcon className="w-3.5 h-3.5 text-[#FF6A13] shrink-0" />
                              <span>صورة التصميم / اللوجو</span>
                            </p>
                            {order.designImageName && (
                              <p className="text-[11px] text-white/50 truncate">
                                {order.designImageName}
                              </p>
                            )}
                            <div className="flex items-center gap-3 pt-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewImage({
                                    title: `صورة التصميم / اللوجو — ${order.orderCode}`,
                                    fileName:
                                      order.designImageName ||
                                      `${order.orderCode}-design.webp`,
                                    dataUrl: safeDesign,
                                  })
                                }
                                className="text-[11px] font-bold text-[#FF8A3D] hover:text-white transition-colors"
                              >
                                تكبير المعاينة
                              </button>
                              <a
                                href={safeDesign}
                                download={
                                  order.designImageName ||
                                  `${order.orderCode}-design.webp`
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-white/70 hover:text-white transition-colors"
                              >
                                <Download className="w-3 h-3" />
                                <span>تحميل</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      )}

                      {safeReceipt && (
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B0B0D] border border-emerald-500/25">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                title: `إيصال التحويل — ${order.orderCode}`,
                                fileName:
                                  order.paymentReceiptName ||
                                  `${order.orderCode}-receipt.jpg`,
                                dataUrl: safeReceipt,
                              })
                            }
                            className="w-16 h-16 rounded-lg overflow-hidden border border-white/15 hover:border-emerald-400 bg-black/50 shrink-0 transition-colors"
                          >
                            <img
                              src={safeReceipt}
                              alt="صورة إيصال التحويل"
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                              <ReceiptText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>صورة إيصال التحويل</span>
                            </p>
                            {order.paymentReceiptName && (
                              <p className="text-[11px] text-white/50 truncate">
                                {order.paymentReceiptName}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-3 pt-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewImage({
                                    title: `إيصال التحويل — ${order.orderCode}`,
                                    fileName:
                                      order.paymentReceiptName ||
                                      `${order.orderCode}-receipt.jpg`,
                                    dataUrl: safeReceipt,
                                  })
                                }
                                className="text-[11px] font-bold text-emerald-300 hover:text-white transition-colors"
                              >
                                فحص الصورة
                              </button>
                              <a
                                href={safeReceipt}
                                download={
                                  order.paymentReceiptName ||
                                  `${order.orderCode}-receipt.jpg`
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-white/70 hover:text-white transition-colors"
                              >
                                <Download className="w-3 h-3" />
                                <span>تحميل</span>
                              </a>
                              {aiCheckEnabled && (
                                <button
                                  type="button"
                                  disabled={verifyingId === order.id}
                                  onClick={() =>
                                    handleVerifyReceipt(order, safeReceipt)
                                  }
                                  className="min-h-[28px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white text-[11px] font-bold transition-colors"
                                >
                                  {verifyingId === order.id ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      <span>جاري الفحص...</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShieldCheck className="w-3 h-3" />
                                      <span>تحقق ذكي من الإيصال</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {verifyErrors[order.id] && (
                        <div className="sm:col-span-2 p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-xs font-semibold text-rose-200">
                          {verifyErrors[order.id]}
                        </div>
                      )}

                      {verifyResults[order.id] &&
                        (() => {
                          const vr = verifyResults[order.id];
                          const isAuthentic = vr.verdict === 'likely_authentic';
                          const isSuspicious = vr.verdict === 'suspicious';
                          const theme = isAuthentic
                            ? {
                                box: 'bg-emerald-500/10 border-emerald-500/35',
                                title: 'text-emerald-300',
                                label: 'الإيصال يبدو متسقًا وسليمًا',
                                Icon: ShieldCheck,
                              }
                            : isSuspicious
                              ? {
                                  box: 'bg-rose-500/12 border-rose-500/40',
                                  title: 'text-rose-300',
                                  label: 'تنبيه: مؤشرات مشبوهة — راجع بدقة',
                                  Icon: ShieldAlert,
                                }
                              : {
                                  box: 'bg-amber-500/12 border-amber-500/35',
                                  title: 'text-amber-300',
                                  label: 'يحتاج مراجعة يدوية',
                                  Icon: AlertTriangle,
                                };
                          const VerdictIcon = theme.Icon;

                          return (
                            <div
                              className={`sm:col-span-2 rounded-xl border p-4 space-y-3 ${theme.box}`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div
                                  className={`flex items-center gap-2 font-extrabold text-sm ${theme.title}`}
                                >
                                  <VerdictIcon className="w-4 h-4 shrink-0" />
                                  <span>{theme.label}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-extrabold text-white tabular-nums">
                                    نسبة الثقة: {Math.round(vr.confidence)}%
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchDraft(order, {
                                        adminNote:
                                          `فحص ذكي (${theme.label} - ${Math.round(vr.confidence)}%): ${vr.summary}`.slice(
                                            0,
                                            LIMITS.ADMIN_NOTE_MAX
                                          ),
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white transition-colors"
                                  >
                                    نسخ للملاحظة
                                  </button>
                                </div>
                              </div>

                              <p className="text-xs text-white/85 leading-relaxed">
                                {vr.summary}
                              </p>

                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                                {vr.extracted.provider && (
                                  <div className="p-2 rounded-lg bg-black/25">
                                    <span className="text-white/50 block">
                                      المزوّد
                                    </span>
                                    <span className="font-bold text-white">
                                      {vr.extracted.provider}
                                    </span>
                                  </div>
                                )}
                                {vr.extracted.amount && (
                                  <div className="p-2 rounded-lg bg-black/25">
                                    <span className="text-white/50 block">
                                      المبلغ المقروء
                                    </span>
                                    <span className="font-bold text-white tabular-nums">
                                      {vr.extracted.amount}
                                    </span>
                                  </div>
                                )}
                                {vr.extracted.recipient && (
                                  <div className="p-2 rounded-lg bg-black/25">
                                    <span className="text-white/50 block">
                                      المستلم
                                    </span>
                                    <span
                                      dir="ltr"
                                      className="font-bold text-white block text-right truncate"
                                    >
                                      {vr.extracted.recipient}
                                    </span>
                                  </div>
                                )}
                                {vr.extracted.sender && (
                                  <div className="p-2 rounded-lg bg-black/25">
                                    <span className="text-white/50 block">
                                      المرسل
                                    </span>
                                    <span className="font-bold text-white truncate block">
                                      {vr.extracted.sender}
                                    </span>
                                  </div>
                                )}
                                {vr.extracted.reference && (
                                  <div className="p-2 rounded-lg bg-black/25">
                                    <span className="text-white/50 block">
                                      رقم العملية
                                    </span>
                                    <span
                                      dir="ltr"
                                      className="font-bold text-white block text-right tabular-nums truncate"
                                    >
                                      {vr.extracted.reference}
                                    </span>
                                  </div>
                                )}
                                {vr.extracted.dateTime && (
                                  <div className="p-2 rounded-lg bg-black/25">
                                    <span className="text-white/50 block">
                                      التاريخ والوقت
                                    </span>
                                    <span className="font-bold text-white truncate block">
                                      {vr.extracted.dateTime}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {vr.checks.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  {vr.checks.map((chk, i) => (
                                    <div
                                      key={`${chk.label}-${i}`}
                                      className="flex items-start gap-2 text-[11px] text-white/80"
                                    >
                                      {chk.status === 'pass' ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                      ) : chk.status === 'fail' ? (
                                        <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                                      ) : (
                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                                      )}
                                      <span>
                                        <strong className="text-white">
                                          {chk.label}:
                                        </strong>{' '}
                                        {chk.detail}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              <p className="text-[11px] text-white/50 pt-1 border-t border-white/10">
                                تذكير: الفحص الذكي يساعد في كشف التعديلات
                                الظاهرية، لكنه لا يغني عن التأكد من وصول المبلغ
                                فعليًا داخل المحفظة أو التطبيق البنكي قبل
                                التنفيذ.
                              </p>
                            </div>
                          );
                        })()}
                    </div>
                  );
                })()}

                {/* Editable Management Controls */}
                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-bold text-white/60 mb-1">
                        حالة الطلب
                      </label>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          patchDraft(order, {
                            status: e.target.value as OrderStatus,
                          })
                        }
                        className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs font-bold text-white outline-none"
                      >
                        {ORDER_STATUS_KEYS.map((key) => (
                          <option key={key} value={key} className="bg-[#0B0B0D]">
                            {ORDER_STATUS_META[key].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-white/60 mb-1">
                        حالة الدفع
                      </label>
                      <select
                        value={draft.paymentStatus}
                        onChange={(e) =>
                          patchDraft(order, {
                            paymentStatus: e.target.value as PaymentStatus,
                          })
                        }
                        className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs font-bold text-white outline-none"
                      >
                        {PAYMENT_STATUS_KEYS.map((key) => (
                          <option key={key} value={key} className="bg-[#0B0B0D]">
                            {PAYMENT_STATUS_META[key].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-white/60 mb-1">
                        سعر القطعة (ج.م)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={LIMITS.PRICE_MAX}
                        value={draft.unitPrice}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = Math.max(0, Number(val) || 0);
                          const shipNum = Math.max(0, Number(draft.shippingFee) || 0);
                          patchDraft(order, {
                            unitPrice: val,
                            estimatedTotal: String(
                              num > 0
                                ? Math.round(num * order.quantityCount + shipNum)
                                : 0
                            ),
                          });
                        }}
                        className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs font-bold text-white outline-none tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-sky-300/85 mb-1">
                        الشحن (ج.م)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        value={draft.shippingFee}
                        onChange={(e) => {
                          const val = e.target.value;
                          const shipNum = Math.max(0, Number(val) || 0);
                          const unitNum = Math.max(0, Number(draft.unitPrice) || 0);
                          patchDraft(order, {
                            shippingFee: val,
                            ...(unitNum > 0
                              ? {
                                  estimatedTotal: String(
                                    Math.round(unitNum * order.quantityCount + shipNum)
                                  ),
                                }
                              : {}),
                          });
                        }}
                        className="w-full rounded-lg bg-[#0B0B0D] border border-sky-500/25 focus:border-sky-400 px-3 py-2 text-xs font-bold text-sky-200 outline-none tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-white/60 mb-1">
                        الإجمالي (شامل الشحن)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={LIMITS.PRICE_MAX}
                        value={draft.estimatedTotal}
                        onChange={(e) =>
                          patchDraft(order, { estimatedTotal: e.target.value })
                        }
                        className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs font-bold text-white outline-none tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-amber-300/90 mb-1">
                        التكلفة الفعلية (سري)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={LIMITS.PRICE_MAX}
                        value={draft.orderCost}
                        onChange={(e) =>
                          patchDraft(order, { orderCost: e.target.value })
                        }
                        className="w-full rounded-lg bg-[#0B0B0D] border border-amber-500/30 focus:border-amber-400 px-3 py-2 text-xs font-bold text-amber-200 outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-8">
                      <input
                        type="text"
                        maxLength={LIMITS.ADMIN_NOTE_MAX}
                        value={draft.adminNote}
                        onChange={(e) =>
                          patchDraft(order, { adminNote: e.target.value })
                        }
                        placeholder="ملاحظة داخلية للإدارة..."
                        className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs text-white placeholder:text-white/30 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      {(() => {
                        const t = Math.max(0, Number(draft.estimatedTotal) || 0);
                        const s = Math.max(0, Number(draft.shippingFee) || 0);
                        const c = Math.max(0, Number(draft.orderCost) || 0);
                        const net = t > 0 ? t - s - c : 0;
                        const isNeg = t > 0 && net < 0;
                        return (
                          <div
                            className={`px-3 py-2 rounded-lg border text-xs font-extrabold flex items-center justify-between gap-2 tabular-nums ${
                              t <= 0
                                ? 'bg-[#0B0B0D] border-white/10 text-white/45'
                                : isNeg
                                  ? 'bg-rose-500/12 border-rose-500/35 text-rose-300'
                                  : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                            }`}
                          >
                            <span>صافي المكسب</span>
                            <span>
                              {t > 0
                                ? `${new Intl.NumberFormat('ar-EG').format(Math.round(net))} ج.م`
                                : 'غير مسعّر'}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    disabled={savingId === order.id}
                    onClick={() => handleSave(order)}
                    className={`min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      isDirty
                        ? 'bg-[#FF6A13] hover:bg-[#E55A0A] text-white'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/85'
                    }`}
                  >
                    {savingId === order.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>حفظ التحديث</span>
                  </button>

                  {confirmDeleteId === order.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-rose-300 font-semibold">
                        تأكيد الحذف؟
                      </span>
                      <button
                        type="button"
                        disabled={deletingId === order.id}
                        onClick={() => handleDelete(order)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
                      >
                        {deletingId === order.id ? 'جاري...' : 'نعم، احذف'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId('')}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-white/[0.06] text-white/75 text-xs font-bold"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(order.id)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-300/80 hover:text-rose-200 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Image Lightbox Modal */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewImage.title}
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl bg-[#141417] border border-white/15 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">
                  {previewImage.title}
                </p>
                <p className="text-[11px] text-white/50 truncate">
                  {previewImage.fileName}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewImage.dataUrl}
                  download={previewImage.fileName}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-bold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل الصورة</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  aria-label="إغلاق المعاينة"
                  className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-[#0B0B0D]">
              <img
                src={previewImage.dataUrl}
                alt={previewImage.title}
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
