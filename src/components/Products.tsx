import { useEffect, useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { IMAGES, buildWhatsAppUrl } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { buildAllCategories, formatEgp } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { Reveal } from './Reveal';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductsProps {
  onSelectProduct: (productId: string) => void;
}

export function Products({ onSelectProduct }: ProductsProps) {
  const { products, categories: savedCategories, siteConfig } = useStore();
  const [activeCategory, setActiveCategory] = useState<string>('__all__');

  const productCategoryNames = buildAllCategories(
    savedCategories,
    products.map((p) => p.category)
  ).filter((cat) =>
    products.some((p) => (p.category || '').trim() === cat)
  );

  const showCategoryTabs = productCategoryNames.length >= 2;

  useEffect(() => {
    if (
      activeCategory !== '__all__' &&
      !productCategoryNames.includes(activeCategory)
    ) {
      setActiveCategory('__all__');
    }
  }, [activeCategory, productCategoryNames]);

  const visibleProducts =
    !showCategoryTabs || activeCategory === '__all__'
      ? products
      : products.filter((p) => (p.category || '').trim() === activeCategory);

  return (
    <section
      id="products"
      className="py-16 sm:py-20 lg:py-24 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl mb-8 sm:mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              <span className="text-[#FF6A13]">منتجاتنا</span>
            </h2>
            <p className="mt-3 text-base sm:text-lg text-white/70 leading-relaxed">
              اضغط على أي منتج لفتح صفحته كاملة وتقديم طلبك مباشرة من الموقع أو
              عبر واتساب.
            </p>
          </div>
        </Reveal>

        {showCategoryTabs && (
          <div
            role="tablist"
            aria-label="تصنيفات المنتجات"
            className="mb-8 flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === '__all__'}
              onClick={() => setActiveCategory('__all__')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeCategory === '__all__'
                  ? 'bg-[#FF6A13] text-white shadow-[0_8px_20px_-8px_rgba(255,106,19,0.7)]'
                  : 'bg-[#141417] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
              }`}
            >
              <span>الكل</span>
              <span
                className={`text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md ${
                  activeCategory === '__all__'
                    ? 'bg-black/20 text-white'
                    : 'bg-white/[0.06] text-white/60'
                }`}
              >
                {products.length}
              </span>
            </button>

            {productCategoryNames.map((cat) => {
              const count = products.filter(
                (p) => (p.category || '').trim() === cat
              ).length;
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                    isSelected
                      ? 'bg-[#FF6A13] text-white shadow-[0_8px_20px_-8px_rgba(255,106,19,0.7)]'
                      : 'bg-[#141417] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-black/20 text-white'
                        : 'bg-white/[0.06] text-white/60'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visibleProducts.map((product, index) => {
            const Icon = product.icon;
            const quickWhatsAppUrl = buildWhatsAppUrl(
              `أريد الاستفسار عن: ${product.name}`
            );
            const hasPrice =
              siteConfig.showPrices !== false &&
              (product.price > 0 || Boolean(product.priceLabel?.trim()));
            const displayPrice =
              product.priceLabel?.trim() ||
              (product.price > 0 ? formatEgp(product.price) : '');

            return (
              <Reveal key={product.id} delayMs={Math.min((index % 4) * 45, 135)}>
                <div className="card-interactive group flex flex-col h-full rounded-2xl overflow-hidden bg-[#141417] border border-white/[0.08]">
                  {/* Clickable top visual + details area -> Product Page */}
                  <a
                    href={`/product/${product.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectProduct(product.id);
                    }}
                    className="flex flex-col flex-1 text-right"
                  >
                    <ProductVisual
                      product={product}
                      loading="lazy"
                      className="w-full aspect-[4/3] border-b border-white/[0.06]"
                    />

                    <div className="p-4 sm:p-5 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2.5">
                        <h3 className="text-lg font-extrabold text-white leading-snug group-hover:text-[#FF6A13] transition-colors">
                          {product.name}
                        </h3>
                        <Icon
                          className="w-4 h-4 text-[#FF6A13] shrink-0 mt-1.5"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </div>

                      {product.details && (
                        <p className="mt-1.5 text-xs sm:text-[13px] text-white/60 leading-relaxed">
                          {product.details}
                        </p>
                      )}

                      {siteConfig.showPrices !== false && (
                        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                          {hasPrice ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FF6A13]/15 border border-[#FF6A13]/40 text-sm font-extrabold text-[#FF8A3D] tabular-nums">
                              {displayPrice}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-white/45">
                              السعر عند التواصل
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </a>

                  {/* Bottom Action Row (non-nested links) */}
                  <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <a
                      href={`/product/${product.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectProduct(product.id);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85 hover:text-[#FF6A13] transition-colors whitespace-nowrap"
                    >
                      <span>عرض المنتج والطلب</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>

                    <a
                      href={quickWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`استفسر عن ${product.name} عبر واتساب`}
                      title={`استفسر عن ${product.name} عبر واتساب`}
                      className="w-9 h-9 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-[#25D366] text-[#25D366] hover:bg-[#25D366]/10 flex items-center justify-center transition-colors shrink-0"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-12 sm:mt-14">
          <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#141417]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7">
                <SafeImage
                  src={IMAGES.printMerch}
                  alt="شنط كرافت وقماش وتيشيرتات ومجات وميداليات وكروت شخصية مطبوعة"
                  loading="lazy"
                  className="w-full h-full min-h-[220px] lg:min-h-[260px] object-cover"
                />
              </div>
              <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
                <h3 className="text-2xl font-extrabold text-white leading-snug">
                  تجهيز الطلبات الفردية والكميات
                </h3>
                <p className="mt-3 text-sm sm:text-base text-white/70 leading-relaxed">
                  بننفّذ طلبات الأفراد والشركات والمدارس والمناسبات مع طباعة
                  الشعار أو البيانات الخاصة بيك وألوان ثابتة.
                </p>
                <div className="mt-6">
                  <a
                    href={buildWhatsAppUrl(
                      'السلام عليكم، أريد الاستفسار عن أسعار الكميات لمطبوعات الجوكر برنت.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg border border-white/25 hover:border-[#FF6A13] text-white hover:text-[#FF6A13] text-sm font-bold transition-colors whitespace-nowrap"
                  >
                    استفسر عن أسعار الكميات
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
