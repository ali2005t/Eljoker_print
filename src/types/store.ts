import type { LucideIcon } from 'lucide-react';
import type { ProductItem, ProductOptionVariant } from '../data/catalog';

export const LIMITS = {
  ID_MAX: 64,
  NAME_MAX: 120,
  DETAILS_MAX: 200,
  SUMMARY_MAX: 1000,
  PRICE_LABEL_MAX: 80,
  IMAGE_URL_MAX: 500,
  CATEGORY_MAX: 60,
  ARRAY_MAX: 10,
  ORDER_CODE_MAX: 24,
  CUSTOMER_NAME_MAX: 100,
  CUSTOMER_PHONE_MAX: 24,
  GOVERNORATE_MAX: 60,
  ADDRESS_MAX: 240,
  VARIANT_MAX: 100,
  QTY_TIER_MAX: 80,
  QTY_MAX: 100000,
  PRICE_MAX: 10000000,
  METHOD_NAME_MAX: 80,
  ACCOUNT_DETAILS_MAX: 180,
  INSTRUCTIONS_MAX: 400,
  PAY_REF_MAX: 120,
  NOTES_MAX: 600,
  ADMIN_NOTE_MAX: 400,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ORDER_CODE_PATTERN = /^[A-Z0-9-]{4,24}$/;
export const EMAIL_KEY_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export type PaymentMethodType = 'wallet' | 'instapay' | 'bank' | 'cod';
export type PaymentStatus = 'unpaid' | 'pending_review' | 'paid';
export type OrderStatus =
  | 'new'
  | 'reviewing'
  | 'in_production'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  new: {
    label: 'طلب جديد',
    className: 'bg-[#FF6A13]/15 text-[#FF8A3D] border-[#FF6A13]/40',
  },
  reviewing: {
    label: 'قيد المراجعة',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  },
  in_production: {
    label: 'جاري التنفيذ',
    className: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  },
  shipped: {
    label: 'تم الشحن',
    className: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
  },
  completed: {
    label: 'تم التسليم',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
  cancelled: {
    label: 'ملغي',
    className: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  unpaid: {
    label: 'غير مدفوع',
    className: 'bg-white/10 text-white/75 border-white/15',
  },
  pending_review: {
    label: 'بانتظار التأكيد',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  },
  paid: {
    label: 'مدفوع',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
};

export const PAYMENT_TYPE_LABELS: Record<PaymentMethodType, string> = {
  wallet: 'محفظة إلكترونية',
  instapay: 'إنستاباي',
  bank: 'تحويل بنكي',
  cod: 'الدفع عند الاستلام',
};

export interface FirestoreProductDoc {
  id: string;
  name: string;
  details: string;
  summary: string;
  price: number;
  priceLabel: string;
  imageUrl: string;
  category: string;
  optionLabels: string[];
  specs: string[];
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface StorefrontProduct extends ProductItem {
  price: number;
  priceLabel?: string;
  category?: string;
  active: boolean;
  sortOrder: number;
  isFromDb?: boolean;
}

export interface PaymentMethodRecord {
  id: string;
  name: string;
  type: PaymentMethodType;
  accountDetails: string;
  instructions: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  address: string;
  productId: string;
  productName: string;
  variantLabel: string;
  quantityTier: string;
  quantityCount: number;
  unitPrice: number;
  estimatedTotal: number;
  shippingZoneId?: string;
  shippingFee?: number;
  orderCost?: number;
  paymentMethodId: string;
  paymentMethodName: string;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  designImageData?: string;
  designImageName?: string;
  paymentReceiptData?: string;
  paymentReceiptName?: string;
  notes: string;
  adminNote: string;
  status: OrderStatus;
  createdAt?: { seconds?: number; toDate?: () => Date } | null;
  updatedAt?: { seconds?: number; toDate?: () => Date } | null;
}

export interface OrderTrackingRecord {
  orderCode: string;
  phoneHash: string;
  productName: string;
  variantLabel: string;
  quantityTier: string;
  quantityCount: number;
  estimatedTotal: number;
  shippingFee?: number;
  paymentMethodName: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt?: { seconds?: number; toDate?: () => Date } | null;
  updatedAt?: { seconds?: number; toDate?: () => Date } | null;
}

export interface AdminEmailRecord {
  email: string;
  label: string;
  addedBy: string;
  createdAt?: { seconds?: number; toDate?: () => Date } | null;
}

export interface DevEmailRecord {
  email: string;
  label: string;
  addedBy: string;
  createdAt?: { seconds?: number; toDate?: () => Date } | null;
}

export interface ShippingZoneRecord {
  id: string;
  name: string;
  fee: number;
  estimatedDays: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface ProductCostRecord {
  productId: string;
  unitCost: number;
  updatedAt?: unknown;
}

export interface SiteConfig {
  brandName: string;
  whatsappLocal: string;
  facebookUrl: string;
  mapsUrl: string;
  address: string;
  domain: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  maintenanceReturnNote: string;
  ordersPaused: boolean;
  ordersPausedMessage: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementTone: 'orange' | 'emerald' | 'rose' | 'sky';
  announcementUrl: string;
  subscriptionExpiresAt: string;
  subscriptionPlan: string;
  subscriptionAutoLock: boolean;
  subscriptionWarnDays: number;
  supportWhatsApp: string;
  supportLabel: string;
  featureDirectOrder: boolean;
  featureOrderTracking: boolean;
  featureAiReceiptCheck: boolean;
  featureShipping: boolean;
  featureProfits: boolean;
  showIntroAnimation: boolean;
  showFloatingWhatsApp: boolean;
  showPrices: boolean;
  showMarqueeStrip: boolean;
  showWorkshopBanner: boolean;
  showSafetyVests: boolean;
  showStamps: boolean;
  showWhyUs: boolean;
  showBrandShowcase: boolean;
  updatedBy?: string;
  updatedAt?: unknown;
}

export type DevMessageTone = 'info' | 'warning' | 'urgent' | 'success';

export interface DevMessageRecord {
  enabled: boolean;
  title: string;
  body: string;
  tone: DevMessageTone;
  buttonLabel: string;
  buttonUrl: string;
  messageId: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export const DEFAULT_DEV_MESSAGE: DevMessageRecord = {
  enabled: false,
  title: 'رسالة من المطور',
  body: '',
  tone: 'info',
  buttonLabel: '',
  buttonUrl: '',
  messageId: '',
};

export interface AuditLogRecord {
  id: string;
  action: string;
  target: string;
  details: string;
  actorEmail: string;
  actorRole: 'developer' | 'admin';
  createdAt?: { seconds?: number; toDate?: () => Date } | null;
}

export interface StoreBackupPayload {
  version: number;
  exportedAt: string;
  brandName: string;
  siteConfig: SiteConfig;
  products: FirestoreProductDoc[];
  productCosts: Record<string, number>;
  paymentMethods: PaymentMethodRecord[];
  shippingZones: ShippingZoneRecord[];
  orders: OrderRecord[];
}

export interface SubscriptionStatus {
  hasExpiry: boolean;
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysLeft: number | null;
  formattedDate: string;
}

export function getSubscriptionStatus(config: SiteConfig): SubscriptionStatus {
  const raw = (config.subscriptionExpiresAt || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return {
      hasExpiry: false,
      isExpired: false,
      isExpiringSoon: false,
      daysLeft: null,
      formattedDate: '',
    };
  }
  const [y, m, d] = raw.split('-').map(Number);
  const expiryEnd = new Date(y, m - 1, d, 23, 59, 59, 999);
  const diffMs = expiryEnd.getTime() - Date.now();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const warnDays = Math.max(0, Math.min(90, Number(config.subscriptionWarnDays) || 7));
  const formattedDate = new Intl.DateTimeFormat('ar-EG', {
    dateStyle: 'long',
  }).format(new Date(y, m - 1, d));
  return {
    hasExpiry: true,
    isExpired: diffMs < 0,
    isExpiringSoon: diffMs >= 0 && daysLeft <= warnDays,
    daysLeft,
    formattedDate,
  };
}

export type ReceiptVerdict = 'likely_authentic' | 'needs_review' | 'suspicious';

export interface ReceiptVerificationResult {
  verdict: ReceiptVerdict;
  confidence: number;
  summary: string;
  extracted: {
    provider: string;
    amount: string;
    recipient: string;
    sender: string;
    dateTime: string;
    reference: string;
  };
  checks: Array<{
    label: string;
    status: 'pass' | 'warn' | 'fail';
    detail: string;
  }>;
}

export function toLatinDigits(raw: string): string {
  return raw
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function sanitizeOrderCodeInput(raw: string): string {
  return toLatinDigits(raw)
    .replace(/^#/, '')
    .replace(/\s+/g, '')
    .replace(/[\u2010-\u2015]/g, '-')
    .trim()
    .toUpperCase();
}

export function normalizeEgyptPhone(raw: string): string {
  const digits = toLatinDigits(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0020')) return digits.slice(2);
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0')) return `2${digits}`;
  if (digits.length === 10 && digits.startsWith('1')) return `20${digits}`;
  return digits;
}

export async function hashPhoneForTracking(rawPhone: string): Promise<string> {
  const normalized = normalizeEgyptPhone(rawPhone);
  if (!normalized || normalized.length < 8) return '';
  const data = new TextEncoder().encode(`eljoker-track:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const DEFAULT_PAYMENT_METHODS: Omit<
  PaymentMethodRecord,
  'updatedAt'
>[] = [
  {
    id: 'cod',
    name: 'الدفع عند الاستلام',
    type: 'cod',
    accountDetails: '',
    instructions: 'يتم الدفع نقدًا عند استلام الطلب من المندوب أو من الفرع.',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'vodafone-cash',
    name: 'فودافون كاش',
    type: 'wallet',
    accountDetails: '01142288411',
    instructions:
      'يرجى تأكيد مبلغ العربون أو الطلب قبل التحويل ثم كتابة رقم العملية أو لقطة الشاشة.',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'instapay',
    name: 'إنستاباي (InstaPay)',
    type: 'instapay',
    accountDetails: '',
    instructions:
      'أضف عنوان إنستاباي الخاص بك من لوحة التحكم ليظهر مباشرة للعملاء عند الطلب.',
    active: false,
    sortOrder: 3,
  },
  {
    id: 'bank-transfer',
    name: 'تحويل بنكي',
    type: 'bank',
    accountDetails: '',
    instructions: 'أضف رقم الحساب أو الـ IBAN من لوحة التحكم قبل تفعيل هذه الطريقة.',
    active: false,
    sortOrder: 4,
  },
];

export const DEFAULT_SHIPPING_ZONES: Omit<ShippingZoneRecord, 'updatedAt'>[] = [
  { id: 'pickup', name: 'استلام من الفرع (حلوان)', fee: 0, estimatedDays: 'حسب موعد التسليم', active: true, sortOrder: 1 },
  { id: 'helwan', name: 'حلوان والتبين و15 مايو', fee: 35, estimatedDays: '1 - 2 يوم عمل', active: true, sortOrder: 2 },
  { id: 'cairo', name: 'القاهرة', fee: 50, estimatedDays: '1 - 3 أيام عمل', active: true, sortOrder: 3 },
  { id: 'giza', name: 'الجيزة', fee: 55, estimatedDays: '2 - 3 أيام عمل', active: true, sortOrder: 4 },
  { id: 'alexandria', name: 'الإسكندرية', fee: 70, estimatedDays: '2 - 4 أيام عمل', active: true, sortOrder: 5 },
  { id: 'delta', name: 'محافظات الدلتا والقناة', fee: 75, estimatedDays: '3 - 4 أيام عمل', active: true, sortOrder: 6 },
  { id: 'upper-egypt', name: 'محافظات الصعيد', fee: 85, estimatedDays: '3 - 5 أيام عمل', active: true, sortOrder: 7 },
  { id: 'red-sea-sinai', name: 'البحر الأحمر وسيناء ومطروح', fee: 100, estimatedDays: '4 - 6 أيام عمل', active: true, sortOrder: 8 },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'الجوكر برنت',
  whatsappLocal: '01142288411',
  facebookUrl: 'https://www.facebook.com/ELjokerPrintAdvertising/',
  mapsUrl: 'https://maps.app.goo.gl/htWuHJ2WD3QrCvrT6?g_st=awb',
  address: 'إمتداد شارع منصور، حلوان الشرقية، قسم حلوان، محافظة القاهرة',
  domain: 'eljoker_print.online',
  maintenanceMode: false,
  maintenanceMessage: 'نعمل حاليًا على تحديث الموقع وتحسين الخدمة، وسنعود للعمل في أقرب وقت.',
  maintenanceReturnNote: 'للضرورة أو لمتابعة الطلبات الحالية تواصل معنا مباشرة عبر واتساب.',
  ordersPaused: false,
  ordersPausedMessage: 'تم إيقاف استقبال الطلبات الجديدة مؤقتًا لضغط العمل، يمكنك الاستفسار عبر واتساب.',
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'orange',
  announcementUrl: '',
  subscriptionExpiresAt: '',
  subscriptionPlan: 'الباقة الاحترافية',
  subscriptionAutoLock: true,
  subscriptionWarnDays: 7,
  supportWhatsApp: '01032630429',
  supportLabel: 'دعم فني — ASAS',
  featureDirectOrder: true,
  featureOrderTracking: true,
  featureAiReceiptCheck: true,
  featureShipping: true,
  featureProfits: true,
  showIntroAnimation: true,
  showFloatingWhatsApp: true,
  showPrices: true,
  showMarqueeStrip: true,
  showWorkshopBanner: true,
  showSafetyVests: true,
  showStamps: true,
  showWhyUs: true,
  showBrandShowcase: true,
};

export function buildDynamicWhatsAppUrl(whatsappLocal: string, message: string): string {
  const digits = normalizeEgyptPhone(whatsappLocal || '01142288411') || '201142288411';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatEgp(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'السعر عند التواصل';
  return `${new Intl.NumberFormat('ar-EG').format(Math.round(amount))} ج.م`;
}

export function slugifyProductId(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (cleaned.length >= 2 && ID_PATTERN.test(cleaned)) {
    return cleaned.slice(0, LIMITS.ID_MAX);
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`.slice(0, LIMITS.ID_MAX);
}

export function generateOrderCode(): string {
  const rand = Math.floor(10000 + Math.random() * 89999);
  const stamp = Date.now().toString(36).slice(-2).toUpperCase();
  return `JK-${stamp}${rand}`.slice(0, LIMITS.ORDER_CODE_MAX);
}

export function isSafeImageDataUrl(raw: string): boolean {
  if (!raw || raw.length > 320_000) return false;
  return (
    raw.startsWith('data:image/jpeg;base64,') ||
    raw.startsWith('data:image/png;base64,') ||
    raw.startsWith('data:image/webp;base64,')
  );
}

export function sanitizeImageUrl(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (isSafeImageDataUrl(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function parsePriceInput(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? Math.min(LIMITS.PRICE_MAX, raw) : 0;
  }
  if (typeof raw !== 'string') return 0;
  const cleaned = toLatinDigits(raw)
    .replace(/[,،\s]/g, '')
    .replace(/[^\d.]/g, '');
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? Math.min(LIMITS.PRICE_MAX, num) : 0;
}

export const OPTION_META_SEP = '||';
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export interface ParsedOptionToken {
  label: string;
  colorHex?: string;
  styleKind?: 'color' | 'style';
}

export function parseOptionVariantToken(raw: string): ParsedOptionToken {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { label: '' };
  if (!trimmed.includes(OPTION_META_SEP)) {
    return { label: trimmed.slice(0, LIMITS.VARIANT_MAX) };
  }
  const parts = trimmed.split(OPTION_META_SEP);
  const label = (parts[0] || '').trim().slice(0, 80);
  const maybeColor = (parts[1] || '').trim();
  const maybeKind = (parts[2] || '').trim().toLowerCase();
  const colorHex = HEX_COLOR_PATTERN.test(maybeColor) ? maybeColor.toUpperCase() : undefined;
  const styleKind: 'color' | 'style' | undefined =
    maybeKind === 'color' || colorHex
      ? 'color'
      : maybeKind === 'style'
        ? 'style'
        : undefined;
  return { label, colorHex, styleKind };
}

export function formatOptionVariantToken(variant: ParsedOptionToken): string {
  const cleanLabel = variant.label.replace(/\|\|/g, ' ').trim().slice(0, 72);
  if (!cleanLabel) return '';
  const safeHex =
    variant.colorHex && HEX_COLOR_PATTERN.test(variant.colorHex)
      ? variant.colorHex.toUpperCase()
      : '';
  const safeKind = variant.styleKind === 'color' || safeHex ? 'color' : variant.styleKind === 'style' ? 'style' : '';
  if (!safeHex && !safeKind) return cleanLabel;
  return `${cleanLabel}${OPTION_META_SEP}${safeHex}${safeKind ? `${OPTION_META_SEP}${safeKind}` : ''}`.slice(
    0,
    LIMITS.VARIANT_MAX
  );
}

export function buildMergedOptionVariants(
  baseOptions: ProductOptionVariant[],
  optionLabels: string[],
  stripBaseImages = false
): ProductOptionVariant[] {
  const sanitizeBase = (opt: ProductOptionVariant): ProductOptionVariant => {
    if (!stripBaseImages) return opt;
    return {
      label: opt.label,
      billboardSubtitle: opt.billboardSubtitle,
      billboardTheme: opt.billboardTheme,
      note: opt.note,
      colorHex: opt.colorHex,
      styleKind: opt.styleKind,
    };
  };

  if (!optionLabels.length) {
    return baseOptions.map(sanitizeBase);
  }
  const result: ProductOptionVariant[] = [];
  for (const raw of optionLabels.slice(0, LIMITS.ARRAY_MAX)) {
    const parsed = parseOptionVariantToken(raw);
    if (!parsed.label) continue;
    const existing = baseOptions.find((o) => o.label === parsed.label);
    if (existing) {
      const merged = sanitizeBase(existing);
      result.push({
        ...merged,
        colorHex: parsed.colorHex ?? merged.colorHex,
        styleKind: parsed.styleKind ?? merged.styleKind,
      });
    } else {
      result.push({
        label: parsed.label,
        colorHex: parsed.colorHex,
        styleKind: parsed.styleKind,
      });
    }
  }
  return result;
}

export const PROMO_BANNER_CATEGORY = '__promo_banner__';
export type PromoBannerTone = 'orange' | 'emerald' | 'rose' | 'sky' | 'gold';
export type PromoBannerPlacement = 'hero' | 'top' | 'both';

export interface PromoBannerRecord {
  id: string;
  title: string;
  badgeText: string;
  description: string;
  discountPercent: number;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  tone: PromoBannerTone;
  placement: PromoBannerPlacement;
  couponCode: string;
  expiresAt: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export function isPromoBannerDoc(docData: {
  id?: string;
  category?: string;
}): boolean {
  return docData.category === PROMO_BANNER_CATEGORY;
}

export function sanitizePromoUrl(raw: string): string {
  const trimmed = (raw || '').trim().slice(0, 100);
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

export function isPromoExpired(expiresAt: string): boolean {
  const clean = (expiresAt || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
  const [y, m, d] = clean.split('-').map(Number);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  return end.getTime() < Date.now();
}

export function promoDocToBanner(docData: FirestoreProductDoc): PromoBannerRecord {
  const rawTone = (docData.optionLabels?.[0] || 'orange').trim();
  const tone: PromoBannerTone =
    rawTone === 'emerald' || rawTone === 'rose' || rawTone === 'sky' || rawTone === 'gold'
      ? rawTone
      : 'orange';
  const ctaUrl = sanitizePromoUrl(docData.optionLabels?.[1] || '');
  const rawPlacement = (docData.optionLabels?.[2] || 'both').trim();
  const placement: PromoBannerPlacement =
    rawPlacement === 'hero' || rawPlacement === 'top' ? rawPlacement : 'both';

  const couponCode = (docData.specs?.[0] || '').trim().slice(0, 40);
  const expiresAt = (docData.specs?.[1] || '').trim().slice(0, 20);
  const rawDiscount = parsePriceInput(docData.price);

  return {
    id: docData.id,
    title: docData.name || '',
    badgeText: docData.details || '',
    description: docData.summary || '',
    discountPercent: Math.min(100, Math.round(rawDiscount)),
    ctaLabel: docData.priceLabel || '',
    ctaUrl,
    imageUrl: docData.imageUrl || '',
    tone,
    placement,
    couponCode,
    expiresAt,
    active: Boolean(docData.active),
    sortOrder: Number(docData.sortOrder) || 1,
    updatedAt: docData.updatedAt,
  };
}

export type IconLookup = LucideIcon;
