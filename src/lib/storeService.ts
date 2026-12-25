import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { Package } from 'lucide-react';
import { IMAGES, PRODUCTS, type ProductItem } from '../data/catalog';
import {
  ADMIN_MAINTENANCE_DOC_ID,
  BRAND_OVERRIDE_DOC_ID,
  CATEGORIES_DOC_ID,
  CUSTOMER_REVIEW_CATEGORY,
  DEFAULT_ADMIN_MAINTENANCE,
  DEFAULT_BRAND_OVERRIDE,
  DEFAULT_DEV_MESSAGE,
  DEFAULT_HERO_CONTENT,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SHIPPING_ZONES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_STORE_SECTIONS,
  EMAIL_KEY_PATTERN,
  HERO_CONTENT_DOC_ID,
  ID_PATTERN,
  LIMITS,
  ORDER_CODE_PATTERN,
  PROMO_BANNER_CATEGORY,
  REVIEW_ORDER_SENTINEL,
  REVIEW_PRODUCT_ID,
  SITE_CONTENT_CATEGORY,
  STORE_SECTION_DOC_IDS,
  buildMergedOptionVariants,
  docToAdminMaintenance,
  docToBrandOverride,
  docToCategories,
  docToHeroContent,
  docToStoreSection,
  generateOrderCode,
  hashPhoneForTracking,
  isInternalProductDoc,
  isPromoBannerDoc,
  isReviewOrderDoc,
  isSafeImageDataUrl,
  normalizeCategoryList,
  normalizeEgyptPhone,
  parseOptionVariantToken,
  parsePriceInput,
  promoDocToBanner,
  reviewDocToRecord,
  sanitizeImageUrl,
  sanitizeOrderCodeInput,
  sanitizePromoUrl,
  type AdminEmailRecord,
  type AdminMaintenanceRecord,
  type AuditLogRecord,
  type BrandOverrideRecord,
  type CustomerReviewRecord,
  type DevEmailRecord,
  type DevMessageRecord,
  type DevMessageTone,
  type FirestoreProductDoc,
  type HeroContentRecord,
  type OrderRecord,
  type OrderStatus,
  type OrderTrackingRecord,
  type PaymentMethodRecord,
  type PaymentMethodType,
  type PaymentStatus,
  type ProductCostRecord,
  type PromoBannerPlacement,
  type PromoBannerRecord,
  type PromoBannerTone,
  type ReceiptVerificationResult,
  type ShippingZoneRecord,
  type SiteConfig,
  type StoreBackupPayload,
  type StoreSectionKey,
  type StoreSectionRecord,
  type StorefrontProduct,
} from '../types/store';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from './firebase';

function trimTo(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function bundledToStorefront(
  item: ProductItem,
  index: number
): StorefrontProduct {
  return {
    ...item,
    price: 0,
    priceLabel: '',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: index + 1,
    isFromDb: false,
  };
}

export function mergeDbProductWithBundled(
  docData: FirestoreProductDoc
): StorefrontProduct {
  const base = PRODUCTS.find((p) => p.id === docData.id);
  const rawDbImg = (docData.imageUrl || '').trim();
  const hasCustomMainImage = Boolean(base && rawDbImg && rawDbImg !== base.image);
  const safeImage = sanitizeImageUrl(
    rawDbImg,
    base?.image ?? IMAGES.heroAwards
  );
  const parsedTokens = (docData.optionLabels ?? [])
    .map((s) => parseOptionVariantToken(s))
    .filter((t) => t.label.length > 0)
    .slice(0, LIMITS.ARRAY_MAX);

  const options = base
    ? buildMergedOptionVariants(
        base.options,
        docData.optionLabels ?? [],
        hasCustomMainImage
      )
    : parsedTokens.map((t) => ({
        label: t.label,
        colorHex: t.colorHex,
        styleKind: t.styleKind,
      }));

  return {
    id: docData.id,
    name: docData.name,
    details: docData.details || base?.details || '',
    summary: docData.summary,
    icon: base?.icon ?? Package,
    image: safeImage,
    imagePosition: base?.imagePosition ?? 'object-center',
    useBillboardMockup: base?.useBillboardMockup && !hasCustomMainImage,
    options: options.length > 0 ? options : base?.options ?? [{ label: 'قياسي' }],
    specs:
      docData.specs && docData.specs.length > 0
        ? docData.specs
        : base?.specs ?? [],
    price: parsePriceInput(docData.price),
    priceLabel: docData.priceLabel || '',
    category: docData.category || 'منتجات الجوكر برنت',
    active: Boolean(docData.active),
    sortOrder: Number(docData.sortOrder) || 99,
    isFromDb: true,
  };
}

export async function checkIsDeveloperUser(
  email: string | null | undefined,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified || !email) return false;
  const emailLower = email.trim().toLowerCase();
  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  if (EMAIL_KEY_PATTERN.test(emailLower)) {
    try {
      const devSnap = await getDoc(doc(db, 'devEmails', emailLower));
      if (devSnap.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function checkIsAdminUser(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified || !email) return false;
  const emailLower = email.trim().toLowerCase();

  // 0) Developers always retain full access independently of client admin settings
  if (await checkIsDeveloperUser(emailLower, emailVerified)) return true;

  // 1) Check self-service email-keyed admin collection
  if (EMAIL_KEY_PATTERN.test(emailLower)) {
    try {
      const emailSnap = await getDoc(doc(db, 'adminEmails', emailLower));
      if (emailSnap.exists()) return true;
    } catch {
      // Fall through to legacy UID/bootstrap checks
    }
  }

  // 2) Check UID-keyed admins collection
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (snap.exists()) return true;
  } catch {
    // Fall through to bootstrap check
  }

  // 3) Check initial bootstrap owner (respects /storeConfig/security toggle)
  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL) {
    try {
      const secSnap = await getDoc(doc(db, 'storeConfig', 'security'));
      if (!secSnap.exists()) return true;
      return secSnap.data()?.allowBootstrapOwner !== false;
    } catch {
      return false;
    }
  }

  return false;
}

export async function fetchPublicProducts(): Promise<StorefrontProduct[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return PRODUCTS.map((p, i) => bundledToStorefront(p, i));
    }

    const rawDocs = snap.docs
      .map((d) => ({
        ...(d.data() as FirestoreProductDoc),
        id: d.id,
      }))
      .filter((d) => !isInternalProductDoc(d));

    if (rawDocs.length === 0) {
      return PRODUCTS.map((p, i) => bundledToStorefront(p, i));
    }

    const dbProducts = rawDocs.map((d) => mergeDbProductWithBundled(d));
    return dbProducts.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.error('Falling back to bundled catalog:', error);
    return PRODUCTS.map((p, i) => bundledToStorefront(p, i));
  }
}

export async function fetchPublicPaymentMethods(): Promise<
  PaymentMethodRecord[]
> {
  const path = 'paymentMethods';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(20)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_PAYMENT_METHODS.filter((m) => m.active);
    }
    return snap.docs
      .map((d) => ({
        ...(d.data() as PaymentMethodRecord),
        id: d.id,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.error('Falling back to default payment methods:', error);
    return DEFAULT_PAYMENT_METHODS.filter((m) => m.active);
  }
}

export function subscribePublicProducts(
  onData: (products: StorefrontProduct[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'products'),
    where('active', '==', true),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(PRODUCTS.map((p, i) => bundledToStorefront(p, i)));
        return;
      }
      const rawDocs = snap.docs
        .map((d) => ({
          ...(d.data() as FirestoreProductDoc),
          id: d.id,
        }))
        .filter((d) => !isInternalProductDoc(d));

      if (rawDocs.length === 0) {
        onData(PRODUCTS.map((p, i) => bundledToStorefront(p, i)));
        return;
      }

      const dbProducts = rawDocs
        .map((d) => mergeDbProductWithBundled(d))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(dbProducts);
    },
    (error) => {
      console.error('Live products stream failed, using fallback:', error);
      onData(PRODUCTS.map((p, i) => bundledToStorefront(p, i)));
    }
  );
}

export interface PublicCatalogBundle {
  products: StorefrontProduct[];
  promos: PromoBannerRecord[];
  reviews: CustomerReviewRecord[];
}

function splitPublicCatalogDocs(docs: FirestoreProductDoc[]): PublicCatalogBundle {
  const rawProducts = docs.filter((d) => !isInternalProductDoc(d));
  const products =
    rawProducts.length === 0
      ? PRODUCTS.map((p, i) => bundledToStorefront(p, i))
      : rawProducts
          .map((d) => mergeDbProductWithBundled(d))
          .sort((a, b) => a.sortOrder - b.sortOrder);

  const promos = docs
    .filter((d) => isPromoBannerDoc(d))
    .map((d) => promoDocToBanner(d))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const reviews = docs
    .filter((d) => d.category === CUSTOMER_REVIEW_CATEGORY)
    .map(reviewDocToRecord)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return { products, promos, reviews };
}

export async function fetchPublicCatalogBundle(): Promise<PublicCatalogBundle> {
  try {
    const q = query(
      collection(db, 'products'),
      where('active', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return {
        products: PRODUCTS.map((p, i) => bundledToStorefront(p, i)),
        promos: [],
        reviews: [],
      };
    }
    const docs = snap.docs.map((d) => ({
      ...(d.data() as FirestoreProductDoc),
      id: d.id,
    }));
    return splitPublicCatalogDocs(docs);
  } catch {
    return {
      products: PRODUCTS.map((p, i) => bundledToStorefront(p, i)),
      promos: [],
      reviews: [],
    };
  }
}

export function subscribePublicCatalogBundle(
  onData: (bundle: PublicCatalogBundle) => void
): Unsubscribe {
  const q = query(
    collection(db, 'products'),
    where('active', '==', true),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData({
          products: PRODUCTS.map((p, i) => bundledToStorefront(p, i)),
          promos: [],
          reviews: [],
        });
        return;
      }
      const docs = snap.docs.map((d) => ({
        ...(d.data() as FirestoreProductDoc),
        id: d.id,
      }));
      onData(splitPublicCatalogDocs(docs));
    },
    (error) => {
      console.error('Live catalog stream failed, using fallback:', error);
      onData({
        products: PRODUCTS.map((p, i) => bundledToStorefront(p, i)),
        promos: [],
        reviews: [],
      });
    }
  );
}

export function subscribePublicPaymentMethods(
  onData: (methods: PaymentMethodRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'paymentMethods'),
    where('active', '==', true),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(DEFAULT_PAYMENT_METHODS.filter((m) => m.active));
        return;
      }
      const list = snap.docs
        .map((d) => ({
          ...(d.data() as PaymentMethodRecord),
          id: d.id,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    (error) => {
      console.error('Live payment methods stream failed, using fallback:', error);
      onData(DEFAULT_PAYMENT_METHODS.filter((m) => m.active));
    }
  );
}

async function uploadImageToR2(raw: string, purpose: 'product' | 'banner' | 'section'): Promise<string> {
  const value = raw.trim();
  if (!value.startsWith('data:image/')) return value;
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('يرجى تسجيل الدخول بحساب الإدارة لرفع الصور.');
  const token = await currentUser.getIdToken();
  const response = await fetch('/api/r2/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ purpose, imageDataUrl: value }),
  });
  const result = await response.json().catch(() => ({})) as { url?: string; error?: string };
  if (!response.ok || !result.url) throw new Error(result.error || 'تعذّر رفع الصورة إلى التخزين.');
  return result.url;
}

export async function getPrivateOrderImageDataUrl(key: string): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('يرجى تسجيل الدخول بحساب الإدارة.');
  const token = await currentUser.getIdToken();
  const response = await fetch('/api/r2/read-data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ key }),
  });
  const result = await response.json().catch(() => ({})) as { dataUrl?: string; error?: string };
  if (!response.ok || !result.dataUrl) throw new Error(result.error || 'تعذّر قراءة مرفق الطلب.');
  return result.dataUrl;
}

export async function getPrivateOrderImageUrls(keys: string[]): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('يرجى تسجيل الدخول بحساب الإدارة.');
  const uniqueKeys = [...new Set(keys)].filter(Boolean).slice(0, 200);
  if (!uniqueKeys.length) return {};
  const token = await currentUser.getIdToken();
  const response = await fetch('/api/r2/sign-read', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ keys: uniqueKeys }),
  });
  const result = await response.json().catch(() => ({})) as { urls?: Record<string, string>; error?: string };
  if (!response.ok || !result.urls) throw new Error(result.error || 'تعذّر فتح مرفقات الطلبات.');
  return result.urls;
}

async function uploadPrivateImageToR2(raw: string, purpose: 'order-design' | 'order-receipt'): Promise<string> {
  const response = await fetch('/api/r2/order-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ purpose, imageDataUrl: raw }),
  });
  const result = await response.json().catch(() => ({})) as { key?: string; error?: string };
  if (!response.ok || !result.key) throw new Error(result.error || 'تعذّر رفع مرفق الطلب إلى R2.');
  return result.key;
}

export async function migrateLegacyStoreImagesToR2Admin(
  onProgress?: (done: number, total: number, itemName: string) => void
): Promise<{ migrated: number; skipped: number; failed: number }> {
  if (!auth.currentUser?.emailVerified) throw new Error('يجب تسجيل الدخول ببريد إدارة موثّق.');
  const snapshot = await getDocs(collection(db, 'products'));
  const candidates = snapshot.docs.filter((item) => {
    const image = item.data().imageUrl;
    return typeof image === 'string' && image.startsWith('data:image/');
  });
  let migrated = 0;
  let skipped = 0;
  let failed = 0;
  for (let index = 0; index < candidates.length; index += 1) {
    const item = candidates[index];
    const data = item.data();
    try {
      const purpose = data.category === PROMO_BANNER_CATEGORY
        ? 'banner'
        : data.category === SITE_CONTENT_CATEGORY
          ? 'section'
          : 'product';
      const url = await uploadImageToR2(String(data.imageUrl), purpose);
      await updateDoc(doc(db, 'products', item.id), { imageUrl: url, updatedAt: serverTimestamp() });
      migrated += 1;
    } catch (error) {
      failed += 1;
      console.error('Store image migration failed:', item.id, error);
    }
    onProgress?.(index + 1, candidates.length, String(data.name || item.id));
  }
  return { migrated, skipped, failed };
}

export async function migrateLegacyOrderImagesToR2Admin(
  onProgress?: (done: number, total: number, orderCode: string) => void
): Promise<{ migrated: number; skipped: number; failed: number }> {
  const currentUser = auth.currentUser;
  if (!currentUser?.emailVerified) throw new Error('يجب تسجيل الدخول ببريد إدارة موثّق.');
  const snapshot = await getDocs(collection(db, 'orders'));
  const candidates = snapshot.docs.filter((item) => {
    const data = item.data();
    return (typeof data.designImageData === 'string' && data.designImageData.startsWith('data:image/') && !data.designImageKey) ||
      (typeof data.paymentReceiptData === 'string' && data.paymentReceiptData.startsWith('data:image/') && !data.paymentReceiptKey);
  });
  let migrated = 0;
  let skipped = 0;
  let failed = 0;
  for (let index = 0; index < candidates.length; index += 1) {
    const item = candidates[index];
    const data = item.data();
    let changed = false;
    try {
      if (typeof data.designImageData === 'string' && data.designImageData.startsWith('data:image/') && !data.designImageKey) {
        const key = await uploadPrivateImageToR2(data.designImageData, 'order-design');
        await updateDoc(doc(db, 'orders', item.id), {
          designImageKey: key,
          designImageData: '',
          updatedAt: serverTimestamp(),
        });
        changed = true;
      }
      if (typeof data.paymentReceiptData === 'string' && data.paymentReceiptData.startsWith('data:image/') && !data.paymentReceiptKey) {
        const key = await uploadPrivateImageToR2(data.paymentReceiptData, 'order-receipt');
        await updateDoc(doc(db, 'orders', item.id), {
          paymentReceiptKey: key,
          paymentReceiptData: '',
          updatedAt: serverTimestamp(),
        });
        changed = true;
      }
      if (changed) migrated += 1;
      else skipped += 1;
    } catch (error) {
      failed += 1;
      console.error('Order attachment migration failed:', item.id, error);
    }
    onProgress?.(index + 1, candidates.length, String(data.orderCode || item.id));
  }
  return { migrated, skipped, failed };
}

function sanitizeImageDataUrl(raw?: string): string {
  if (!raw) return '';
  if (raw.length > 320_000) return '';
  if (
    raw.startsWith('data:image/jpeg;base64,') ||
    raw.startsWith('data:image/png;base64,') ||
    raw.startsWith('data:image/webp;base64,')
  ) {
    return raw;
  }
  return '';
}

export interface CreateOrderInput {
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
  discountAmount?: number;
  shippingZoneId?: string;
  shippingFee?: number;
  paymentMethodId: string;
  paymentMethodName: string;
  paymentType: PaymentMethodType;
  paymentReference: string;
  designImageData?: string;
  designImageName?: string;
  paymentReceiptData?: string;
  paymentReceiptName?: string;
  notes: string;
}

export async function submitOrder(
  input: CreateOrderInput
): Promise<{ id: string; orderCode: string }> {
  const customerName = trimTo(input.customerName, LIMITS.CUSTOMER_NAME_MAX);
  const customerPhone = trimTo(input.customerPhone, LIMITS.CUSTOMER_PHONE_MAX);
  const productId = ID_PATTERN.test(input.productId)
    ? input.productId.slice(0, LIMITS.ID_MAX)
    : 'custom-order';
  const paymentMethodId = ID_PATTERN.test(input.paymentMethodId)
    ? input.paymentMethodId.slice(0, LIMITS.ID_MAX)
    : 'cod';
  const paymentReference = trimTo(input.paymentReference, LIMITS.PAY_REF_MAX);
  const designImageData = sanitizeImageDataUrl(input.designImageData);
  const paymentReceiptData =
    input.paymentType === 'cod'
      ? ''
      : sanitizeImageDataUrl(input.paymentReceiptData);
  const designImageName = designImageData
    ? trimTo(input.designImageName || 'design-image', 120)
    : '';
  const paymentReceiptName = paymentReceiptData
    ? trimTo(input.paymentReceiptName || 'payment-receipt', 120)
    : '';

  if (customerName.length < 2) {
    throw new Error('يرجى إدخال الاسم بالكامل.');
  }
  const normalizedPhone = normalizeEgyptPhone(customerPhone);
  if (normalizedPhone.length < 8) {
    throw new Error('يرجى إدخال رقم هاتف أو واتساب صحيح.');
  }

  const quantityCount = Math.round(
    clampNum(input.quantityCount, 1, LIMITS.QTY_MAX)
  );
  const unitPrice = clampNum(input.unitPrice, 0, LIMITS.PRICE_MAX);
  const shippingFee = clampNum(input.shippingFee ?? 0, 0, 100000);
  const shippingZoneId =
    input.shippingZoneId && ID_PATTERN.test(input.shippingZoneId)
      ? input.shippingZoneId.slice(0, LIMITS.ID_MAX)
      : '';
  const subtotalBeforeDiscount = unitPrice > 0 ? unitPrice * quantityCount : 0;
  const safeDiscount = clampNum(
    input.discountAmount ?? 0,
    0,
    subtotalBeforeDiscount
  );
  const estimatedTotal = clampNum(
    subtotalBeforeDiscount > 0
      ? Math.max(0, subtotalBeforeDiscount - safeDiscount) + shippingFee
      : 0,
    0,
    LIMITS.PRICE_MAX
  );

  const generatedCode = generateOrderCode();
  const orderCode = ORDER_CODE_PATTERN.test(generatedCode)
    ? generatedCode
    : 'JK-10001';
  const orderId = `ord-${Date.now().toString(36)}-${Math.floor(1000 + Math.random() * 8999)}`;
  const paymentStatus: PaymentStatus =
    input.paymentType !== 'cod' &&
    (paymentReference.length > 0 || paymentReceiptData.length > 0)
      ? 'pending_review'
      : 'unpaid';

  const path = `orders/${orderId}`;
  try {
    const [designImageKey, paymentReceiptKey] = await Promise.all([
      designImageData
        ? uploadPrivateImageToR2(designImageData, 'order-design')
        : Promise.resolve(''),
      paymentReceiptData
        ? uploadPrivateImageToR2(paymentReceiptData, 'order-receipt')
        : Promise.resolve(''),
    ]);
    const phoneHash = await hashPhoneForTracking(customerPhone);
    const productName = trimTo(input.productName, LIMITS.NAME_MAX);
    const variantLabel = trimTo(input.variantLabel, LIMITS.VARIANT_MAX);
    const quantityTier = trimTo(input.quantityTier, LIMITS.QTY_TIER_MAX);
    const paymentMethodName = trimTo(
      input.paymentMethodName,
      LIMITS.METHOD_NAME_MAX
    );

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), {
      orderCode,
      customerName,
      customerPhone,
      governorate: trimTo(input.governorate, LIMITS.GOVERNORATE_MAX),
      address: trimTo(input.address, LIMITS.ADDRESS_MAX),
      productId,
      productName,
      variantLabel,
      quantityTier,
      quantityCount,
      unitPrice,
      estimatedTotal,
      shippingZoneId,
      shippingFee,
      paymentMethodId,
      paymentMethodName,
      paymentStatus,
      paymentReference,
      designImageData: '',
      designImageKey,
      designImageName,
      paymentReceiptData: '',
      paymentReceiptKey,
      paymentReceiptName,
      notes: trimTo(input.notes, LIMITS.NOTES_MAX),
      adminNote: '',
      status: 'new' satisfies OrderStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (phoneHash.length === 64) {
      batch.set(doc(db, 'orderTracking', orderCode), {
        orderCode,
        phoneHash,
        productName,
        variantLabel,
        quantityTier,
        quantityCount,
        estimatedTotal,
        shippingFee,
        paymentMethodName,
        paymentStatus,
        status: 'new' satisfies OrderStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { id: orderId, orderCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function trackOrderByCode(
  rawCode: string
): Promise<OrderTrackingRecord | null> {
  const code = sanitizeOrderCodeInput(rawCode);
  if (!ORDER_CODE_PATTERN.test(code)) {
    throw new Error('رقم الطلب غير صحيح. تأكد من كتابته مثل: JK-123456');
  }
  try {
    const snap = await getDoc(doc(db, 'orderTracking', code));
    if (!snap.exists()) return null;
    return snap.data() as OrderTrackingRecord;
  } catch (error) {
    console.error('Order code tracking failed:', error);
    throw new Error('تعذّر البحث عن الطلب حاليًا. يرجى المحاولة مرة أخرى.');
  }
}

export async function trackOrdersByPhone(
  rawPhone: string
): Promise<OrderTrackingRecord[]> {
  const phoneHash = await hashPhoneForTracking(rawPhone);
  if (!phoneHash) {
    throw new Error('يرجى إدخال رقم هاتف أو واتساب صحيح.');
  }
  try {
    const q = query(
      collection(db, 'orderTracking'),
      where('phoneHash', '==', phoneHash),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as OrderTrackingRecord)
      .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    console.error('Phone tracking failed:', error);
    throw new Error('تعذّر البحث برقم الهاتف حاليًا. يرجى المحاولة مرة أخرى.');
  }
}

export async function verifyReceiptWithAi(payload: {
  imageDataUrl: string;
  orderCode: string;
  paymentMethodName: string;
  expectedAccount: string;
  expectedAmount: number;
  paymentReference: string;
}): Promise<ReceiptVerificationResult> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة أولًا.');
  }
  const idToken = await currentUser.getIdToken();
  const res = await fetch('/api/verify-receipt', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    result?: ReceiptVerificationResult;
  };
  if (!res.ok || !data.result) {
    throw new Error(
      data.error || 'تعذّر فحص الإيصال بالذكاء الاصطناعي حاليًا.'
    );
  }
  return data.result;
}

// ---- Admin Operations ----

export async function fetchAllProductsAdmin(): Promise<FirestoreProductDoc[]> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
      .filter((d) => !isInternalProductDoc(d))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface AdminProductsBundle {
  products: FirestoreProductDoc[];
  promos: PromoBannerRecord[];
  publishedReviews: CustomerReviewRecord[];
}

export async function fetchAllProductsBundleAdmin(): Promise<AdminProductsBundle> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const docs = snap.docs.map((d) => ({
      ...(d.data() as FirestoreProductDoc),
      id: d.id,
    }));
    return {
      products: docs
        .filter((d) => !isInternalProductDoc(d))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      promos: docs
        .filter((d) => isPromoBannerDoc(d))
        .map((d) => promoDocToBanner(d))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      publishedReviews: docs
        .filter((d) => d.category === CUSTOMER_REVIEW_CATEGORY)
        .map(reviewDocToRecord)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveProductInput {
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
  isNew: boolean;
}

export async function saveProductAdmin(input: SaveProductInput): Promise<void> {
  const safeId = input.id.slice(0, LIMITS.ID_MAX);
  if (!ID_PATTERN.test(safeId)) {
    throw new Error('معرّف المنتج يجب أن يحتوي على حروف إنجليزية وأرقام فقط.');
  }
  const cleanOptions = input.optionLabels
    .map((s) => trimTo(s, LIMITS.VARIANT_MAX))
    .filter(Boolean)
    .slice(0, LIMITS.ARRAY_MAX);
  const cleanSpecs = input.specs
    .map((s) => trimTo(s, LIMITS.DETAILS_MAX))
    .filter(Boolean)
    .slice(0, LIMITS.ARRAY_MAX);

  const rawImageUrl = input.imageUrl.trim();
  const safeProductImage = isSafeImageDataUrl(rawImageUrl)
    ? await uploadImageToR2(rawImageUrl, 'product')
    : trimTo(rawImageUrl, LIMITS.IMAGE_URL_MAX);

  const payload = {
    name: trimTo(input.name, LIMITS.NAME_MAX),
    details: trimTo(input.details, LIMITS.DETAILS_MAX),
    summary: trimTo(input.summary, LIMITS.SUMMARY_MAX),
    price: clampNum(input.price, 0, LIMITS.PRICE_MAX),
    priceLabel: trimTo(input.priceLabel, LIMITS.PRICE_LABEL_MAX),
    imageUrl: safeProductImage,
    category: trimTo(input.category, LIMITS.CATEGORY_MAX),
    optionLabels: cleanOptions,
    specs: cleanSpecs,
    active: Boolean(input.active),
    sortOrder: Math.round(clampNum(input.sortOrder, 0, 10000)),
    updatedAt: serverTimestamp(),
  };

  const path = `products/${safeId}`;
  try {
    if (input.isNew) {
      await setDoc(doc(db, 'products', safeId), {
        id: safeId,
        ...payload,
      });
    } else {
      await updateDoc(doc(db, 'products', safeId), payload);
    }
    void logAuditEvent(
      input.isNew ? 'إضافة منتج' : 'تعديل منتج',
      safeId,
      `${payload.name} — السعر: ${payload.price} ج.م`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      input.isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
    void logAuditEvent('حذف منتج', productId, `تم حذف المنتج (${productId})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultProductsAdmin(): Promise<number> {
  const path = 'products';
  try {
    const existing = await getDocs(query(collection(db, path), limit(100)));
    const existingIds = new Set(existing.docs.map((d) => d.id));
    const missing = PRODUCTS.filter((p) => !existingIds.has(p.id));
    if (missing.length === 0) return 0;

    // Batch in chunks <= 10 docs to keep quota tidy & atomic
    let created = 0;
    for (let i = 0; i < missing.length; i += 10) {
      const batch = writeBatch(db);
      const chunk = missing.slice(i, i + 10);
      chunk.forEach((p, idx) => {
        batch.set(doc(db, 'products', p.id), {
          id: p.id,
          name: trimTo(p.name, LIMITS.NAME_MAX),
          details: trimTo(p.details ?? '', LIMITS.DETAILS_MAX),
          summary: trimTo(p.summary, LIMITS.SUMMARY_MAX),
          price: 0,
          priceLabel: '',
          imageUrl: trimTo(p.image, LIMITS.IMAGE_URL_MAX),
          category: 'منتجات الجوكر برنت',
          optionLabels: p.options
            .map((o) => trimTo(o.label, LIMITS.VARIANT_MAX))
            .slice(0, LIMITS.ARRAY_MAX),
          specs: p.specs
            .map((s) => trimTo(s, LIMITS.DETAILS_MAX))
            .slice(0, LIMITS.ARRAY_MAX),
          active: true,
          sortOrder: PRODUCTS.findIndex((item) => item.id === p.id) + 1 || idx + 1,
          updatedAt: serverTimestamp(),
        });
        created += 1;
      });
      await batch.commit();
    }
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllPaymentMethodsAdmin(): Promise<
  PaymentMethodRecord[]
> {
  const path = 'paymentMethods';
  try {
    const snap = await getDocs(query(collection(db, path), limit(30)));
    return snap.docs
      .map((d) => ({ ...(d.data() as PaymentMethodRecord), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePaymentMethodAdmin(
  method: Omit<PaymentMethodRecord, 'updatedAt'> & { isNew: boolean }
): Promise<void> {
  const safeId = method.id.slice(0, LIMITS.ID_MAX);
  if (!ID_PATTERN.test(safeId)) {
    throw new Error('معرّف طريقة الدفع غير صالح.');
  }
  const payload = {
    name: trimTo(method.name, LIMITS.METHOD_NAME_MAX),
    type: method.type,
    accountDetails: trimTo(method.accountDetails, LIMITS.ACCOUNT_DETAILS_MAX),
    instructions: trimTo(method.instructions, LIMITS.INSTRUCTIONS_MAX),
    active: Boolean(method.active),
    sortOrder: Math.round(clampNum(method.sortOrder, 0, 1000)),
    updatedAt: serverTimestamp(),
  };

  const path = `paymentMethods/${safeId}`;
  try {
    if (method.isNew) {
      await setDoc(doc(db, 'paymentMethods', safeId), {
        id: safeId,
        ...payload,
      });
    } else {
      await updateDoc(doc(db, 'paymentMethods', safeId), payload);
    }
    void logAuditEvent(
      method.isNew ? 'إضافة طريقة دفع' : 'تعديل طريقة دفع',
      safeId,
      `${payload.name} (${payload.active ? 'مفعّلة' : 'موقوفة'})`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      method.isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deletePaymentMethodAdmin(id: string): Promise<void> {
  const path = `paymentMethods/${id}`;
  try {
    await deleteDoc(doc(db, 'paymentMethods', id));
    void logAuditEvent('حذف طريقة دفع', id, `تم حذف طريقة الدفع (${id})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultPaymentMethodsAdmin(): Promise<number> {
  const path = 'paymentMethods';
  try {
    const existing = await getDocs(query(collection(db, path), limit(30)));
    const existingIds = new Set(existing.docs.map((d) => d.id));
    const missing = DEFAULT_PAYMENT_METHODS.filter((m) => !existingIds.has(m.id));
    if (missing.length === 0) return 0;

    const batch = writeBatch(db);
    for (const m of missing) {
      batch.set(doc(db, 'paymentMethods', m.id), {
        ...m,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeOrdersAdmin(
  onData: (orders: OrderRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return () => {};
  }
  const path = 'orders';
  const liveQuery = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    liveQuery,
    (snap) => {
      const list = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<OrderRecord, 'id'>),
          id: d.id,
        }))
        .filter((item) => !isReviewOrderDoc(item));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeOrdersAndReviewsAdmin(
  onData: (payload: { orders: OrderRecord[]; reviewSubmissions: OrderRecord[] }) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return () => {};
  }
  const path = 'orders';
  const liveQuery = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    liveQuery,
    (snap) => {
      const orders: OrderRecord[] = [];
      const reviewSubmissions: OrderRecord[] = [];
      for (const d of snap.docs) {
        const record: OrderRecord = {
          ...(d.data() as Omit<OrderRecord, 'id'>),
          id: d.id,
        };
        if (isReviewOrderDoc(record)) {
          reviewSubmissions.push(record);
        } else {
          orders.push(record);
        }
      }
      onData({ orders, reviewSubmissions });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateOrderAdmin(
  orderId: string,
  patch: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    adminNote: string;
    unitPrice: number;
    estimatedTotal: number;
    shippingFee?: number;
    orderCost?: number;
  },
  trackingOrder?: OrderRecord
): Promise<void> {
  const path = `orders/${orderId}`;
  const cleanUnitPrice = clampNum(patch.unitPrice, 0, LIMITS.PRICE_MAX);
  const cleanTotal = clampNum(patch.estimatedTotal, 0, LIMITS.PRICE_MAX);
  const cleanShipping = clampNum(
    patch.shippingFee ?? trackingOrder?.shippingFee ?? 0,
    0,
    100000
  );
  const cleanCost = clampNum(
    patch.orderCost ?? trackingOrder?.orderCost ?? 0,
    0,
    LIMITS.PRICE_MAX
  );

  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: patch.status,
      paymentStatus: patch.paymentStatus,
      adminNote: trimTo(patch.adminNote, LIMITS.ADMIN_NOTE_MAX),
      unitPrice: cleanUnitPrice,
      estimatedTotal: cleanTotal,
      shippingFee: cleanShipping,
      orderCost: cleanCost,
      updatedAt: serverTimestamp(),
    });

    if (trackingOrder && ORDER_CODE_PATTERN.test(trackingOrder.orderCode)) {
      const trackRef = doc(db, 'orderTracking', trackingOrder.orderCode);
      try {
        await updateDoc(trackRef, {
          status: patch.status,
          paymentStatus: patch.paymentStatus,
          estimatedTotal: cleanTotal,
          shippingFee: cleanShipping,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Older orders placed before tracking existed may not have a projection doc yet
        const phoneHash = await hashPhoneForTracking(
          trackingOrder.customerPhone
        );
        if (phoneHash.length === 64) {
          await setDoc(trackRef, {
            orderCode: trackingOrder.orderCode,
            phoneHash,
            productName: trimTo(trackingOrder.productName, LIMITS.NAME_MAX),
            variantLabel: trimTo(trackingOrder.variantLabel, LIMITS.VARIANT_MAX),
            quantityTier: trimTo(trackingOrder.quantityTier, LIMITS.QTY_TIER_MAX),
            quantityCount: Math.round(
              clampNum(trackingOrder.quantityCount, 1, LIMITS.QTY_MAX)
            ),
            estimatedTotal: cleanTotal,
            shippingFee: cleanShipping,
            paymentMethodName: trimTo(
              trackingOrder.paymentMethodName,
              LIMITS.METHOD_NAME_MAX
            ),
            paymentStatus: patch.paymentStatus,
            status: patch.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {
            // Keep admin order update successful even if legacy projection fails rule check
          });
        }
      }
    }
    void logAuditEvent(
      'تحديث طلب',
      trackingOrder?.orderCode || orderId,
      `الحالة: ${patch.status} | الدفع: ${patch.paymentStatus} | الإجمالي: ${cleanTotal} ج.م`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderAdmin(
  orderId: string,
  orderCode?: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
    if (orderCode && ORDER_CODE_PATTERN.test(orderCode)) {
      await deleteDoc(doc(db, 'orderTracking', orderCode)).catch(() => {});
    }
    void logAuditEvent(
      'حذف طلب',
      orderCode || orderId,
      `تم حذف الطلب (${orderCode || orderId})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncMissingOrderTrackingAdmin(
  orders: OrderRecord[]
): Promise<number> {
  let created = 0;
  for (const ord of orders) {
    const cleanCode = sanitizeOrderCodeInput(ord.orderCode || '');
    if (!ORDER_CODE_PATTERN.test(cleanCode)) continue;
    try {
      const trackRef = doc(db, 'orderTracking', cleanCode);
      const snap = await getDoc(trackRef);
      if (snap.exists()) continue;

      const phoneHash = await hashPhoneForTracking(ord.customerPhone || '');
      if (phoneHash.length !== 64) continue;

      await setDoc(trackRef, {
        orderCode: cleanCode,
        phoneHash,
        productName: trimTo(ord.productName || 'طلب طباعة', LIMITS.NAME_MAX),
        variantLabel: trimTo(ord.variantLabel || '', LIMITS.VARIANT_MAX),
        quantityTier: trimTo(ord.quantityTier || '', LIMITS.QTY_TIER_MAX),
        quantityCount: Math.round(
          clampNum(ord.quantityCount || 1, 1, LIMITS.QTY_MAX)
        ),
        estimatedTotal: clampNum(ord.estimatedTotal || 0, 0, LIMITS.PRICE_MAX),
        paymentMethodName: trimTo(
          ord.paymentMethodName || 'غير محدد',
          LIMITS.METHOD_NAME_MAX
        ),
        paymentStatus: ord.paymentStatus || 'unpaid',
        status: ord.status || 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    } catch {
      // Continue syncing remaining orders even if a single record is skipped
    }
  }
  return created;
}

// ---- Self-Service Admin Management ----

export async function fetchAdminEmails(): Promise<AdminEmailRecord[]> {
  const path = 'adminEmails';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({
      ...(d.data() as AdminEmailRecord),
      email: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmail(
  rawEmail: string,
  rawLabel: string
): Promise<void> {
  const emailLower = rawEmail.trim().toLowerCase();
  if (!EMAIL_KEY_PATTERN.test(emailLower)) {
    throw new Error('يرجى إدخال بريد جوجل إلكتروني صحيح.');
  }
  const actor = auth.currentUser?.email?.toLowerCase() || BOOTSTRAPPED_ADMIN_EMAIL;
  const path = `adminEmails/${emailLower}`;
  try {
    await setDoc(doc(db, 'adminEmails', emailLower), {
      email: emailLower,
      label: trimTo(rawLabel || 'مشرف متجر', 80),
      addedBy: trimTo(actor, 160),
      createdAt: serverTimestamp(),
    });
    void logAuditEvent('إضافة مشرف', emailLower, `الصفة: ${trimTo(rawLabel || 'مشرف متجر', 80)}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminEmail(rawEmail: string): Promise<void> {
  const emailLower = rawEmail.trim().toLowerCase();
  const path = `adminEmails/${emailLower}`;
  try {
    await deleteDoc(doc(db, 'adminEmails', emailLower));
    void logAuditEvent('حذف مشرف', emailLower, `تمت إزالة صلاحية الأدمن لـ ${emailLower}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBootstrapOwnerEnabled(): Promise<boolean> {
  const path = 'storeConfig/security';
  try {
    const snap = await getDoc(doc(db, 'storeConfig', 'security'));
    if (!snap.exists()) return true;
    return snap.data()?.allowBootstrapOwner !== false;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function setBootstrapOwnerEnabled(
  enabled: boolean
): Promise<void> {
  const actor = auth.currentUser?.email?.toLowerCase() || '';
  const path = 'storeConfig/security';
  try {
    await setDoc(doc(db, 'storeConfig', 'security'), {
      allowBootstrapOwner: Boolean(enabled),
      updatedBy: trimTo(actor, 160),
      updatedAt: serverTimestamp(),
    });
    void logAuditEvent(
      enabled ? 'تفعيل الحساب المبدئي' : 'إيقاف الحساب المبدئي',
      'storeConfig/security',
      enabled ? 'تم تفعيل دخول الحساب المبدئي' : 'تم إيقاف دخول الحساب المبدئي'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Shipping Zones (Public Read Active, Admin/Dev Write) ----

export async function fetchPublicShippingZones(): Promise<ShippingZoneRecord[]> {
  try {
    const q = query(
      collection(db, 'shippingZones'),
      where('active', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_SHIPPING_ZONES.filter((z) => z.active);
    }
    return snap.docs
      .map((d) => ({ ...(d.data() as ShippingZoneRecord), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return DEFAULT_SHIPPING_ZONES.filter((z) => z.active);
  }
}

export function subscribePublicShippingZones(
  onData: (zones: ShippingZoneRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'shippingZones'),
    where('active', '==', true),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(DEFAULT_SHIPPING_ZONES.filter((z) => z.active));
        return;
      }
      const list = snap.docs
        .map((d) => ({ ...(d.data() as ShippingZoneRecord), id: d.id }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    () => {
      onData(DEFAULT_SHIPPING_ZONES.filter((z) => z.active));
    }
  );
}

export async function fetchAllShippingZonesAdmin(): Promise<ShippingZoneRecord[]> {
  const path = 'shippingZones';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs
      .map((d) => ({ ...(d.data() as ShippingZoneRecord), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveShippingZoneAdmin(
  zone: Omit<ShippingZoneRecord, 'updatedAt'> & { isNew: boolean }
): Promise<void> {
  const safeId = zone.id.slice(0, LIMITS.ID_MAX);
  if (!ID_PATTERN.test(safeId)) {
    throw new Error('معرّف منطقة الشحن غير صالح.');
  }
  const payload = {
    name: trimTo(zone.name, 80),
    fee: clampNum(zone.fee, 0, 100000),
    estimatedDays: trimTo(zone.estimatedDays, 60),
    active: Boolean(zone.active),
    sortOrder: Math.round(clampNum(zone.sortOrder, 0, 1000)),
    updatedAt: serverTimestamp(),
  };
  const path = `shippingZones/${safeId}`;
  try {
    if (zone.isNew) {
      await setDoc(doc(db, 'shippingZones', safeId), { id: safeId, ...payload });
    } else {
      await updateDoc(doc(db, 'shippingZones', safeId), payload);
    }
    void logAuditEvent(
      zone.isNew ? 'إضافة منطقة شحن' : 'تعديل سعر شحن',
      safeId,
      `${payload.name} — ${payload.fee} ج.م`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      zone.isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteShippingZoneAdmin(zoneId: string): Promise<void> {
  const path = `shippingZones/${zoneId}`;
  try {
    await deleteDoc(doc(db, 'shippingZones', zoneId));
    void logAuditEvent('حذف منطقة شحن', zoneId, `تم حذف منطقة الشحن (${zoneId})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultShippingZonesAdmin(): Promise<number> {
  const path = 'shippingZones';
  try {
    const existing = await getDocs(query(collection(db, path), limit(50)));
    const existingIds = new Set(existing.docs.map((d) => d.id));
    const missing = DEFAULT_SHIPPING_ZONES.filter((z) => !existingIds.has(z.id));
    if (missing.length === 0) return 0;

    const batch = writeBatch(db);
    for (const z of missing) {
      batch.set(doc(db, 'shippingZones', z.id), {
        ...z,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Private Product Cost Prices (Admin/Dev Only) ----

export async function fetchAllProductCostsAdmin(): Promise<Record<string, number>> {
  const path = 'productCosts';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    const map: Record<string, number> = {};
    for (const d of snap.docs) {
      const data = d.data() as ProductCostRecord;
      map[d.id] = clampNum(Number(data.unitCost) || 0, 0, LIMITS.PRICE_MAX);
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductCostAdmin(
  productId: string,
  unitCost: number
): Promise<void> {
  const safeId = productId.slice(0, LIMITS.ID_MAX);
  if (!ID_PATTERN.test(safeId)) return;
  const path = `productCosts/${safeId}`;
  const cleanCost = clampNum(unitCost, 0, LIMITS.PRICE_MAX);
  try {
    await setDoc(doc(db, 'productCosts', safeId), {
      productId: safeId,
      unitCost: cleanCost,
      updatedAt: serverTimestamp(),
    });
    void logAuditEvent('تعديل تكلفة منتج', safeId, `التكلفة السرية: ${cleanCost} ج.م`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Immutable Activity Audit Logs ----

export async function logAuditEvent(
  action: string,
  target: string,
  details: string,
  actorRole: 'developer' | 'admin' = 'admin'
): Promise<void> {
  const email = auth.currentUser?.email?.trim().toLowerCase();
  if (!email) return;
  const logId = `log-${Date.now().toString(36)}-${Math.floor(1000 + Math.random() * 8999)}`;
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      action: trimTo(action || 'عملية', 60),
      target: trimTo(target || '', 120),
      details: trimTo(details || '', 300),
      actorEmail: trimTo(email, 160),
      actorRole,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal: never block core operations if audit write fails
  }
}

export async function fetchAuditLogsDeveloper(
  maxItems = 100
): Promise<AuditLogRecord[]> {
  const path = 'auditLogs';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(Math.max(1, Math.min(200, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AuditLogRecord, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---- Developer Site Config & Maintenance Mode ----

export function normalizeSiteConfig(raw?: Partial<SiteConfig> | null): SiteConfig {
  if (!raw) return DEFAULT_SITE_CONFIG;
  return {
    brandName: raw.brandName?.trim() || DEFAULT_SITE_CONFIG.brandName,
    whatsappLocal: raw.whatsappLocal?.trim() || DEFAULT_SITE_CONFIG.whatsappLocal,
    facebookUrl: raw.facebookUrl?.trim() ?? DEFAULT_SITE_CONFIG.facebookUrl,
    mapsUrl: raw.mapsUrl?.trim() ?? DEFAULT_SITE_CONFIG.mapsUrl,
    address: raw.address?.trim() || DEFAULT_SITE_CONFIG.address,
    domain: raw.domain?.trim() || DEFAULT_SITE_CONFIG.domain,
    maintenanceMode: Boolean(raw.maintenanceMode),
    maintenanceMessage:
      raw.maintenanceMessage?.trim() || DEFAULT_SITE_CONFIG.maintenanceMessage,
    maintenanceReturnNote:
      raw.maintenanceReturnNote?.trim() ??
      DEFAULT_SITE_CONFIG.maintenanceReturnNote,
    ordersPaused: Boolean(raw.ordersPaused),
    ordersPausedMessage:
      raw.ordersPausedMessage?.trim() || DEFAULT_SITE_CONFIG.ordersPausedMessage,
    announcementEnabled: Boolean(raw.announcementEnabled),
    announcementText: raw.announcementText?.trim() ?? '',
    announcementTone:
      raw.announcementTone === 'emerald' ||
      raw.announcementTone === 'rose' ||
      raw.announcementTone === 'sky'
        ? raw.announcementTone
        : 'orange',
    announcementUrl:
      typeof raw.announcementUrl === 'string'
        ? raw.announcementUrl.trim()
        : DEFAULT_SITE_CONFIG.announcementUrl,
    subscriptionExpiresAt:
      typeof raw.subscriptionExpiresAt === 'string'
        ? raw.subscriptionExpiresAt.trim()
        : DEFAULT_SITE_CONFIG.subscriptionExpiresAt,
    subscriptionPlan:
      raw.subscriptionPlan?.trim() || DEFAULT_SITE_CONFIG.subscriptionPlan,
    subscriptionAutoLock: Boolean(raw.subscriptionAutoLock),
    subscriptionWarnDays:
      typeof raw.subscriptionWarnDays === 'number' &&
      Number.isFinite(raw.subscriptionWarnDays)
        ? Math.round(clampNum(raw.subscriptionWarnDays, 0, 90))
        : DEFAULT_SITE_CONFIG.subscriptionWarnDays,
    supportWhatsApp:
      typeof raw.supportWhatsApp === 'string'
        ? raw.supportWhatsApp.trim()
        : DEFAULT_SITE_CONFIG.supportWhatsApp,
    supportLabel:
      raw.supportLabel?.trim() || DEFAULT_SITE_CONFIG.supportLabel,
    featureDirectOrder: raw.featureDirectOrder !== false,
    featureOrderTracking: raw.featureOrderTracking !== false,
    featureAiReceiptCheck: raw.featureAiReceiptCheck !== false,
    featureShipping: raw.featureShipping !== false,
    featureProfits: raw.featureProfits !== false,
    showIntroAnimation: raw.showIntroAnimation !== false,
    showFloatingWhatsApp: raw.showFloatingWhatsApp !== false,
    showPrices: raw.showPrices !== false,
    showMarqueeStrip: raw.showMarqueeStrip !== false,
    showWorkshopBanner: raw.showWorkshopBanner !== false,
    showSafetyVests: raw.showSafetyVests !== false,
    showStamps: raw.showStamps !== false,
    showWhyUs: raw.showWhyUs !== false,
    showBrandShowcase: raw.showBrandShowcase !== false,
    updatedBy: raw.updatedBy,
    updatedAt: raw.updatedAt,
  };
}

export function subscribePublicSiteConfig(
  onData: (config: SiteConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'storeConfig', 'site'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SITE_CONFIG);
        return;
      }
      onData(normalizeSiteConfig(snap.data() as Partial<SiteConfig>));
    },
    () => {
      onData(DEFAULT_SITE_CONFIG);
    }
  );
}

export async function saveSiteConfigDeveloper(
  config: SiteConfig,
  auditNote?: string
): Promise<{ usedLegacyFallback: boolean }> {
  const actor = auth.currentUser?.email?.toLowerCase() || BOOTSTRAPPED_ADMIN_EMAIL;
  const path = 'storeConfig/site';
  const rawExpiry = (config.subscriptionExpiresAt || '').trim();
  const safeExpiry = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry) ? rawExpiry : '';
  const safeAnnouncementTone =
    config.announcementTone === 'emerald' ||
    config.announcementTone === 'rose' ||
    config.announcementTone === 'sky'
      ? config.announcementTone
      : 'orange';
  const rawAnnouncementUrl = trimTo(config.announcementUrl || '', 300);
  const safeAnnouncementUrl =
    rawAnnouncementUrl === '' ||
    rawAnnouncementUrl.startsWith('/') ||
    rawAnnouncementUrl.startsWith('https://') ||
    rawAnnouncementUrl.startsWith('http://')
      ? rawAnnouncementUrl
      : '';

  const corePayload = {
    brandName: trimTo(config.brandName || DEFAULT_SITE_CONFIG.brandName, 80),
    whatsappLocal: trimTo(config.whatsappLocal, 30),
    facebookUrl: trimTo(config.facebookUrl, 300),
    mapsUrl: trimTo(config.mapsUrl, 300),
    address: trimTo(config.address, 240),
    domain: trimTo(config.domain, 160),
    maintenanceMode: Boolean(config.maintenanceMode),
    maintenanceMessage: trimTo(config.maintenanceMessage, 400),
    maintenanceReturnNote: trimTo(config.maintenanceReturnNote, 160),
    ordersPaused: Boolean(config.ordersPaused),
    ordersPausedMessage: trimTo(config.ordersPausedMessage, 300),
    announcementEnabled: Boolean(config.announcementEnabled),
    announcementText: trimTo(config.announcementText, 220),
    subscriptionExpiresAt: safeExpiry,
    subscriptionPlan: trimTo(config.subscriptionPlan || DEFAULT_SITE_CONFIG.subscriptionPlan, 80),
    subscriptionAutoLock: Boolean(config.subscriptionAutoLock),
    subscriptionWarnDays: Math.round(clampNum(Number(config.subscriptionWarnDays) || 7, 0, 90)),
    supportWhatsApp: trimTo(config.supportWhatsApp || '', 30),
    supportLabel: trimTo(config.supportLabel || DEFAULT_SITE_CONFIG.supportLabel, 60),
    featureDirectOrder: config.featureDirectOrder !== false,
    featureOrderTracking: config.featureOrderTracking !== false,
    featureAiReceiptCheck: config.featureAiReceiptCheck !== false,
    featureShipping: config.featureShipping !== false,
    featureProfits: config.featureProfits !== false,
    updatedBy: trimTo(actor, 160),
    updatedAt: serverTimestamp(),
  };

  const fullPayload = {
    ...corePayload,
    announcementTone: safeAnnouncementTone,
    announcementUrl: safeAnnouncementUrl,
    showIntroAnimation: config.showIntroAnimation !== false,
    showFloatingWhatsApp: config.showFloatingWhatsApp !== false,
    showPrices: config.showPrices !== false,
    showMarqueeStrip: config.showMarqueeStrip !== false,
    showWorkshopBanner: config.showWorkshopBanner !== false,
    showSafetyVests: config.showSafetyVests !== false,
    showStamps: config.showStamps !== false,
    showWhyUs: config.showWhyUs !== false,
    showBrandShowcase: config.showBrandShowcase !== false,
  };

  try {
    let usedLegacyFallback = false;
    try {
      await setDoc(doc(db, 'storeConfig', 'site'), fullPayload);
    } catch (firstErr) {
      const code =
        firstErr && typeof firstErr === 'object' && 'code' in firstErr
          ? String(firstErr.code)
          : '';
      const msg = firstErr instanceof Error ? firstErr.message : '';
      if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
        await setDoc(doc(db, 'storeConfig', 'site'), corePayload);
        usedLegacyFallback = true;
      } else {
        throw firstErr;
      }
    }
    // Mirror brandName to the shared override doc so developer edits always win immediately
    await saveBrandOverrideAdmin(corePayload.brandName).catch(() => {});
    void logAuditEvent(
      'تحديث إعدادات الموقع',
      'storeConfig/site',
      auditNote ||
        `الصيانة: ${config.maintenanceMode ? 'مفعّلة' : 'مغلقة'} | الاشتراك: ${safeExpiry || 'مفتوح'}`,
      'developer'
    );
    return { usedLegacyFallback };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Full JSON Backup & Safe Restore (Developer Only) ----

export async function exportFullBackupDeveloper(): Promise<StoreBackupPayload> {
  const [siteSnap, products, productCosts, paymentMethods, shippingZones, ordersSnap] =
    await Promise.all([
      getDoc(doc(db, 'storeConfig', 'site')),
      fetchAllProductsAdmin(),
      fetchAllProductCostsAdmin(),
      fetchAllPaymentMethodsAdmin(),
      fetchAllShippingZonesAdmin(),
      getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(500))),
    ]);

  const siteConfig = siteSnap.exists()
    ? normalizeSiteConfig(siteSnap.data() as Partial<SiteConfig>)
    : DEFAULT_SITE_CONFIG;

  const orders = ordersSnap.docs.map((d) => ({
    ...(d.data() as Omit<OrderRecord, 'id'>),
    id: d.id,
  }));

  void logAuditEvent(
    'تصدير نسخة احتياطية',
    'full-backup',
    `المنتجات: ${products.length} | الشحن: ${shippingZones.length} | الدفع: ${paymentMethods.length} | الطلبات: ${orders.length}`,
    'developer'
  );

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    brandName: siteConfig.brandName,
    siteConfig,
    products,
    productCosts,
    paymentMethods,
    shippingZones,
    orders,
  };
}

export async function restoreBackupDeveloper(
  rawPayload: unknown
): Promise<{ products: number; zones: number; payments: number; costs: number }> {
  if (!rawPayload || typeof rawPayload !== 'object') {
    throw new Error('ملف النسخة الاحتياطية غير صالح.');
  }
  const payload = rawPayload as Partial<StoreBackupPayload>;
  let restoredProducts = 0;
  let restoredZones = 0;
  let restoredPayments = 0;
  let restoredCosts = 0;

  if (payload.siteConfig && typeof payload.siteConfig === 'object') {
    await saveSiteConfigDeveloper(
      normalizeSiteConfig(payload.siteConfig),
      'استعادة إعدادات الموقع من نسخة احتياطية'
    );
  }

  // Restore Products (batched <= 10 docs)
  if (Array.isArray(payload.products)) {
    const validProducts = payload.products
      .filter((p) => p && typeof p.id === 'string' && ID_PATTERN.test(p.id))
      .slice(0, 120);
    for (let i = 0; i < validProducts.length; i += 10) {
      const batch = writeBatch(db);
      for (const p of validProducts.slice(i, i + 10)) {
        const safeId = p.id.slice(0, LIMITS.ID_MAX);
        const name = trimTo(String(p.name || ''), LIMITS.NAME_MAX);
        const summary = trimTo(String(p.summary || ''), LIMITS.SUMMARY_MAX);
        if (name.length < 2 || summary.length < 4) continue;
        const rawImg = String(p.imageUrl || '').trim();
        const imagePurpose = p.category === PROMO_BANNER_CATEGORY
          ? 'banner'
          : p.category === SITE_CONTENT_CATEGORY
            ? 'section'
            : 'product';
        const safeImg = isSafeImageDataUrl(rawImg)
          ? await uploadImageToR2(rawImg, imagePurpose)
          : trimTo(rawImg, LIMITS.IMAGE_URL_MAX);
        batch.set(doc(db, 'products', safeId), {
          id: safeId,
          name,
          details: trimTo(String(p.details || ''), LIMITS.DETAILS_MAX),
          summary,
          price: clampNum(Number(p.price) || 0, 0, LIMITS.PRICE_MAX),
          priceLabel: trimTo(String(p.priceLabel || ''), LIMITS.PRICE_LABEL_MAX),
          imageUrl: safeImg,
          category: trimTo(String(p.category || 'منتجات الجوكر برنت'), LIMITS.CATEGORY_MAX),
          optionLabels: Array.isArray(p.optionLabels)
            ? p.optionLabels
                .map((s) => trimTo(String(s || ''), LIMITS.VARIANT_MAX))
                .filter(Boolean)
                .slice(0, LIMITS.ARRAY_MAX)
            : [],
          specs: Array.isArray(p.specs)
            ? p.specs
                .map((s) => trimTo(String(s || ''), LIMITS.DETAILS_MAX))
                .filter(Boolean)
                .slice(0, LIMITS.ARRAY_MAX)
            : [],
          active: p.active !== false,
          sortOrder: Math.round(clampNum(Number(p.sortOrder) || 99, 0, 10000)),
          updatedAt: serverTimestamp(),
        });
        restoredProducts += 1;
      }
      await batch.commit();
    }
  }

  // Restore Shipping Zones
  if (Array.isArray(payload.shippingZones)) {
    const validZones = payload.shippingZones
      .filter((z) => z && typeof z.id === 'string' && ID_PATTERN.test(z.id))
      .slice(0, 60);
    for (let i = 0; i < validZones.length; i += 10) {
      const batch = writeBatch(db);
      for (const z of validZones.slice(i, i + 10)) {
        const safeId = z.id.slice(0, LIMITS.ID_MAX);
        const name = trimTo(String(z.name || ''), 80);
        if (name.length < 2) continue;
        batch.set(doc(db, 'shippingZones', safeId), {
          id: safeId,
          name,
          fee: clampNum(Number(z.fee) || 0, 0, 100000),
          estimatedDays: trimTo(String(z.estimatedDays || ''), 60),
          active: z.active !== false,
          sortOrder: Math.round(clampNum(Number(z.sortOrder) || 99, 0, 1000)),
          updatedAt: serverTimestamp(),
        });
        restoredZones += 1;
      }
      await batch.commit();
    }
  }

  // Restore Payment Methods
  const allowedTypes: PaymentMethodType[] = ['wallet', 'instapay', 'bank', 'cod'];
  if (Array.isArray(payload.paymentMethods)) {
    const validMethods = payload.paymentMethods
      .filter((m) => m && typeof m.id === 'string' && ID_PATTERN.test(m.id))
      .slice(0, 30);
    for (let i = 0; i < validMethods.length; i += 10) {
      const batch = writeBatch(db);
      for (const m of validMethods.slice(i, i + 10)) {
        const safeId = m.id.slice(0, LIMITS.ID_MAX);
        const name = trimTo(String(m.name || ''), LIMITS.METHOD_NAME_MAX);
        if (name.length < 2) continue;
        const type: PaymentMethodType = allowedTypes.includes(m.type) ? m.type : 'cod';
        batch.set(doc(db, 'paymentMethods', safeId), {
          id: safeId,
          name,
          type,
          accountDetails: trimTo(String(m.accountDetails || ''), LIMITS.ACCOUNT_DETAILS_MAX),
          instructions: trimTo(String(m.instructions || ''), LIMITS.INSTRUCTIONS_MAX),
          active: Boolean(m.active),
          sortOrder: Math.round(clampNum(Number(m.sortOrder) || 99, 0, 1000)),
          updatedAt: serverTimestamp(),
        });
        restoredPayments += 1;
      }
      await batch.commit();
    }
  }

  // Restore Private Product Costs
  if (payload.productCosts && typeof payload.productCosts === 'object') {
    const entries = Object.entries(payload.productCosts)
      .filter(([pid]) => ID_PATTERN.test(pid))
      .slice(0, 150);
    for (let i = 0; i < entries.length; i += 10) {
      const batch = writeBatch(db);
      for (const [pid, rawCost] of entries.slice(i, i + 10)) {
        const safeId = pid.slice(0, LIMITS.ID_MAX);
        batch.set(doc(db, 'productCosts', safeId), {
          productId: safeId,
          unitCost: clampNum(Number(rawCost) || 0, 0, LIMITS.PRICE_MAX),
          updatedAt: serverTimestamp(),
        });
        restoredCosts += 1;
      }
      await batch.commit();
    }
  }

  void logAuditEvent(
    'استعادة نسخة احتياطية',
    'full-restore',
    `المنتجات: ${restoredProducts} | الشحن: ${restoredZones} | الدفع: ${restoredPayments} | التكاليف: ${restoredCosts}`,
    'developer'
  );

  return {
    products: restoredProducts,
    zones: restoredZones,
    payments: restoredPayments,
    costs: restoredCosts,
  };
}

// ---- Hidden Developer Emails RBAC ----

export async function fetchDevEmails(): Promise<DevEmailRecord[]> {
  const path = 'devEmails';
  try {
    const snap = await getDocs(query(collection(db, path), limit(30)));
    return snap.docs.map((d) => ({
      ...(d.data() as DevEmailRecord),
      email: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addDevEmail(
  rawEmail: string,
  rawLabel: string
): Promise<void> {
  const emailLower = rawEmail.trim().toLowerCase();
  if (!EMAIL_KEY_PATTERN.test(emailLower)) {
    throw new Error('يرجى إدخال بريد جوجل إلكتروني صحيح.');
  }
  const actor = auth.currentUser?.email?.toLowerCase() || BOOTSTRAPPED_ADMIN_EMAIL;
  const path = `devEmails/${emailLower}`;
  try {
    await setDoc(doc(db, 'devEmails', emailLower), {
      email: emailLower,
      label: trimTo(rawLabel || 'مطور الموقع', 80),
      addedBy: trimTo(actor, 160),
      createdAt: serverTimestamp(),
    });
    void logAuditEvent(
      'إضافة مطور',
      emailLower,
      `الصفة: ${trimTo(rawLabel || 'مطور الموقع', 80)}`,
      'developer'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeDevEmail(rawEmail: string): Promise<void> {
  const emailLower = rawEmail.trim().toLowerCase();
  const path = `devEmails/${emailLower}`;
  try {
    await deleteDoc(doc(db, 'devEmails', emailLower));
    void logAuditEvent(
      'حذف مطور',
      emailLower,
      `تمت إزالة صلاحية المطور لـ ${emailLower}`,
      'developer'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function normalizeDevMessage(
  raw?: Partial<DevMessageRecord> | null
): DevMessageRecord {
  if (!raw) return DEFAULT_DEV_MESSAGE;
  const tone: DevMessageTone =
    raw.tone === 'warning' || raw.tone === 'urgent' || raw.tone === 'success'
      ? raw.tone
      : 'info';
  return {
    enabled: Boolean(raw.enabled),
    title: trimTo(raw.title || DEFAULT_DEV_MESSAGE.title, 80),
    body: trimTo(raw.body || '', 800),
    tone,
    buttonLabel: trimTo(raw.buttonLabel || '', 50),
    buttonUrl: trimTo(raw.buttonUrl || '', 300),
    messageId: trimTo(raw.messageId || '', 64),
    updatedBy: raw.updatedBy,
    updatedAt: raw.updatedAt,
  };
}

export function subscribeDevMessage(
  onData: (msg: DevMessageRecord) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'storeConfig', 'devMessage'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_DEV_MESSAGE);
        return;
      }
      onData(normalizeDevMessage(snap.data() as Partial<DevMessageRecord>));
    },
    () => {
      onData(DEFAULT_DEV_MESSAGE);
    }
  );
}

export async function saveDevMessageDeveloper(
  msg: Omit<DevMessageRecord, 'messageId' | 'updatedBy' | 'updatedAt'>,
  keepExistingMessageId?: string
): Promise<DevMessageRecord> {
  const actor = auth.currentUser?.email?.toLowerCase() || BOOTSTRAPPED_ADMIN_EMAIL;
  const path = 'storeConfig/devMessage';
  const safeTone: DevMessageTone =
    msg.tone === 'warning' || msg.tone === 'urgent' || msg.tone === 'success'
      ? msg.tone
      : 'info';
  const rawUrl = trimTo(msg.buttonUrl || '', 300);
  const safeUrl =
    rawUrl === '' ||
    rawUrl.startsWith('/') ||
    rawUrl.startsWith('https://') ||
    rawUrl.startsWith('http://')
      ? rawUrl
      : '';
  const messageId =
    keepExistingMessageId && keepExistingMessageId.length >= 4
      ? trimTo(keepExistingMessageId, 64)
      : `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const payload = {
    enabled: Boolean(msg.enabled),
    title: trimTo(msg.title || DEFAULT_DEV_MESSAGE.title, 80),
    body: trimTo(msg.body || '', 800),
    tone: safeTone,
    buttonLabel: trimTo(msg.buttonLabel || '', 50),
    buttonUrl: safeUrl,
    messageId,
    updatedBy: trimTo(actor, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'storeConfig', 'devMessage'), payload);
    void logAuditEvent(
      msg.enabled ? 'إرسال رسالة للعميل' : 'إخفاء رسالة المطور',
      'storeConfig/devMessage',
      msg.enabled
        ? `العنوان: ${payload.title}`
        : 'تم إيقاف عرض الرسالة داخل لوحة العميل',
      'developer'
    );
    return {
      ...payload,
      updatedAt: new Date(),
    };
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String(error.code)
        : '';
    const errMsg = error instanceof Error ? error.message : '';
    if (
      code === 'permission-denied' ||
      errMsg.includes('Missing or insufficient permissions')
    ) {
      throw new Error(
        'لتفعيل رسائل المطور للعميل، انشر ملف firestore.rules المحدّث في Firebase Console أولًا (Firestore → Rules → Publish).'
      );
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Promotional Banners & Discounts (Admin/Developer CRUD, Public Read) ----
// Stored inside /products with category='__promo_banner__' so client admins can
// publish banners immediately under the existing hardened firestore.rules.

export async function fetchPublicPromos(): Promise<PromoBannerRecord[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('active', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
      .filter((d) => isPromoBannerDoc(d))
      .map((d) => promoDocToBanner(d))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return [];
  }
}

export function subscribePublicPromos(
  onData: (banners: PromoBannerRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'products'),
    where('active', '==', true),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
        .filter((d) => isPromoBannerDoc(d))
        .map((d) => promoDocToBanner(d))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    () => {
      onData([]);
    }
  );
}

export async function fetchAllPromosAdmin(): Promise<PromoBannerRecord[]> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
      .filter((d) => isPromoBannerDoc(d))
      .map((d) => promoDocToBanner(d))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SavePromoBannerInput {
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
  isNew: boolean;
}

export async function savePromoBannerAdmin(
  input: SavePromoBannerInput
): Promise<void> {
  const rawId = input.id.startsWith('promo-') ? input.id : `promo-${input.id}`;
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, LIMITS.ID_MAX);
  if (!ID_PATTERN.test(safeId) || safeId.length < 2) {
    throw new Error('معرّف الإعلان غير صالح.');
  }

  const cleanTitle = trimTo(input.title, LIMITS.NAME_MAX);
  if (cleanTitle.length < 2) {
    throw new Error('اكتب عنوان الإعلان أو العرض (حرفين على الأقل).');
  }

  const cleanDesc = trimTo(input.description || cleanTitle, LIMITS.SUMMARY_MAX);
  const safeDesc = cleanDesc.length >= 4 ? cleanDesc : `${cleanTitle} متاح الآن لفترة محدودة.`;

  const safeTone: PromoBannerTone =
    input.tone === 'emerald' ||
    input.tone === 'rose' ||
    input.tone === 'sky' ||
    input.tone === 'gold'
      ? input.tone
      : 'orange';
  const safePlacement: PromoBannerPlacement =
    input.placement === 'hero' || input.placement === 'top' || input.placement === 'none'
      ? input.placement
      : 'both';
  const safeUrl = sanitizePromoUrl(input.ctaUrl);
  const rawImage = (input.imageUrl || '').trim();
  const safeImage = isSafeImageDataUrl(rawImage)
    ? await uploadImageToR2(rawImage, 'banner')
    : trimTo(rawImage, LIMITS.IMAGE_URL_MAX);

  const safeDiscount = Math.round(clampNum(Number(input.discountPercent) || 0, 0, 100));
  const safeCoupon = trimTo((input.couponCode || '').toUpperCase().replace(/\s+/g, ''), 40);
  const rawExpiry = (input.expiresAt || '').trim();
  const safeExpiry = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry) ? rawExpiry : '';

  const payload = {
    name: cleanTitle,
    details: trimTo(input.badgeText, LIMITS.DETAILS_MAX),
    summary: safeDesc,
    price: safeDiscount,
    priceLabel: trimTo(input.ctaLabel, LIMITS.PRICE_LABEL_MAX),
    imageUrl: safeImage,
    category: PROMO_BANNER_CATEGORY,
    optionLabels: [safeTone, safeUrl, safePlacement],
    specs: [safeCoupon, safeExpiry],
    active: Boolean(input.active),
    sortOrder: Math.round(clampNum(input.sortOrder, 0, 10000)),
    updatedAt: serverTimestamp(),
  };

  const path = `products/${safeId}`;
  try {
    if (input.isNew) {
      await setDoc(doc(db, 'products', safeId), {
        id: safeId,
        ...payload,
      });
    } else {
      await updateDoc(doc(db, 'products', safeId), payload);
    }
    void logAuditEvent(
      input.isNew ? 'إضافة إعلان/خصم' : 'تعديل إعلان/خصم',
      safeId,
      `${payload.name}${safeDiscount > 0 ? ` — خصم ${safeDiscount}%` : ''}`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      input.isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deletePromoBannerAdmin(promoId: string): Promise<void> {
  const path = `products/${promoId}`;
  try {
    await deleteDoc(doc(db, 'products', promoId));
    void logAuditEvent('حذف إعلان/خصم', promoId, `تم حذف الإعلان (${promoId})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Editable Hero Texts (Admin/Developer Write, Public Read) ----
// Stored inside /products/site-hero-content with category='__site_content__'
// so changes save and broadcast live under the existing firestore.rules.

export async function fetchPublicHeroContent(): Promise<HeroContentRecord> {
  try {
    const snap = await getDoc(doc(db, 'products', HERO_CONTENT_DOC_ID));
    if (!snap.exists()) return DEFAULT_HERO_CONTENT;
    return docToHeroContent({
      ...(snap.data() as FirestoreProductDoc),
      id: snap.id,
    });
  } catch {
    return DEFAULT_HERO_CONTENT;
  }
}

export function subscribePublicHeroContent(
  onData: (hero: HeroContentRecord) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'products', HERO_CONTENT_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_HERO_CONTENT);
        return;
      }
      onData(
        docToHeroContent({
          ...(snap.data() as FirestoreProductDoc),
          id: snap.id,
        })
      );
    },
    () => {
      onData(DEFAULT_HERO_CONTENT);
    }
  );
}

export async function saveHeroContentAdmin(
  input: HeroContentRecord
): Promise<void> {
  const titlePrefix = trimTo(input.titlePrefix || '', LIMITS.VARIANT_MAX);
  const titleHighlight = trimTo(input.titleHighlight || '', LIMITS.VARIANT_MAX);
  const titleSuffix = trimTo(input.titleSuffix || '', LIMITS.VARIANT_MAX);
  const secondaryCtaLabel = trimTo(
    input.secondaryCtaLabel || '',
    LIMITS.VARIANT_MAX
  );
  const whatsappMessage = trimTo(
    input.whatsappMessage || DEFAULT_HERO_CONTENT.whatsappMessage,
    LIMITS.VARIANT_MAX
  );

  const rawName = titleHighlight || titlePrefix || 'الصفحة الرئيسية';
  const safeName =
    rawName.length >= 2
      ? trimTo(rawName, LIMITS.NAME_MAX)
      : 'الصفحة الرئيسية';

  const rawSubtitle = trimTo(input.subtitle || '', LIMITS.SUMMARY_MAX);
  const safeSubtitle =
    rawSubtitle.length >= 4 ? rawSubtitle : DEFAULT_HERO_CONTENT.subtitle;

  const payload = {
    id: HERO_CONTENT_DOC_ID,
    name: safeName,
    details: trimTo(titlePrefix, LIMITS.DETAILS_MAX),
    summary: safeSubtitle,
    price: 0,
    priceLabel: trimTo(input.primaryCtaLabel || '', LIMITS.PRICE_LABEL_MAX),
    imageUrl: '',
    category: SITE_CONTENT_CATEGORY,
    optionLabels: [
      titlePrefix,
      titleHighlight,
      titleSuffix,
      secondaryCtaLabel,
      whatsappMessage,
    ],
    specs: [],
    active: true,
    sortOrder: 0,
    updatedAt: serverTimestamp(),
  };

  const path = `products/${HERO_CONTENT_DOC_ID}`;
  try {
    await setDoc(doc(db, 'products', HERO_CONTENT_DOC_ID), payload);
    void logAuditEvent(
      'تعديل نصوص الهيرو',
      HERO_CONTENT_DOC_ID,
      `${titlePrefix} ${titleHighlight} ${titleSuffix}`.trim().slice(0, 120)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Admin-Controlled Maintenance Mode & Countdown Timer ----
// Stored inside /products/site-admin-maintenance with category='__site_content__'
// so client admins can activate maintenance mode & set an end timer immediately.

export async function fetchPublicAdminMaintenance(): Promise<AdminMaintenanceRecord> {
  try {
    const snap = await getDoc(doc(db, 'products', ADMIN_MAINTENANCE_DOC_ID));
    if (!snap.exists()) return DEFAULT_ADMIN_MAINTENANCE;
    return docToAdminMaintenance({
      ...(snap.data() as FirestoreProductDoc),
      id: snap.id,
    });
  } catch {
    return DEFAULT_ADMIN_MAINTENANCE;
  }
}

export function subscribePublicAdminMaintenance(
  onData: (record: AdminMaintenanceRecord) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'products', ADMIN_MAINTENANCE_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_ADMIN_MAINTENANCE);
        return;
      }
      onData(
        docToAdminMaintenance({
          ...(snap.data() as FirestoreProductDoc),
          id: snap.id,
        })
      );
    },
    () => {
      onData(DEFAULT_ADMIN_MAINTENANCE);
    }
  );
}

export async function saveAdminMaintenanceAdmin(
  input: AdminMaintenanceRecord
): Promise<void> {
  const safeEndsAt = trimTo(input.endsAt || '', LIMITS.PRICE_LABEL_MAX);
  const rawMessage = trimTo(input.message || '', LIMITS.SUMMARY_MAX);
  const safeMessage =
    rawMessage.length >= 4 ? rawMessage : DEFAULT_ADMIN_MAINTENANCE.message;
  const safeReturnNote = trimTo(input.returnNote || '', LIMITS.DETAILS_MAX);
  const enabledFlag = input.enabled ? '1' : '0';

  const payload = {
    id: ADMIN_MAINTENANCE_DOC_ID,
    name: 'إعدادات وضع الصيانة',
    details: safeReturnNote,
    summary: safeMessage,
    price: input.enabled ? 1 : 0,
    priceLabel: safeEndsAt,
    imageUrl: '',
    category: SITE_CONTENT_CATEGORY,
    optionLabels: [enabledFlag, safeEndsAt],
    specs: [],
    active: true,
    sortOrder: 0,
    updatedAt: serverTimestamp(),
  };

  const path = `products/${ADMIN_MAINTENANCE_DOC_ID}`;
  try {
    await setDoc(doc(db, 'products', ADMIN_MAINTENANCE_DOC_ID), payload);
    void logAuditEvent(
      input.enabled ? 'تفعيل وضع الصيانة (الأدمن)' : 'إلغاء وضع الصيانة (الأدمن)',
      ADMIN_MAINTENANCE_DOC_ID,
      input.enabled
        ? safeEndsAt
          ? `ينتهي في: ${safeEndsAt}`
          : 'مفعّل بدون مؤقت'
        : 'تم فتح المتجر للزوار'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Editable Store Brand Name (Both Admin & Developer) ----

export async function fetchPublicBrandOverride(): Promise<BrandOverrideRecord> {
  try {
    const snap = await getDoc(doc(db, 'products', BRAND_OVERRIDE_DOC_ID));
    if (!snap.exists()) return DEFAULT_BRAND_OVERRIDE;
    return docToBrandOverride({
      ...(snap.data() as FirestoreProductDoc),
      id: snap.id,
    });
  } catch {
    return DEFAULT_BRAND_OVERRIDE;
  }
}

export function subscribePublicBrandOverride(
  onData: (record: BrandOverrideRecord) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'products', BRAND_OVERRIDE_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_BRAND_OVERRIDE);
        return;
      }
      onData(
        docToBrandOverride({
          ...(snap.data() as FirestoreProductDoc),
          id: snap.id,
        })
      );
    },
    () => {
      onData(DEFAULT_BRAND_OVERRIDE);
    }
  );
}

export async function saveBrandOverrideAdmin(
  brandName: string,
  tagline = ''
): Promise<void> {
  const cleanName = trimTo(brandName || '', 80);
  if (cleanName.length < 2) {
    throw new Error('اكتب اسم المتجر (حرفين على الأقل).');
  }
  const cleanTagline = trimTo(tagline || '', LIMITS.DETAILS_MAX);
  const payload = {
    id: BRAND_OVERRIDE_DOC_ID,
    name: cleanName,
    details: cleanTagline,
    summary: `اسم المتجر الرسمي: ${cleanName}`,
    price: 0,
    priceLabel: '',
    imageUrl: '',
    category: SITE_CONTENT_CATEGORY,
    optionLabels: [cleanName],
    specs: [],
    active: true,
    sortOrder: 0,
    updatedAt: serverTimestamp(),
  };

  const path = `products/${BRAND_OVERRIDE_DOC_ID}`;
  try {
    await setDoc(doc(db, 'products', BRAND_OVERRIDE_DOC_ID), payload);
    void logAuditEvent(
      'تغيير اسم المتجر',
      BRAND_OVERRIDE_DOC_ID,
      `الاسم الجديد: ${cleanName}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Editable Storefront Visual Sections (Images + Texts) ----

const SECTION_KEYS: StoreSectionKey[] = ['workshop', 'vests', 'showcase', 'intro'];

export async function fetchPublicStoreSections(): Promise<
  Record<StoreSectionKey, StoreSectionRecord>
> {
  const result: Record<StoreSectionKey, StoreSectionRecord> = {
    ...DEFAULT_STORE_SECTIONS,
  };
  await Promise.all(
    SECTION_KEYS.map(async (key) => {
      try {
        const snap = await getDoc(doc(db, 'products', STORE_SECTION_DOC_IDS[key]));
        if (snap.exists()) {
          result[key] = docToStoreSection(key, {
            ...(snap.data() as FirestoreProductDoc),
            id: snap.id,
          });
        }
      } catch {
        // Keep default section on failure
      }
    })
  );
  return result;
}

export function subscribePublicStoreSections(
  onData: (sections: Record<StoreSectionKey, StoreSectionRecord>) => void
): Unsubscribe {
  const latest: Record<StoreSectionKey, StoreSectionRecord> = {
    ...DEFAULT_STORE_SECTIONS,
  };
  const unsubs = SECTION_KEYS.map((key) =>
    onSnapshot(
      doc(db, 'products', STORE_SECTION_DOC_IDS[key]),
      (snap) => {
        if (!snap.exists()) {
          latest[key] = DEFAULT_STORE_SECTIONS[key];
        } else {
          latest[key] = docToStoreSection(key, {
            ...(snap.data() as FirestoreProductDoc),
            id: snap.id,
          });
        }
        onData({ ...latest });
      },
      () => {
        latest[key] = DEFAULT_STORE_SECTIONS[key];
        onData({ ...latest });
      }
    )
  );
  return () => {
    for (const unsub of unsubs) unsub();
  };
}

export async function saveStoreSectionAdmin(
  section: StoreSectionRecord
): Promise<void> {
  const docId = STORE_SECTION_DOC_IDS[section.key];
  const def = DEFAULT_STORE_SECTIONS[section.key];
  const titlePrefix = trimTo(section.titlePrefix || '', LIMITS.VARIANT_MAX);
  const titleHighlight = trimTo(section.titleHighlight || '', LIMITS.VARIANT_MAX);
  const rawDesc = trimTo(section.description || '', LIMITS.SUMMARY_MAX);
  const safeDesc = rawDesc.length >= 4 ? rawDesc : def.description;
  const rawName = `${titlePrefix} ${titleHighlight}`.trim() || section.key;
  const safeName = rawName.length >= 2 ? trimTo(rawName, LIMITS.NAME_MAX) : def.titlePrefix;
  const rawImage = (section.imageUrl || '').trim();
  const safeImage = isSafeImageDataUrl(rawImage)
    ? await uploadImageToR2(rawImage, 'section')
    : trimTo(rawImage, LIMITS.IMAGE_URL_MAX);

  const payload = {
    id: docId,
    name: safeName,
    details: trimTo(section.key, LIMITS.DETAILS_MAX),
    summary: safeDesc,
    price: 0,
    priceLabel: trimTo(section.ctaLabel || '', LIMITS.PRICE_LABEL_MAX),
    imageUrl: safeImage,
    category: SITE_CONTENT_CATEGORY,
    optionLabels: [titlePrefix, titleHighlight],
    specs: [],
    active: true,
    sortOrder: 0,
    updatedAt: serverTimestamp(),
  };

  const path = `products/${docId}`;
  try {
    await setDoc(doc(db, 'products', docId), payload);
    void logAuditEvent(
      'تعديل واجهة المتجر',
      docId,
      `القسم: ${section.key}${safeImage ? ' (مع صورة مخصصة)' : ''}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Free-form Storefront Categories ----
// Stored inside /products/site-categories with category='__site_content__'
// so admins can create/rename/delete categories freely under deployed firestore.rules.

export async function fetchPublicCategories(): Promise<string[]> {
  try {
    const snap = await getDoc(doc(db, 'products', CATEGORIES_DOC_ID));
    if (!snap.exists()) return [];
    return docToCategories({
      ...(snap.data() as FirestoreProductDoc),
      id: snap.id,
    });
  } catch {
    return [];
  }
}

export function subscribePublicCategories(
  onData: (categories: string[]) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'products', CATEGORIES_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData([]);
        return;
      }
      onData(
        docToCategories({
          ...(snap.data() as FirestoreProductDoc),
          id: snap.id,
        })
      );
    },
    () => {
      onData([]);
    }
  );
}

export async function saveCategoriesAdmin(categories: string[]): Promise<string[]> {
  const cleanList = normalizeCategoryList(categories);
  const summaryRaw = cleanList.join('\n').slice(0, LIMITS.SUMMARY_MAX);
  const safeSummary =
    summaryRaw.length >= 4
      ? summaryRaw
      : summaryRaw
        ? `${summaryRaw}\n__empty_categories__`
        : '__empty_categories__';

  const payload = {
    id: CATEGORIES_DOC_ID,
    name: 'تصنيفات المنتجات',
    details: `${cleanList.length} تصنيف`,
    summary: safeSummary,
    price: 0,
    priceLabel: '',
    imageUrl: '',
    category: SITE_CONTENT_CATEGORY,
    optionLabels: cleanList.slice(0, LIMITS.ARRAY_MAX),
    specs: [],
    active: true,
    sortOrder: 0,
    updatedAt: serverTimestamp(),
  };

  const path = `products/${CATEGORIES_DOC_ID}`;
  try {
    await setDoc(doc(db, 'products', CATEGORIES_DOC_ID), payload);
    void logAuditEvent(
      'تعديل تصنيفات المنتجات',
      CATEGORIES_DOC_ID,
      cleanList.length > 0
        ? cleanList.join('، ').slice(0, 120)
        : 'تم تفريغ قائمة التصنيفات المخصصة'
    );
    return cleanList;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Customer Reviews & Ratings (Moderated via existing orders/products rules) ----
// 1. Public visitors submit reviews into /orders/rev-* (variantLabel='__review__', no orderTracking doc).
// 2. Admins moderate them in /admin/reviews and publish approved ones into /products/rev-* (category='__customer_review__').

export async function submitCustomerReview(input: {
  customerName: string;
  rating: number;
  comment: string;
  productName?: string;
  customerPhone?: string;
}): Promise<{ id: string }> {
  const customerName = trimTo(input.customerName, LIMITS.CUSTOMER_NAME_MAX);
  const comment = trimTo(input.comment, LIMITS.NOTES_MAX);
  const productName = trimTo(input.productName || '', 80);
  const rating = Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5)));

  if (customerName.length < 2) {
    throw new Error('اكتب اسمك (حرفين على الأقل).');
  }
  if (comment.length < 4) {
    throw new Error('اكتب تعليقك أو رأيك (4 أحرف على الأقل).');
  }

  const cleanPhoneRaw = (input.customerPhone || '').trim();
  const safePhone =
    cleanPhoneRaw.length >= 8
      ? trimTo(cleanPhoneRaw, LIMITS.CUSTOMER_PHONE_MAX)
      : '01000000000';

  const rand = Math.floor(10000 + Math.random() * 89999);
  const stamp = Date.now().toString(36).slice(-2).toUpperCase();
  const orderCode = `RV-${stamp}${rand}`.slice(0, LIMITS.ORDER_CODE_MAX);
  const reviewOrderId = `rev-${Date.now().toString(36)}-${Math.floor(1000 + Math.random() * 8999)}`;

  const path = `orders/${reviewOrderId}`;
  try {
    await setDoc(doc(db, 'orders', reviewOrderId), {
      orderCode,
      customerName,
      customerPhone: safePhone,
      governorate: trimTo(productName || 'عام', LIMITS.GOVERNORATE_MAX),
      address: String(rating),
      productId: REVIEW_PRODUCT_ID,
      productName: trimTo(
        productName ? `تقييم: ${productName}` : 'تقييم عميل',
        LIMITS.NAME_MAX
      ),
      variantLabel: REVIEW_ORDER_SENTINEL,
      quantityTier: `${rating}/5`,
      quantityCount: rating,
      unitPrice: 0,
      estimatedTotal: 0,
      shippingZoneId: '',
      shippingFee: 0,
      paymentMethodId: 'cod',
      paymentMethodName: 'تقييم عميل',
      paymentStatus: 'unpaid',
      paymentReference: '',
      designImageData: '',
      designImageName: '',
      paymentReceiptData: '',
      paymentReceiptName: '',
      notes: comment,
      adminNote: '',
      status: 'new' satisfies OrderStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: reviewOrderId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicReviews(): Promise<CustomerReviewRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'products'), where('active', '==', true), limit(100))
    );
    return snap.docs
      .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
      .filter((d) => d.category === CUSTOMER_REVIEW_CATEGORY)
      .map(reviewDocToRecord)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return [];
  }
}

export function subscribePublicReviews(
  onData: (reviews: CustomerReviewRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'products'), where('active', '==', true), limit(100)),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
        .filter((d) => d.category === CUSTOMER_REVIEW_CATEGORY)
        .map(reviewDocToRecord)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    () => {
      onData([]);
    }
  );
}

export function subscribeReviewSubmissionsAdmin(
  onData: (submissions: OrderRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const uid = auth.currentUser?.uid;
  if (!uid) return () => {};
  const path = 'orders';
  return onSnapshot(
    query(collection(db, path), orderBy('createdAt', 'desc'), limit(100)),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<OrderRecord, 'id'>), id: d.id }))
        .filter((item) => isReviewOrderDoc(item));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function fetchAllPublishedReviewsAdmin(): Promise<CustomerReviewRecord[]> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as FirestoreProductDoc), id: d.id }))
      .filter((d) => d.category === CUSTOMER_REVIEW_CATEGORY)
      .map(reviewDocToRecord)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishReviewAdmin(input: {
  id?: string;
  submissionOrderId?: string;
  customerName: string;
  rating: number;
  comment: string;
  productName?: string;
  dateLabel?: string;
  active?: boolean;
  sortOrder?: number;
}): Promise<string> {
  const cleanName = trimTo(input.customerName, LIMITS.NAME_MAX);
  const cleanComment = trimTo(input.comment, LIMITS.SUMMARY_MAX);
  if (cleanName.length < 2) throw new Error('اسم العميل قصير جدًا.');
  if (cleanComment.length < 4) throw new Error('نص التقييم يجب ألا يقل عن 4 أحرف.');

  const rating = Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5)));
  const cleanDate =
    input.dateLabel?.trim() ||
    new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(new Date());
  const reviewId =
    input.id && ID_PATTERN.test(input.id)
      ? input.id.slice(0, LIMITS.ID_MAX)
      : `rev-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`;

  const payload = {
    id: reviewId,
    name: cleanName,
    details: trimTo(input.productName || '', LIMITS.DETAILS_MAX),
    summary: cleanComment,
    price: rating,
    priceLabel: trimTo(cleanDate, LIMITS.PRICE_LABEL_MAX),
    imageUrl: '',
    category: CUSTOMER_REVIEW_CATEGORY,
    optionLabels: [
      trimTo(cleanDate, LIMITS.VARIANT_MAX),
      trimTo(input.submissionOrderId || '', LIMITS.VARIANT_MAX),
    ],
    specs: [],
    active: input.active !== false,
    sortOrder: Math.max(0, Math.min(10000, Number(input.sortOrder) || 1)),
    updatedAt: serverTimestamp(),
  };

  const path = `products/${reviewId}`;
  try {
    await setDoc(doc(db, 'products', reviewId), payload);
    if (input.submissionOrderId && ID_PATTERN.test(input.submissionOrderId)) {
      await updateDoc(doc(db, 'orders', input.submissionOrderId), {
        status: 'completed' satisfies OrderStatus,
        adminNote: 'approved',
        updatedAt: serverTimestamp(),
      });
    }
    void logAuditEvent(
      'نشر تقييم عميل',
      reviewId,
      `${cleanName} (${rating}/5)`
    );
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectReviewSubmissionAdmin(
  submissionOrderId: string
): Promise<void> {
  const path = `orders/${submissionOrderId}`;
  try {
    await updateDoc(doc(db, 'orders', submissionOrderId), {
      status: 'cancelled' satisfies OrderStatus,
      adminNote: 'rejected',
      updatedAt: serverTimestamp(),
    });
    void logAuditEvent('رفض تقييم عميل', submissionOrderId, 'تم رفض التقييم');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewSubmissionAdmin(
  submissionOrderId: string
): Promise<void> {
  const path = `orders/${submissionOrderId}`;
  try {
    await deleteDoc(doc(db, 'orders', submissionOrderId));
    void logAuditEvent('حذف تقييم عميل', submissionOrderId, 'تم حذف الطلب المعلّق للتقييم');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deletePublishedReviewAdmin(reviewId: string): Promise<void> {
  const path = `products/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'products', reviewId));
    void logAuditEvent('حذف تقييم منشور', reviewId, 'تم حذف التقييم من الموقع');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}





