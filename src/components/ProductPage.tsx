import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpLeft,
  CheckCircle2,
  ChevronLeft,
  MapPin,
  Truck,
} from 'lucide-react';
import {
  PRODUCTS,
  QUANTITY_TIERS,
  VERIFIED_ADDRESS,
  buildWhatsAppUrl,
  type ProductItem,
} from '../data/catalog';
import { ProductVisual } from './ProductVisual';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductPageProps {
  product: ProductItem;
  onNavigateProduct: (id: string) => void;
  onBackHome: (sectionId?: string) => void;
}

export function ProductPage({
  product,
  onNavigateProduct,
  onBackHome,
}: ProductPageProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedQty, setSelectedQty] = useState<string>(QUANTITY_TIERS[0]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setSelectedIndex(0);
    setSelectedQty(QUANTITY_TIERS[0]);
    setNotes('');
  }, [product]);

  const selectedVariant = product.options[selectedIndex] ?? product.options[0];
  const selectedLabel = selectedVariant?.label ?? '';
  const trimmedNotes = notes.trim();

  const distinctVariantImages = new Set(
    product.options.map((opt) => opt.image ?? product.image)
  );
  const hasDistinctThumbnails =
    Boolean(product.useBillboardMockup) || distinctVariantImages.size > 1;
  const qtyTierIndex = QUANTITY_TIERS.indexOf(
    selectedQty as (typeof QUANTITY_TIERS)[number]
  );

  const messageLines = [
    `السلام عليكم، أريد الاستفسار عن: ${product.name}`,
    selectedLabel ? `النوع المطلوب: ${selectedLabel}` : null,
    `الكمية: ${selectedQty}`,
    trimmedNotes ? `تفاصيل وملاحظات: ${trimmedNotes}` : null,
  ].filter(Boolean);

  const orderWhatsAppUrl = buildWhatsAppUrl(messageLines.join('\n'));
  const Icon = product.icon;

  const related = PRODUCTS.filter((item) => item.id !== product.id).slice(0, 4);

  return (
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-24 bg-[#0B0B0D] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <nav
            aria-label="مسار الصفحة"
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/60"
          >
            <button
              type="button"
              onClick={() => onBackHome()}
              className="hover:text-[#FF6A13] transition-colors"
            >
              الرئيسية
            </button>
            <ChevronLeft className="w-4 h-4 text-white/35" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onBackHome('products')}
              className="hover:text-[#FF6A13] transition-colors"
            >
              منتجاتنا
            </button>
            <ChevronLeft className="w-4 h-4 text-white/35" aria-hidden="true" />
            <span className="text-white font-bold">{product.name}</span>
          </nav>

          <button
            type="button"
            onClick={() => onBackHome('products')}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#141417] border border-white/10 hover:border-[#FF6A13] text-sm font-bold text-white/90 hover:text-white transition-colors"
          >
            <ArrowRight className="w-4 h-4 text-[#FF6A13]" aria-hidden="true" />
            <span>العودة للمنتجات</span>
          </button>
        </div>

        {/* Main Product Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Interactive Product Visual + Live Variant Thumbnails */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="relative">
              {qtyTierIndex >= 2 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-[#FF6A13]/30 bg-[#141417] -translate-x-3 translate-y-3 transition-all duration-300"
                />
              )}
              {qtyTierIndex >= 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-white/15 bg-[#19191E] -translate-x-1.5 translate-y-1.5 transition-all duration-300"
                />
              )}
              <div className="relative z-10 rounded-2xl overflow-hidden border border-white/10 bg-[#141417] shadow-[0_24px_60px_-24px_rgba(255,106,19,0.22)]">
                <ProductVisual
                  product={product}
                  selectedVariant={selectedVariant}
                  selectedQty={selectedQty}
                  loading="eager"
                  large
                  className="w-full aspect-[4/3]"
                />
              </div>
            </div>

            {/* Interactive Variant Thumbnail Strip (only when options have genuinely distinct images/themes) */}
            {product.options.length > 1 && hasDistinctThumbnails && (
              <div className="mt-5">
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {product.options.map((opt, idx) => {
                    const isActive = idx === selectedIndex;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        aria-pressed={isActive}
                        className={`group rounded-xl overflow-hidden border transition-all duration-200 text-right bg-[#141417] ${
                          isActive
                            ? 'border-[#FF6A13] ring-1 ring-[#FF6A13]/70 -translate-y-0.5'
                            : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <ProductVisual
                          product={product}
                          selectedVariant={opt}
                          loading="lazy"
                          hideBrandStamp
                          className="w-full aspect-[4/3]"
                        />
                        <p
                          className={`px-2 py-1.5 text-[11px] font-bold truncate ${
                            isActive ? 'text-[#FF6A13]' : 'text-white/75'
                          }`}
                        >
                          {opt.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-[#141417] border border-white/[0.08] flex items-start gap-3">
                <Truck
                  className="w-5 h-5 text-[#FF6A13] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    توصيل لجميع المحافظات
                  </h3>
                  <p className="mt-1 text-xs text-white/60 leading-relaxed">
                    شحن آمن لأي مكان داخل مصر مع أسعار خاصة للكميات.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#141417] border border-white/[0.08] flex items-start gap-3">
                <MapPin
                  className="w-5 h-5 text-[#FF6A13] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    فرع حلوان، القاهرة
                  </h3>
                  <p className="mt-1 text-xs text-white/60 leading-relaxed">
                    {VERIFIED_ADDRESS}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Product Details & Order Builder */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#141417] border border-white/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[#FF6A13]" strokeWidth={2} />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                {product.name}
              </h1>
            </div>

            {product.details && (
              <p className="mt-3 text-sm font-semibold text-[#FF6A13]">
                {product.details}
              </p>
            )}

            <p className="mt-4 text-base sm:text-lg text-white/75 leading-[1.85]">
              {product.summary}
            </p>

            {/* Specs */}
            <div className="mt-6 pt-6 border-t border-white/10 space-y-2.5">
              {product.specs.map((spec) => (
                <div
                  key={spec}
                  className="flex items-start gap-2.5 text-sm sm:text-[15px] text-white/85"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#FF6A13] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>{spec}</span>
                </div>
              ))}
            </div>

            {/* Interactive Order Customizer */}
            <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-[#141417] border border-white/10 space-y-5">
              {product.options.length > 0 && (
                <div>
                  <p className="text-sm font-extrabold text-white mb-2.5">
                    اختر النوع أو الخامة:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.options.map((opt, idx) => {
                      const active = idx === selectedIndex;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setSelectedIndex(idx)}
                          aria-pressed={active}
                          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                            active
                              ? 'bg-[#FF6A13] text-white'
                              : 'bg-[#0B0B0D] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <p className="text-sm font-extrabold text-white mb-2.5">
                  الكمية التقريبية:
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUANTITY_TIERS.map((qty) => {
                    const active = selectedQty === qty;
                    return (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setSelectedQty(qty)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                          active
                            ? 'bg-[#FF6A13] text-white'
                            : 'bg-[#0B0B0D] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                        }`}
                      >
                        {qty}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="product-order-notes"
                  className="block text-sm font-extrabold text-white mb-2"
                >
                  بيانات أو ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  id="product-order-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: المقاس، الاسم المطلوب كتابته، أو أي تفاصيل عن الشعار"
                  className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition-colors resize-none"
                />
              </div>

              <div className="p-3 rounded-lg bg-[#0B0B0D] border border-white/[0.08] text-xs text-white/75 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-bold text-white/95">اختيارك الحالي:</span>
                <span className="text-[#FF6A13] font-bold">
                  {selectedLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedQty}</span>
              </div>

              <a
                href={orderWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-base transition-colors"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>
                  اطلب {selectedLabel || product.name} عبر واتساب
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-16 sm:mt-20">
        <SectionDivider />
      </div>

      {/* Related Products */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14">
        <Reveal>
          <div className="flex items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              منتجات <span className="text-[#FF6A13]">أخرى</span>
            </h2>
            <button
              type="button"
              onClick={() => onBackHome('products')}
              className="text-sm font-bold text-white/75 hover:text-[#FF6A13] transition-colors whitespace-nowrap"
            >
              عرض الكل
            </button>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {related.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateProduct(item.id)}
              className="card-interactive group flex flex-col text-right rounded-2xl overflow-hidden bg-[#141417] border border-white/[0.08]"
            >
              <ProductVisual
                product={item}
                loading="lazy"
                className="w-full aspect-[4/3]"
              />
              <div className="p-4 flex items-center justify-between gap-3 flex-1 w-full">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-white truncate">
                    {item.name}
                  </h3>
                  {item.details && (
                    <p className="mt-1 text-xs text-white/55 truncate">
                      {item.details}
                    </p>
                  )}
                </div>
                <ArrowUpLeft
                  className="w-4 h-4 text-white/40 group-hover:text-[#FF6A13] shrink-0 transition-colors"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
