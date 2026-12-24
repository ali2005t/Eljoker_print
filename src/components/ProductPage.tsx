import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpLeft,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Loader2,
  MapPin,
  ShoppingBag,
  Smartphone,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { QUANTITY_TIERS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { type CompressedImageResult } from '../lib/imageUpload';
import { submitOrder } from '../lib/storeService';
import {
  LAST_COUPON_STORAGE_KEY,
  LIMITS,
  buildDynamicWhatsAppUrl,
  calculateCouponDiscount,
  findValidPromoByCoupon,
  formatEgp,
  getActiveCouponPromos,
  isPromoExpired,
  normalizeCouponCode,
  type PaymentMethodType,
  type PromoBannerRecord,
  type StorefrontProduct,
} from '../types/store';
import { OrderImageUpload } from './OrderImageUpload';
import { ProductVisual } from './ProductVisual';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductPageProps {
  product: StorefrontProduct;
  onNavigateProduct: (id: string) => void;
  onBackHome: (sectionId?: string) => void;
  onTrackOrder?: (orderCode: string) => void;
}

const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'القليوبية',
  'الإسكندرية',
  'الشرقية',
  'الدقهلية',
  'البحيرة',
  'الغربية',
  'المنوفية',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'مطروح',
  'جنوب سيناء',
  'شمال سيناء',
  'الوادي الجديد',
];

function getPaymentIcon(type: PaymentMethodType) {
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

function defaultCountForTier(tier: string): number {
  if (tier === QUANTITY_TIERS[1]) return 10;
  if (tier === QUANTITY_TIERS[2]) return 50;
  return 1;
}

interface SubmittedOrderInfo {
  orderCode: string;
  productName: string;
  variantLabel: string;
  quantityTier: string;
  quantityCount: number;
  subtotalBeforeDiscount: number;
  couponCode?: string;
  discountPercent?: number;
  discountAmount?: number;
  shippingFee: number;
  governorate: string;
  estimatedTotal: number;
  paymentMethodName: string;
  paymentAccount: string;
  paymentInstructions: string;
  paymentType: PaymentMethodType;
  customerName: string;
  customerPhone: string;
  hasDesignImage: boolean;
  hasPaymentReceipt: boolean;
}

export function ProductPage({
  product,
  onNavigateProduct,
  onBackHome,
  onTrackOrder,
}: ProductPageProps) {
  const { products, paymentMethods, shippingZones, siteConfig, promoBanners } =
    useStore();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedQty, setSelectedQty] = useState<string>(QUANTITY_TIERS[0]);
  const [quantityCount, setQuantityCount] = useState<number>(1);
  const [notes, setNotes] = useState('');

  // Direct order form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [address, setAddress] = useState('');
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>('');
  const [paymentReference, setPaymentReference] = useState('');
  const [designImage, setDesignImage] = useState<CompressedImageResult | null>(
    null
  );
  const [paymentReceipt, setPaymentReceipt] =
    useState<CompressedImageResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedOrder, setSubmittedOrder] =
    useState<SubmittedOrderInfo | null>(null);
  const [copiedText, setCopiedText] = useState<string>('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<PromoBannerRecord | null>(
    null
  );
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    setSelectedIndex(0);
    setSelectedQty(QUANTITY_TIERS[0]);
    setQuantityCount(1);
    setNotes('');
    setFormError('');
    setSubmittedOrder(null);
    setPaymentReference('');
    setDesignImage(null);
    setPaymentReceipt(null);
    setCouponError('');
  }, [product.id]);

  // Pre-fill and auto-apply last copied coupon from promo banner if still valid
  useEffect(() => {
    if (appliedCoupon || couponInput.trim()) return;
    try {
      const remembered = window.sessionStorage.getItem(LAST_COUPON_STORAGE_KEY);
      if (!remembered) return;
      const matched = findValidPromoByCoupon(promoBanners, remembered);
      if (matched) {
        setCouponInput(matched.couponCode);
        setAppliedCoupon(matched);
      }
    } catch {
      // Ignore storage errors
    }
  }, [promoBanners, appliedCoupon, couponInput]);

  useEffect(() => {
    if (selectedIndex >= product.options.length && product.options.length > 0) {
      setSelectedIndex(0);
    }
  }, [product.options.length, selectedIndex]);

  useEffect(() => {
    if (paymentMethods.length === 0) return;
    const stillExists = paymentMethods.some((m) => m.id === selectedPaymentId);
    if (!stillExists) {
      setSelectedPaymentId(paymentMethods[0].id);
    }
  }, [paymentMethods, selectedPaymentId]);

  useEffect(() => {
    if (shippingZones.length === 0) return;
    const exists = shippingZones.some((z) => z.id === selectedZoneId);
    if (!exists) {
      const cairo = shippingZones.find((z) => z.id === 'cairo');
      setSelectedZoneId(cairo ? cairo.id : shippingZones[0].id);
    }
  }, [shippingZones, selectedZoneId]);

  const selectedVariant = product.options[selectedIndex] ?? product.options[0];
  const selectedLabel = selectedVariant?.label ?? '';
  const trimmedNotes = notes.trim();
  const activePayment =
    paymentMethods.find((m) => m.id === selectedPaymentId) ?? paymentMethods[0];
  const activeZone =
    shippingZones.find((z) => z.id === selectedZoneId) ?? shippingZones[0];

  const distinctVariantImages = new Set(
    product.options.map((opt) => opt.image ?? product.image)
  );
  const hasDistinctThumbnails =
    Boolean(product.useBillboardMockup) || distinctVariantImages.size > 1;
  const qtyTierIndex = QUANTITY_TIERS.indexOf(
    selectedQty as (typeof QUANTITY_TIERS)[number]
  );

  const directOrderEnabled = siteConfig.featureDirectOrder !== false;
  const shippingEnabled = siteConfig.featureShipping !== false;
  const safeQty = Math.max(1, Math.min(LIMITS.QTY_MAX, Math.round(quantityCount) || 1));
  const unitPrice = product.price > 0 ? product.price : 0;
  const subtotal = unitPrice > 0 ? unitPrice * safeQty : 0;

  const activeCoupons = getActiveCouponPromos(promoBanners);
  const hasAnyActiveCoupon = promoBanners.some(
    (b) =>
      b.active &&
      !isPromoExpired(b.expiresAt) &&
      (Number(b.discountPercent) || 0) > 0 &&
      Boolean(normalizeCouponCode(b.couponCode))
  );
  const effectiveCoupon = appliedCoupon
    ? findValidPromoByCoupon(promoBanners, appliedCoupon.couponCode)
    : null;
  const discountPercent = effectiveCoupon?.discountPercent ?? 0;
  const { discountAmount, discountedSubtotal } = calculateCouponDiscount(
    subtotal,
    discountPercent
  );
  const shippingFee =
    shippingEnabled && activeZone ? Math.max(0, Number(activeZone.fee) || 0) : 0;
  const totalWithShipping =
    subtotal > 0 ? discountedSubtotal + shippingFee : 0;
  const showCouponBox =
    subtotal > 0 || hasAnyActiveCoupon || Boolean(effectiveCoupon);

  const selectedGovName = shippingEnabled ? (activeZone?.name ?? 'القاهرة') : '';
  const hasPrice =
    siteConfig.showPrices !== false &&
    (unitPrice > 0 || Boolean(product.priceLabel?.trim()));
  const displayPrice =
    product.priceLabel?.trim() || (unitPrice > 0 ? formatEgp(unitPrice) : '');
  const colorOptionIndices = product.options
    .map((o, idx) => (o.styleKind === 'color' || Boolean(o.colorHex) ? idx : -1))
    .filter((idx) => idx >= 0);
  const styleOptionIndices = product.options
    .map((o, idx) => (o.styleKind === 'color' || Boolean(o.colorHex) ? -1 : idx))
    .filter((idx) => idx >= 0);
  const hasBothColorsAndStyles =
    colorOptionIndices.length > 0 && styleOptionIndices.length > 0;

  const applyCouponCode = (rawCode: string) => {
    const clean = normalizeCouponCode(rawCode);
    setCouponInput(clean);
    if (!clean) {
      setAppliedCoupon(null);
      setCouponError('اكتب كود الخصم أولًا ثم اضغط تطبيق.');
      return;
    }
    const match = findValidPromoByCoupon(promoBanners, clean);
    if (!match) {
      setAppliedCoupon(null);
      setCouponError('كود الخصم غير صحيح أو منتهي الصلاحية.');
      return;
    }
    setCouponError('');
    setAppliedCoupon(match);
    try {
      window.sessionStorage.setItem(LAST_COUPON_STORAGE_KEY, match.couponCode);
    } catch {
      // Ignore storage errors
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
    try {
      window.sessionStorage.removeItem(LAST_COUPON_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const messageLines = [
    `السلام عليكم، أريد الاستفسار عن: ${product.name}`,
    selectedLabel ? `النوع المطلوب: ${selectedLabel}` : null,
    `الكمية: ${selectedQty} (${safeQty})`,
    effectiveCoupon
      ? `كود الخصم: ${effectiveCoupon.couponCode} (خصم ${effectiveCoupon.discountPercent}%${
          discountAmount > 0 ? ` — وفّرت ${formatEgp(discountAmount)}` : ''
        })`
      : null,
    shippingEnabled && activeZone
      ? `الشحن: ${activeZone.name} (${shippingFee > 0 ? formatEgp(shippingFee) : 'مجاني'})`
      : null,
    totalWithShipping > 0
      ? shippingEnabled
        ? `الإجمالي التقديري${effectiveCoupon ? ' بعد الخصم' : ''} شامل الشحن: ${formatEgp(totalWithShipping)}`
        : `الإجمالي التقديري${effectiveCoupon ? ' بعد الخصم' : ''}: ${formatEgp(totalWithShipping)}`
      : null,
    trimmedNotes ? `تفاصيل وملاحظات: ${trimmedNotes}` : null,
  ].filter(Boolean);

  const orderWhatsAppUrl = buildDynamicWhatsAppUrl(
    siteConfig.whatsappLocal,
    messageLines.join('\n')
  );
  const Icon = product.icon;

  const related = products.filter((item) => item.id !== product.id).slice(0, 4);

  const handleTierSelect = (qty: string) => {
    setSelectedQty(qty);
    setQuantityCount(defaultCountForTier(qty));
  };

  const handleCopy = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      window.setTimeout(() => setCopiedText(''), 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  const handleDirectOrderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    if (cleanName.length < 2) {
      setFormError('يرجى كتابة الاسم بالكامل.');
      return;
    }
    if (cleanPhone.length < 8) {
      setFormError('يرجى كتابة رقم هاتف أو واتساب صحيح.');
      return;
    }
    if (!activePayment) {
      setFormError('لا توجد طريقة دفع متاحة حاليًا، يرجى الطلب عبر واتساب.');
      return;
    }

    if (siteConfig.ordersPaused) {
      setFormError(siteConfig.ordersPausedMessage);
      return;
    }

    setSubmitting(true);
    try {
      const couponTag = effectiveCoupon
        ? `[كود الخصم: ${effectiveCoupon.couponCode} — خصم ${effectiveCoupon.discountPercent}%${
            discountAmount > 0
              ? ` (-${formatEgp(discountAmount)}) | قبل الخصم: ${formatEgp(subtotal)}`
              : ''
          }]`
        : '';
      const combinedNotes = couponTag
        ? trimmedNotes
          ? `${trimmedNotes.slice(0, Math.max(0, LIMITS.NOTES_MAX - couponTag.length - 3))}\n${couponTag}`
          : couponTag
        : trimmedNotes;

      const res = await submitOrder({
        customerName: cleanName,
        customerPhone: cleanPhone,
        governorate: selectedGovName,
        address: address.trim(),
        productId: product.id,
        productName: product.name,
        variantLabel: selectedLabel,
        quantityTier: selectedQty,
        quantityCount: safeQty,
        unitPrice,
        discountAmount,
        shippingZoneId: shippingEnabled ? (activeZone?.id ?? '') : '',
        shippingFee: shippingEnabled ? shippingFee : 0,
        paymentMethodId: activePayment.id,
        paymentMethodName: activePayment.name,
        paymentType: activePayment.type,
        paymentReference:
          activePayment.type === 'cod' ? '' : paymentReference.trim(),
        designImageData: designImage?.dataUrl ?? '',
        designImageName: designImage?.fileName ?? '',
        paymentReceiptData:
          activePayment.type === 'cod' ? '' : paymentReceipt?.dataUrl ?? '',
        paymentReceiptName:
          activePayment.type === 'cod' ? '' : paymentReceipt?.fileName ?? '',
        notes: combinedNotes,
      });

      setSubmittedOrder({
        orderCode: res.orderCode,
        productName: product.name,
        variantLabel: selectedLabel,
        quantityTier: selectedQty,
        quantityCount: safeQty,
        subtotalBeforeDiscount: subtotal,
        couponCode: effectiveCoupon?.couponCode,
        discountPercent: effectiveCoupon?.discountPercent,
        discountAmount: effectiveCoupon ? discountAmount : 0,
        shippingFee,
        governorate: selectedGovName,
        estimatedTotal: totalWithShipping,
        paymentMethodName: activePayment.name,
        paymentAccount: activePayment.accountDetails,
        paymentInstructions: activePayment.instructions,
        paymentType: activePayment.type,
        customerName: cleanName,
        customerPhone: cleanPhone,
        hasDesignImage: Boolean(designImage),
        hasPaymentReceipt:
          activePayment.type !== 'cod' && Boolean(paymentReceipt),
      });
      setPaymentReference('');
      setDesignImage(null);
      setPaymentReceipt(null);
    } catch (err) {
      setFormError(
        err instanceof Error && err.message
          ? err.message
          : 'تعذّر إرسال الطلب حاليًا. يرجى المحاولة مرة أخرى أو الطلب عبر واتساب.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
                    {siteConfig.address}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Product Details & Direct Order Checkout */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#141417] border border-white/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[#FF6A13]" strokeWidth={2} />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                {product.name}
              </h1>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              {product.details && (
                <p className="text-sm font-semibold text-[#FF6A13]">
                  {product.details}
                </p>
              )}
              {hasPrice && (
                <span className="inline-flex items-center px-3 py-1 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/45 text-lg font-extrabold text-[#FF8A3D] tabular-nums">
                  {displayPrice}
                </span>
              )}
            </div>

            <p className="mt-4 text-base sm:text-lg text-white/75 leading-[1.85]">
              {product.summary}
            </p>

            {/* Specs */}
            {product.specs.length > 0 && (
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
            )}

            {/* Order Confirmation View, WhatsApp-Only Card, or Direct Order Form */}
            {!directOrderEnabled ? (
              <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-[#141417] border border-white/10 space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-white/[0.08]">
                  <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
                  <h2 className="text-lg font-extrabold text-white">
                    اطلب عبر واتساب مباشرة
                  </h2>
                </div>

                {product.options.length > 0 && (
                  <div className="space-y-3">
                    {hasBothColorsAndStyles ? (
                      <>
                        <div>
                          <p className="text-sm font-extrabold text-white mb-2">
                            اختر اللون:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {colorOptionIndices.map((idx) => {
                              const opt = product.options[idx];
                              const active = idx === selectedIndex;
                              return (
                                <button
                                  key={`${opt.label}-${idx}`}
                                  type="button"
                                  onClick={() => setSelectedIndex(idx)}
                                  aria-pressed={active}
                                  className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-bold transition-all ${
                                    active
                                      ? 'bg-[#FF6A13] text-white ring-1 ring-[#FF8A3D]'
                                      : 'bg-[#0B0B0D] text-white/85 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                                  }`}
                                >
                                  {opt.colorHex && (
                                    <span
                                      aria-hidden="true"
                                      className="w-4 h-4 rounded-full border border-white/50 shrink-0"
                                      style={{ backgroundColor: opt.colorHex }}
                                    />
                                  )}
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-white mb-2">
                            اختر الستايل / الخامة:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {styleOptionIndices.map((idx) => {
                              const opt = product.options[idx];
                              const active = idx === selectedIndex;
                              return (
                                <button
                                  key={`${opt.label}-${idx}`}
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
                      </>
                    ) : (
                      <div>
                        <p className="text-sm font-extrabold text-white mb-2.5">
                          {colorOptionIndices.length > 0
                            ? 'اختر اللون:'
                            : 'اختر النوع أو الستايل / الخامة:'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {product.options.map((opt, idx) => {
                            const active = idx === selectedIndex;
                            return (
                              <button
                                key={`${opt.label}-${idx}`}
                                type="button"
                                onClick={() => setSelectedIndex(idx)}
                                aria-pressed={active}
                                className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                                  active
                                    ? 'bg-[#FF6A13] text-white'
                                    : 'bg-[#0B0B0D] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                                }`}
                              >
                                {opt.colorHex && (
                                  <span
                                    aria-hidden="true"
                                    className="w-4 h-4 rounded-full border border-white/50 shrink-0"
                                    style={{ backgroundColor: opt.colorHex }}
                                  />
                                )}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <p className="text-sm font-extrabold text-white mb-2.5">
                    الكمية المطلوبة:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUANTITY_TIERS.map((qty) => {
                      const active = selectedQty === qty;
                      return (
                        <button
                          key={qty}
                          type="button"
                          onClick={() => handleTierSelect(qty)}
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

                {showCouponBox && (
                  <div className="p-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-white/90">
                      <Tag className="w-3.5 h-3.5 text-[#FF6A13]" aria-hidden="true" />
                      <span>كود الخصم / الكوبون</span>
                    </div>
                    {effectiveCoupon ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/35 text-xs">
                        <span className="font-bold text-emerald-300">
                          تم تطبيق كود{' '}
                          <span dir="ltr" className="font-extrabold tracking-wider">
                            {effectiveCoupon.couponCode}
                          </span>{' '}
                          (خصم {effectiveCoupon.discountPercent}%)
                          {discountAmount > 0 && ` — وفّرت ${formatEgp(discountAmount)}`}
                        </span>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white/85 font-bold transition-colors"
                        >
                          <X className="w-3 h-3" />
                          <span>إزالة</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            dir="ltr"
                            maxLength={40}
                            value={couponInput}
                            onChange={(e) => {
                              setCouponInput(e.target.value.toUpperCase());
                              if (couponError) setCouponError('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                applyCouponCode(couponInput);
                              }
                            }}
                            placeholder="أدخل كود الخصم"
                            className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-sm font-bold text-white placeholder:text-white/35 outline-none uppercase tracking-wider"
                          />
                          <button
                            type="button"
                            onClick={() => applyCouponCode(couponInput)}
                            className="min-h-[38px] px-4 py-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-extrabold transition-colors shrink-0"
                          >
                            تطبيق
                          </button>
                        </div>
                        {couponError && (
                          <p className="text-[11px] font-bold text-rose-300">
                            {couponError}
                          </p>
                        )}
                        {activeCoupons.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-white/50 font-semibold">
                              كوبونات متاحة:
                            </span>
                            {activeCoupons.map((c) => (
                              <button
                                key={c.couponCode}
                                type="button"
                                onClick={() => applyCouponCode(c.couponCode)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FF6A13]/12 hover:bg-[#FF6A13]/25 border border-dashed border-[#FF6A13]/45 text-[11px] font-extrabold text-[#FF8A3D] transition-colors"
                              >
                                <span dir="ltr">{c.couponCode}</span>
                                <span className="text-white/80">(-{c.discountPercent}%)</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                    {subtotal > 0 && effectiveCoupon && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold pt-1 border-t border-white/[0.06]">
                        <span className="text-white/45 line-through tabular-nums">
                          {formatEgp(subtotal)}
                        </span>
                        <span className="text-emerald-400 tabular-nums">
                          الخصم: -{formatEgp(discountAmount)}
                        </span>
                        <span className="text-[#FF6A13] font-extrabold tabular-nums">
                          الإجمالي: {formatEgp(totalWithShipping)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="wa-order-notes"
                    className="block text-xs font-bold text-white/80 mb-1.5"
                  >
                    تفاصيل إضافية (اختياري)
                  </label>
                  <textarea
                    id="wa-order-notes"
                    rows={2}
                    maxLength={LIMITS.NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="المقاس أو الكتابة المطلوبة أو أي ملاحظات"
                    className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none resize-none"
                  />
                </div>

                <a
                  href={orderWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg bg-[#25D366] hover:bg-[#1FB857] text-[#051B0E] font-extrabold text-base transition-colors"
                >
                  <WhatsAppIcon className="w-5 h-5 shrink-0" />
                  <span>إرسال تفاصيل الطلب على واتساب</span>
                </a>
                <p className="text-xs text-white/50 text-center">
                  الطلب المباشر من النموذج متوقف حاليًا — تواصل معنا عبر واتساب وسنجهّز طلبك فورًا.
                </p>
              </div>
            ) : submittedOrder ? (
              <div className="mt-8 p-6 sm:p-7 rounded-2xl bg-[#141417] border border-emerald-500/40 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-white">
                      تم استلام طلبك بنجاح
                    </h2>
                    <p className="mt-1 text-sm text-white/70">
                      وصل طلبك مباشرة إلى لوحة التحكم، وهنتواصل معاك على رقم{' '}
                      <span dir="ltr" className="text-white font-bold tabular-nums">
                        {submittedOrder.customerPhone}
                      </span>{' '}
                      لتأكيد كل التفاصيل.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/55">رقم الطلب</p>
                    <p
                      dir="ltr"
                      className="text-lg font-extrabold text-[#FF6A13] tracking-wider tabular-nums"
                    >
                      {submittedOrder.orderCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(submittedOrder.orderCode)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white transition-colors"
                  >
                    {copiedText === submittedOrder.orderCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ رقم الطلب</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2 text-sm text-white/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-white/55">المنتج:</span>
                    <span className="font-bold text-white">
                      {submittedOrder.productName}
                      {submittedOrder.variantLabel
                        ? ` — ${submittedOrder.variantLabel}`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-white/55">الكمية:</span>
                    <span className="font-bold text-white tabular-nums">
                      {submittedOrder.quantityCount} ({submittedOrder.quantityTier})
                    </span>
                  </div>
                  {submittedOrder.couponCode && (
                    <div className="flex items-center justify-between gap-2 text-emerald-300">
                      <span>
                        كود الخصم ({submittedOrder.couponCode} — {submittedOrder.discountPercent}%):
                      </span>
                      <span className="font-extrabold tabular-nums">
                        {submittedOrder.discountAmount && submittedOrder.discountAmount > 0
                          ? `-${formatEgp(submittedOrder.discountAmount)}`
                          : 'مُطبَّق'}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-white/55">الشحن ({submittedOrder.governorate}):</span>
                    <span className="font-bold text-white tabular-nums">
                      {submittedOrder.shippingFee > 0
                        ? formatEgp(submittedOrder.shippingFee)
                        : 'مجاني'}
                    </span>
                  </div>
                  {submittedOrder.estimatedTotal > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-white/55">
                        الإجمالي التقديري{submittedOrder.couponCode ? ' بعد الخصم' : ''} شامل الشحن:
                      </span>
                      <span className="font-extrabold text-[#FF6A13] tabular-nums">
                        {formatEgp(submittedOrder.estimatedTotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-white/55">طريقة الدفع:</span>
                    <span className="font-bold text-white">
                      {submittedOrder.paymentMethodName}
                    </span>
                  </div>
                  {(submittedOrder.hasDesignImage ||
                    submittedOrder.hasPaymentReceipt) && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                      <span className="text-white/55">المرفقات:</span>
                      <span className="font-bold text-emerald-400">
                        {[
                          submittedOrder.hasDesignImage
                            ? 'صورة التصميم/اللوجو'
                            : null,
                          submittedOrder.hasPaymentReceipt
                            ? 'إيصال التحويل'
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' + ')}
                      </span>
                    </div>
                  )}
                </div>

                {(submittedOrder.paymentAccount ||
                  submittedOrder.paymentInstructions) && (
                  <div className="p-4 rounded-xl bg-[#FF6A13]/10 border border-[#FF6A13]/30 space-y-2">
                    <p className="text-xs font-extrabold text-[#FF8A3D]">
                      تعليمات الدفع ({submittedOrder.paymentMethodName})
                    </p>
                    {submittedOrder.paymentAccount && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          dir="ltr"
                          className="text-sm font-extrabold text-white tabular-nums"
                        >
                          {submittedOrder.paymentAccount}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(submittedOrder.paymentAccount)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#FF8A3D] hover:text-white transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>
                            {copiedText === submittedOrder.paymentAccount
                              ? 'تم النسخ'
                              : 'نسخ'}
                          </span>
                        </button>
                      </div>
                    )}
                    {submittedOrder.paymentInstructions && (
                      <p className="text-xs text-white/75 leading-relaxed">
                        {submittedOrder.paymentInstructions}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href={buildDynamicWhatsAppUrl(
                      siteConfig.whatsappLocal,
                      [
                        `السلام عليكم، قمت بإرسال طلب من الموقع برقم: ${submittedOrder.orderCode}`,
                        `الاسم: ${submittedOrder.customerName}`,
                        `المنتج: ${submittedOrder.productName}`,
                        submittedOrder.variantLabel
                          ? `النوع: ${submittedOrder.variantLabel}`
                          : null,
                        `الكمية: ${submittedOrder.quantityCount} (${submittedOrder.quantityTier})`,
                        submittedOrder.couponCode
                          ? `كود الخصم: ${submittedOrder.couponCode} (خصم ${submittedOrder.discountPercent}%${
                              submittedOrder.discountAmount && submittedOrder.discountAmount > 0
                                ? ` — وفّرت ${formatEgp(submittedOrder.discountAmount)}`
                                : ''
                            })`
                          : null,
                        `الشحن: ${submittedOrder.governorate} (${submittedOrder.shippingFee > 0 ? formatEgp(submittedOrder.shippingFee) : 'مجاني'})`,
                        submittedOrder.estimatedTotal > 0
                          ? `الإجمالي بعد الخصم والشحن: ${formatEgp(submittedOrder.estimatedTotal)}`
                          : null,
                        `طريقة الدفع: ${submittedOrder.paymentMethodName}`,
                      ]
                        .filter(Boolean)
                        .join('\n')
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[200px] min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/50 text-[#4ADE80] font-bold text-sm transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>تأكيد الطلب عبر واتساب</span>
                  </a>

                  {onTrackOrder && (
                    <button
                      type="button"
                      onClick={() => onTrackOrder(submittedOrder.orderCode)}
                      className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
                    >
                      تتبع حالة طلبك
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSubmittedOrder(null)}
                    className="min-h-[46px] px-5 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-sm font-bold transition-colors"
                  >
                    طلب جديد
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleDirectOrderSubmit}
                className="mt-8 p-5 sm:p-6 rounded-2xl bg-[#141417] border border-white/10 space-y-5"
              >
                <div className="flex items-center gap-2.5 pb-3 border-b border-white/[0.08]">
                  <ShoppingBag
                    className="w-5 h-5 text-[#FF6A13]"
                    aria-hidden="true"
                  />
                  <h2 className="text-lg font-extrabold text-white">
                    اطلب مباشرة من الموقع
                  </h2>
                </div>

                {product.options.length > 0 && (
                  <div className="space-y-3">
                    {hasBothColorsAndStyles ? (
                      <>
                        <div>
                          <p className="text-sm font-extrabold text-white mb-2">
                            اختر اللون:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {colorOptionIndices.map((idx) => {
                              const opt = product.options[idx];
                              const active = idx === selectedIndex;
                              return (
                                <button
                                  key={`${opt.label}-${idx}`}
                                  type="button"
                                  onClick={() => setSelectedIndex(idx)}
                                  aria-pressed={active}
                                  className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-bold transition-all ${
                                    active
                                      ? 'bg-[#FF6A13] text-white ring-1 ring-[#FF8A3D]'
                                      : 'bg-[#0B0B0D] text-white/85 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                                  }`}
                                >
                                  {opt.colorHex && (
                                    <span
                                      aria-hidden="true"
                                      className="w-4 h-4 rounded-full border border-white/50 shrink-0"
                                      style={{ backgroundColor: opt.colorHex }}
                                    />
                                  )}
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-white mb-2">
                            اختر الستايل / الخامة:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {styleOptionIndices.map((idx) => {
                              const opt = product.options[idx];
                              const active = idx === selectedIndex;
                              return (
                                <button
                                  key={`${opt.label}-${idx}`}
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
                      </>
                    ) : (
                      <div>
                        <p className="text-sm font-extrabold text-white mb-2.5">
                          {colorOptionIndices.length > 0
                            ? 'اختر اللون:'
                            : 'اختر النوع أو الستايل / الخامة:'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {product.options.map((opt, idx) => {
                            const active = idx === selectedIndex;
                            return (
                              <button
                                key={`${opt.label}-${idx}`}
                                type="button"
                                onClick={() => setSelectedIndex(idx)}
                                aria-pressed={active}
                                className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                                  active
                                    ? 'bg-[#FF6A13] text-white'
                                    : 'bg-[#0B0B0D] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                                }`}
                              >
                                {opt.colorHex && (
                                  <span
                                    aria-hidden="true"
                                    className="w-4 h-4 rounded-full border border-white/50 shrink-0"
                                    style={{ backgroundColor: opt.colorHex }}
                                  />
                                )}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <p className="text-sm font-extrabold text-white mb-2.5">
                    الكمية المطلوبة:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUANTITY_TIERS.map((qty) => {
                      const active = selectedQty === qty;
                      return (
                        <button
                          key={qty}
                          type="button"
                          onClick={() => handleTierSelect(qty)}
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

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="order-qty-count"
                      className="text-xs font-bold text-white/65"
                    >
                      العدد:
                    </label>
                    <input
                      id="order-qty-count"
                      type="number"
                      min={1}
                      max={LIMITS.QTY_MAX}
                      value={quantityCount}
                      onChange={(e) =>
                        setQuantityCount(
                          Math.max(1, parseInt(e.target.value, 10) || 1)
                        )
                      }
                      className="w-28 rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-sm font-bold text-white outline-none transition-colors tabular-nums"
                    />
                    {subtotal > 0 && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-bold">
                        {effectiveCoupon && discountAmount > 0 ? (
                          <>
                            <span className="text-white/45 line-through tabular-nums">
                              {formatEgp(subtotal)}
                            </span>
                            <span className="text-emerald-400 tabular-nums">
                              خصم {effectiveCoupon.discountPercent}%: -{formatEgp(discountAmount)}
                            </span>
                            <span className="text-white/85 tabular-nums">
                              المنتج: {formatEgp(discountedSubtotal)}
                            </span>
                          </>
                        ) : (
                          <span className="text-white/70 tabular-nums">
                            المنتج: {formatEgp(subtotal)}
                          </span>
                        )}
                        {shippingEnabled && (
                          <span className="text-sky-300 tabular-nums">
                            + الشحن: {shippingFee > 0 ? formatEgp(shippingFee) : 'مجاني'}
                          </span>
                        )}
                        <span className="font-extrabold text-[#FF6A13] tabular-nums">
                          = الإجمالي: {formatEgp(totalWithShipping)}
                        </span>
                      </div>
                    )}
                  </div>

                  {showCouponBox && (
                    <div className="mt-4 p-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-white/90">
                        <Tag className="w-3.5 h-3.5 text-[#FF6A13]" aria-hidden="true" />
                        <span>عندك كود خصم؟</span>
                      </div>
                      {effectiveCoupon ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/35 text-xs">
                          <span className="font-bold text-emerald-300">
                            تم تطبيق كود{' '}
                            <span dir="ltr" className="font-extrabold tracking-wider">
                              {effectiveCoupon.couponCode}
                            </span>{' '}
                            (خصم {effectiveCoupon.discountPercent}%)
                            {discountAmount > 0
                              ? ` — وفّرت ${formatEgp(discountAmount)}`
                              : ' — سيُخصم عند تأكيد الطلب'}
                          </span>
                          <button
                            type="button"
                            onClick={removeCoupon}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white/90 font-bold transition-colors"
                          >
                            <X className="w-3 h-3" />
                            <span>إزالة</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              dir="ltr"
                              maxLength={40}
                              value={couponInput}
                              onChange={(e) => {
                                setCouponInput(e.target.value.toUpperCase());
                                if (couponError) setCouponError('');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  applyCouponCode(couponInput);
                                }
                              }}
                              placeholder="أدخل كود الخصم (مثال: JOKER10)"
                              className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-sm font-bold text-white placeholder:text-white/35 outline-none uppercase tracking-wider"
                            />
                            <button
                              type="button"
                              onClick={() => applyCouponCode(couponInput)}
                              className="min-h-[38px] px-4 py-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-extrabold transition-colors shrink-0"
                            >
                              تطبيق
                            </button>
                          </div>
                          {couponError && (
                            <p className="text-[11px] font-bold text-rose-300">
                              {couponError}
                            </p>
                          )}
                          {activeCoupons.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className="text-[11px] text-white/50 font-semibold">
                                كوبونات متاحة:
                              </span>
                              {activeCoupons.map((c) => (
                                <button
                                  key={c.couponCode}
                                  type="button"
                                  onClick={() => applyCouponCode(c.couponCode)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FF6A13]/12 hover:bg-[#FF6A13]/25 border border-dashed border-[#FF6A13]/45 text-[11px] font-extrabold text-[#FF8A3D] transition-colors"
                                >
                                  <span dir="ltr">{c.couponCode}</span>
                                  <span className="text-white/80">(-{c.discountPercent}%)</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Customer Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-white/[0.08]">
                  <div>
                    <label
                      htmlFor="order-customer-name"
                      className="block text-xs font-bold text-white/80 mb-1.5"
                    >
                      الاسم بالكامل <span className="text-[#FF6A13]">*</span>
                    </label>
                    <input
                      id="order-customer-name"
                      type="text"
                      required
                      maxLength={LIMITS.CUSTOMER_NAME_MAX}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثال: أحمد محمد"
                      className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="order-customer-phone"
                      className="block text-xs font-bold text-white/80 mb-1.5"
                    >
                      رقم الهاتف / واتساب{' '}
                      <span className="text-[#FF6A13]">*</span>
                    </label>
                    <input
                      id="order-customer-phone"
                      type="tel"
                      dir="ltr"
                      required
                      maxLength={LIMITS.CUSTOMER_PHONE_MAX}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="01xxxxxxxxx"
                      className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition-colors text-right tabular-nums"
                    />
                  </div>

                  {shippingEnabled && (
                    <div>
                      <label
                        htmlFor="order-governorate"
                        className="block text-xs font-bold text-white/80 mb-1.5"
                      >
                        المحافظة / منطقة الشحن
                      </label>
                      <select
                        id="order-governorate"
                        value={selectedZoneId}
                        onChange={(e) => setSelectedZoneId(e.target.value)}
                        className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white outline-none transition-colors"
                      >
                        {shippingZones.map((zone) => (
                          <option key={zone.id} value={zone.id} className="bg-[#0B0B0D]">
                            {zone.name} — {zone.fee > 0 ? formatEgp(zone.fee) : 'مجاني'}
                            {zone.estimatedDays ? ` (${zone.estimatedDays})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="order-address"
                      className="block text-xs font-bold text-white/80 mb-1.5"
                    >
                      العنوان أو أقرب علامة
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      maxLength={LIMITS.ADDRESS_MAX}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="مثال: حلوان - شارع منصور"
                      className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Payment Method Selection */}
                {paymentMethods.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.08] space-y-2.5">
                    <p className="text-sm font-extrabold text-white">
                      طريقة الدفع المناسبة:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {paymentMethods.map((method) => {
                        const PayIcon = getPaymentIcon(method.type);
                        const isSelected = activePayment?.id === method.id;
                        return (
                          <button
                            key={method.id}
                            type="button"
                            onClick={() => setSelectedPaymentId(method.id)}
                            aria-pressed={isSelected}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border text-right transition-all ${
                              isSelected
                                ? 'bg-[#FF6A13]/12 border-[#FF6A13] text-white'
                                : 'bg-[#0B0B0D] border-white/10 text-white/75 hover:border-white/25'
                            }`}
                          >
                            <PayIcon
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-[#FF6A13]' : 'text-white/50'
                              }`}
                            />
                            <span className="text-xs sm:text-sm font-bold truncate">
                              {method.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activePayment &&
                      (activePayment.accountDetails ||
                        activePayment.instructions) && (
                        <div className="p-3.5 rounded-xl bg-[#0B0B0D] border border-white/[0.09] space-y-2">
                          {activePayment.accountDetails && (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                dir="ltr"
                                className="text-sm font-extrabold text-[#FF6A13] tabular-nums"
                              >
                                {activePayment.accountDetails}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(activePayment.accountDetails)
                                }
                                className="inline-flex items-center gap-1 text-xs font-bold text-white/70 hover:text-white transition-colors"
                              >
                                {copiedText === activePayment.accountDetails ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>تم النسخ</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>نسخ الرقم</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                          {activePayment.instructions && (
                            <p className="text-xs text-white/65 leading-relaxed">
                              {activePayment.instructions}
                            </p>
                          )}
                        </div>
                      )}

                    {activePayment && activePayment.type !== 'cod' && (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label
                            htmlFor="order-pay-ref"
                            className="block text-xs font-bold text-white/75 mb-1.5"
                          >
                            رقم عملية التحويل أو اسم المُحوّل (اختياري)
                          </label>
                          <input
                            id="order-pay-ref"
                            type="text"
                            maxLength={LIMITS.PAY_REF_MAX}
                            value={paymentReference}
                            onChange={(e) => setPaymentReference(e.target.value)}
                            placeholder="لو حولت العربون اكتب رقم العملية لتسريع المراجعة"
                            className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition-colors"
                          />
                        </div>

                        <OrderImageUpload
                          id="order-payment-receipt"
                          label="صورة إيصال التحويل / السكرين شوت (اختياري)"
                          hint="ارفع لقطة شاشة التحويل لتصل مباشرة مع الطلب في لوحة التحكم"
                          value={paymentReceipt}
                          onChange={setPaymentReceipt}
                          onError={setFormError}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-white/[0.08]">
                  <OrderImageUpload
                    id="order-design-image"
                    label="صورة التصميم أو اللوجو المطلوب طباعته (اختياري)"
                    hint="JPG أو PNG أو WebP — مثالي للشعارات، الصور الشخصية، أو ملف الطباعة"
                    value={designImage}
                    preserveTransparency
                    onChange={setDesignImage}
                    onError={setFormError}
                  />
                </div>

                <div>
                  <label
                    htmlFor="product-order-notes"
                    className="block text-xs font-bold text-white/80 mb-1.5"
                  >
                    بيانات أو ملاحظات إضافية (اختياري)
                  </label>
                  <textarea
                    id="product-order-notes"
                    rows={2}
                    maxLength={LIMITS.NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: المقاس، الاسم المطلوب كتابته، أو أي تفاصيل عن الشعار"
                    className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition-colors resize-none"
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs sm:text-sm font-semibold text-rose-200"
                  >
                    {formError}
                  </p>
                )}

                {siteConfig.ordersPaused && (
                  <div className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs sm:text-sm font-bold text-amber-200 leading-relaxed">
                    {siteConfig.ordersPausedMessage}
                  </div>
                )}

                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={submitting || siteConfig.ordersPaused}
                    className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-base transition-colors"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                        <span>جاري إرسال الطلب...</span>
                      </>
                    ) : siteConfig.ordersPaused ? (
                      <span>الطلبات الجديدة متوقفة مؤقتًا</span>
                    ) : (
                      <>
                        <ShoppingBag className="w-5 h-5 shrink-0" />
                        <span>إرسال الطلب الآن</span>
                      </>
                    )}
                  </button>

                  <a
                    href={orderWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B0B0D] border border-white/12 hover:border-[#25D366]/65 text-white/85 hover:text-[#4ADE80] font-bold text-sm transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
                    <span>أو استفسر مباشرة عبر واتساب</span>
                  </a>
                </div>
              </form>
            )}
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
                  {siteConfig.showPrices !== false &&
                    (item.price > 0 || Boolean(item.priceLabel?.trim())) && (
                      <p className="mt-1.5 text-xs font-extrabold text-[#FF8A3D] tabular-nums">
                        {item.priceLabel?.trim() || formatEgp(item.price)}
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

