import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_STATUS_META, type OrderRecord } from '../../types/store';

interface AdminProfitsTabProps {
  orders: OrderRecord[];
  productCosts: Record<string, number>;
  onGoToOrders: () => void;
}

type RangeKey = 'today' | '7d' | '30d' | 'all';

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string }> = [
  { key: 'today', label: 'اليوم' },
  { key: '7d', label: 'آخر 7 أيام' },
  { key: '30d', label: 'آخر 30 يوم' },
  { key: 'all', label: 'الكل' },
];

function money(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return `${new Intl.NumberFormat('ar-EG').format(safe)} ج.م`;
}

function getOrderMs(value: OrderRecord['createdAt']): number {
  if (!value) return 0;
  try {
    if (typeof value.toDate === 'function') return value.toDate().getTime();
    if (typeof value.seconds === 'number') return value.seconds * 1000;
  } catch {
    return 0;
  }
  return 0;
}

function formatShortDate(value: OrderRecord['createdAt']): string {
  const ms = getOrderMs(value);
  if (!ms) return '—';
  try {
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(
      new Date(ms)
    );
  } catch {
    return '—';
  }
}

export function AdminProfitsTab({
  orders,
  productCosts,
  onGoToOrders,
}: AdminProfitsTabProps) {
  const [range, setRange] = useState<RangeKey>('30d');

  const analytics = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const cutoff =
      range === 'today'
        ? startOfToday.getTime()
        : range === '7d'
          ? now - 7 * 24 * 60 * 60 * 1000
          : range === '30d'
            ? now - 30 * 24 * 60 * 60 * 1000
            : 0;

    const inRange = orders.filter((o) => {
      if (cutoff === 0) return true;
      const ms = getOrderMs(o.createdAt);
      return ms === 0 || ms >= cutoff;
    });

    const cancelledCount = inRange.filter((o) => o.status === 'cancelled').length;
    const activeOrders = inRange.filter((o) => o.status !== 'cancelled');

    let grossSales = 0;
    let totalShipping = 0;
    let totalCost = 0;
    let netProfit = 0;
    let paidCollected = 0;
    let pendingAmount = 0;
    let missingCostCount = 0;

    const productMap = new Map<
      string,
      {
        productId: string;
        productName: string;
        ordersCount: number;
        qtyTotal: number;
        revenue: number;
        cost: number;
        profit: number;
      }
    >();

    const rows = activeOrders.map((o) => {
      const total = Math.max(0, Number(o.estimatedTotal) || 0);
      const shipping = Math.max(0, Number(o.shippingFee) || 0);
      const hasExplicitCost =
        typeof o.orderCost === 'number' && o.orderCost > 0;
      const fallbackUnitCost = productCosts[o.productId] ?? 0;
      const cost = hasExplicitCost
        ? o.orderCost!
        : fallbackUnitCost > 0
          ? fallbackUnitCost * Math.max(1, Number(o.quantityCount) || 1)
          : 0;
      const costIsEstimated = !hasExplicitCost && fallbackUnitCost > 0;
      const missingCost = total > 0 && cost <= 0;

      const productRevenue = total > 0 ? Math.max(0, total - shipping) : 0;
      const orderProfit = total > 0 ? productRevenue - cost : 0;

      grossSales += total;
      totalShipping += shipping;
      totalCost += cost;
      netProfit += orderProfit;
      if (missingCost) missingCostCount += 1;

      if (o.paymentStatus === 'paid') {
        paidCollected += total;
      } else {
        pendingAmount += total;
      }

      const key = o.productId || o.productName;
      const prev = productMap.get(key) ?? {
        productId: o.productId,
        productName: o.productName,
        ordersCount: 0,
        qtyTotal: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      prev.ordersCount += 1;
      prev.qtyTotal += Math.max(1, Number(o.quantityCount) || 1);
      prev.revenue += productRevenue;
      prev.cost += cost;
      prev.profit += orderProfit;
      productMap.set(key, prev);

      return {
        order: o,
        total,
        shipping,
        productRevenue,
        cost,
        costIsEstimated,
        missingCost,
        orderProfit,
      };
    });

    const netSales = Math.max(0, grossSales - totalShipping);
    const marginPercent = netSales > 0 ? (netProfit / netSales) * 100 : 0;
    const byProduct = Array.from(productMap.values()).sort(
      (a, b) => b.profit - a.profit || b.revenue - a.revenue
    );

    return {
      activeCount: activeOrders.length,
      cancelledCount,
      grossSales,
      netSales,
      totalShipping,
      totalCost,
      netProfit,
      marginPercent,
      paidCollected,
      pendingAmount,
      missingCostCount,
      byProduct,
      rows,
    };
  }, [orders, productCosts, range]);

  return (
    <div className="space-y-6">
      {/* Range Filter + Summary Note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FF6A13] border-[#FF6A13] text-white'
                    : 'bg-[#141417] border-white/10 text-white/75 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-white/55">
          المعادلة: <span className="font-bold text-white/80">صافي المكسب = إجمالي الطلبات − الشحن − التكلفة</span>
          {analytics.cancelledCount > 0 && (
            <span className="text-white/40">
              {' '}
              (مستبعد {analytics.cancelledCount} طلب ملغي)
            </span>
          )}
        </p>
      </div>

      {/* Warning if some priced orders have no cost recorded */}
      {analytics.missingCostCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              يوجد{' '}
              <strong className="tabular-nums">
                {analytics.missingCostCount}
              </strong>{' '}
              طلب مُسعّر بدون تكلفة مسجّلة — أضف سعر التكلفة في المنتجات أو داخل
              الطلب لدقة حساب صافي المكسب.
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToOrders}
            className="min-h-[34px] px-3.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-xs font-bold whitespace-nowrap"
          >
            مراجعة الطلبات
          </button>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-white/55 text-xs font-semibold">
            <span>إجمالي المبيعات (شامل الشحن)</span>
            <Wallet className="w-4 h-4 text-white/35" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-white tabular-nums">
            {money(analytics.grossSales)}
          </p>
          <p className="mt-1 text-[11px] text-white/45 tabular-nums">
            {analytics.activeCount} طلب نشط
          </p>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-white/55 text-xs font-semibold">
            <span>إجمالي الشحن</span>
            <Truck className="w-4 h-4 text-sky-400/75" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-sky-300 tabular-nums">
            {money(analytics.totalShipping)}
          </p>
          <p className="mt-1 text-[11px] text-white/45">
            مستبعد من صافي مكسب المنتجات
          </p>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-white/55 text-xs font-semibold">
            <span>إجمالي التكلفة</span>
            <Package className="w-4 h-4 text-amber-400/75" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-amber-300 tabular-nums">
            {money(analytics.totalCost)}
          </p>
          <p className="mt-1 text-[11px] text-white/45">
            التكلفة المسجّلة سرًا في الإدارة فقط
          </p>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#FF8A3D] text-xs font-semibold">
            <span>صافي المكسب</span>
            <TrendingUp className="w-4 h-4 text-[#FF6A13]" />
          </div>
          <p
            className={`mt-2 text-xl sm:text-2xl font-extrabold tabular-nums ${
              analytics.netProfit < 0 ? 'text-rose-400' : 'text-[#FF6A13]'
            }`}
          >
            {money(analytics.netProfit)}
          </p>
          <p className="mt-1 text-[11px] text-white/55 tabular-nums">
            هامش الربح: {Math.round(analytics.marginPercent)}%
          </p>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-emerald-500/25 p-4 sm:p-5">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-semibold">
            <span>المحصّل فعليًا</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-emerald-300 tabular-nums">
            {money(analytics.paidCollected)}
          </p>
          <p className="mt-1 text-[11px] text-white/45">الطلبات المدفوعة</p>
        </div>

        <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-white/60 text-xs font-semibold">
            <span>مبالغ معلّقة</span>
            <Clock className="w-4 h-4 text-white/40" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-white/85 tabular-nums">
            {money(analytics.pendingAmount)}
          </p>
          <p className="mt-1 text-[11px] text-white/45">
            غير مدفوع أو بانتظار التأكيد
          </p>
        </div>
      </div>

      {/* Breakdown by Product */}
      <div className="rounded-2xl bg-[#141417] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h3 className="text-base font-extrabold text-white">
            الأرباح حسب المنتج
          </h3>
        </div>

        {analytics.byProduct.length === 0 ? (
          <p className="p-8 text-center text-sm text-white/50">
            لا توجد طلبات في هذه الفترة الزمنية.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm min-w-[540px]">
              <thead className="bg-[#0F0F12] text-white/55 border-b border-white/[0.06]">
                <tr>
                  <th className="py-3 px-4 font-bold">المنتج</th>
                  <th className="py-3 px-3 font-bold">الطلبات</th>
                  <th className="py-3 px-3 font-bold">الكمية</th>
                  <th className="py-3 px-3 font-bold">صافي البيع</th>
                  <th className="py-3 px-3 font-bold">التكلفة</th>
                  <th className="py-3 px-4 font-bold">صافي المكسب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {analytics.byProduct.map((item) => (
                  <tr key={item.productId || item.productName}>
                    <td className="py-3 px-4 font-bold text-white">
                      {item.productName}
                    </td>
                    <td className="py-3 px-3 text-white/75 tabular-nums">
                      {item.ordersCount}
                    </td>
                    <td className="py-3 px-3 text-white/75 tabular-nums">
                      {item.qtyTotal}
                    </td>
                    <td className="py-3 px-3 text-white/85 tabular-nums">
                      {money(item.revenue)}
                    </td>
                    <td className="py-3 px-3 text-amber-300/90 tabular-nums">
                      {money(item.cost)}
                    </td>
                    <td
                      className={`py-3 px-4 font-extrabold tabular-nums ${
                        item.profit < 0 ? 'text-rose-400' : 'text-emerald-300'
                      }`}
                    >
                      {money(item.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Per-Order Profit Table */}
      <div className="rounded-2xl bg-[#141417] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-white">
            تفاصيل مكسب كل طلب
          </h3>
          <span className="text-xs text-white/45 tabular-nums">
            {analytics.rows.length} طلب
          </span>
        </div>

        {analytics.rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-white/50">
            لا توجد بيانات لعرضها حاليًا.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm min-w-[680px]">
              <thead className="bg-[#0F0F12] text-white/55 border-b border-white/[0.06]">
                <tr>
                  <th className="py-3 px-4 font-bold">الطلب</th>
                  <th className="py-3 px-3 font-bold">المنتج</th>
                  <th className="py-3 px-3 font-bold">الدفع</th>
                  <th className="py-3 px-3 font-bold">الإجمالي</th>
                  <th className="py-3 px-3 font-bold">الشحن</th>
                  <th className="py-3 px-3 font-bold">التكلفة</th>
                  <th className="py-3 px-4 font-bold">المكسب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {analytics.rows.map((row) => (
                  <tr key={row.order.id}>
                    <td className="py-3 px-4">
                      <span
                        dir="ltr"
                        className="font-extrabold text-[#FF6A13] tabular-nums block text-right"
                      >
                        {row.order.orderCode}
                      </span>
                      <span className="text-[11px] text-white/45">
                        {formatShortDate(row.order.createdAt)} ·{' '}
                        {ORDER_STATUS_META[row.order.status].label}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-white block truncate max-w-[180px]">
                        {row.order.productName}
                      </span>
                      <span className="text-[11px] text-white/50 tabular-nums">
                        {row.order.customerName} · ×{row.order.quantityCount}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${PAYMENT_STATUS_META[row.order.paymentStatus].className}`}
                      >
                        {PAYMENT_STATUS_META[row.order.paymentStatus].label}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-white font-bold tabular-nums">
                      {row.total > 0 ? money(row.total) : 'غير مسعّر'}
                    </td>
                    <td className="py-3 px-3 text-sky-300/90 tabular-nums">
                      {money(row.shipping)}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {row.missingCost ? (
                        <span className="text-amber-300/80 text-[11px] font-bold">
                          غير مسجّلة
                        </span>
                      ) : (
                        <span className="text-amber-300">
                          {money(row.cost)}
                          {row.costIsEstimated && (
                            <span className="text-[10px] text-white/45 mr-1">
                              (تلقائي)
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-4 font-extrabold tabular-nums ${
                        row.total <= 0
                          ? 'text-white/40'
                          : row.orderProfit < 0
                            ? 'text-rose-400'
                            : 'text-emerald-300'
                      }`}
                    >
                      {row.total > 0 ? money(row.orderProfit) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
