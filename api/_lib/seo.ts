import firebaseConfig from '../r2/firebaseConfig.js';

export const CANONICAL_ORIGIN = 'https://eljokerprint.online';
export const BRAND_NAME = 'الجوكر برنت';
export const DEFAULT_TITLE =
  'الجوكر برنت | طباعة ودروع تكريم وأختام وفيستات أمن صناعي';
export const DEFAULT_DESCRIPTION =
  'دروع تكريم، أختام، بانرات، فيستات أمن صناعي ويونيفورم وطباعة لوجو بجودة عالية وألوان ثابتة مع توصيل لجميع محافظات مصر.';
export const DEFAULT_OG_IMAGE_PATH =
  '/src/assets/images/eljoker_og_showcase_1797872849353.jpg';

const INTERNAL_CATEGORIES = new Set([
  '__promo_banner__',
  '__site_content__',
  '__customer_review__',
]);

const ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export interface SeoProduct {
  id: string;
  name: string;
  details: string;
  summary: string;
  price: number;
  priceLabel: string;
  imageUrl: string;
  category: string;
  active: boolean;
  sortOrder: number;
  updatedAtIso?: string;
}

export const FALLBACK_SEO_PRODUCTS: SeoProduct[] = [
  {
    id: 'shields',
    name: 'دروع تكريم',
    details: 'كريستال · نحاس · خشب · أطباق معدنية · أكريليك',
    summary:
      'تصميم وتنفيذ دروع التكريم للمؤسسات والشركات والمدارس والفعاليات بخامات متعددة، مع حفر أو طباعة الاسم واللوجو بوضوح ودقة.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/hero_awards_print_1797872406971.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'flags',
    name: 'أعلام',
    details: 'ستاند مكتب · ريشة · علم كبير',
    summary:
      'طباعة وتجهيز أعلام الشركات والفعاليات والمعارض بجميع الأشكال، بألوان ثابتة وخامات مناسبة للاستخدام الداخلي والخارجي.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_flags_stands_1797874848993.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'stamps',
    name: 'أختام',
    details: 'دائري · مستطيل وسط · مستطيل كبير · جيب',
    summary:
      'أختام مكتبية وجيب مصممة مخصوص بالبيانات المطلوبة لكل التخصصات: محامي، دكتور، صيدلي، مهندس، مدرس، موظف، محاسب وتاجر.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/custom_stamps_collection_1797872408684.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'banners',
    name: 'بانرات',
    details: 'واجهات محلات · إعلانات · فعاليات',
    summary:
      'طباعة بانرات بجميع المقاسات لواجهات المحلات والشركات والمناسبات والفعاليات، بدقة طباعة عالية وألوان ثابتة تتحمل العرض الخارجي.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_banners_rollup_1797874849460.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 4,
  },
  {
    id: 'rollup',
    name: 'رول أب مستورد',
    details: 'ستاند ألمنيوم · طباعة عالية الدقة',
    summary:
      'رول أب مستورد بستاند قوي وسهل الفك والتركيب، مناسب للمعارض والمؤتمرات ومداخل الشركات والعيادات.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_banners_rollup_1797874849460.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 5,
  },
  {
    id: 'medals',
    name: 'ميداليات',
    details: 'ذهبي · فضي · برونزي · شرائط مخصصة',
    summary:
      'ميداليات تكريم وبطولات رياضية وفعاليات مدرسية بخامات معدنية وتشطيبات ذهبي وفضي وبرونزي مع طباعة أو حفر الشعار.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/medal_gold_solo_1797875963956.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 6,
  },
  {
    id: 'oscars',
    name: 'أوسكارات',
    details: 'تماثيل تكريم · قواعد مخصصة بالاسم',
    summary:
      'أوسكارات تكريم مميزة للحفلات والمؤتمرات والشركات وتكريم المتفوقين، مع قاعدة مخصصة مطبوع أو محفور عليها بيانات التكريم.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/oscar_trophy_solo_1797875964382.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 7,
  },
  {
    id: 'invoices',
    name: 'دفاتر فواتير',
    details: 'مكربنة · بدون كربون · فواتير مخصصة',
    summary:
      'طباعة دفاتر فواتير وإيصالات استلام وتقارير مخصصة باسم شركتك أو محلك، مع ترقيم وتصميم عملي ومنظم للعمل اليومي.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_invoices_solo_1797882776531.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 8,
  },
  {
    id: 'certificates',
    name: 'شهادات تكريم',
    details: 'ورق مقوى فاخر · تصميم رسمي مخصص',
    summary:
      'تصميم وطباعة شهادات تقدير وتكريم وتدريب للمدارس والأكاديميات والشركات والمؤتمرات بدقة طباعة عالية.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_certificates_solo_1797882778579.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 9,
  },
  {
    id: 'menus',
    name: 'منيوهات',
    details: 'مطاعم · كافيهات · تصميم وطباعة',
    summary:
      'تصميم وطباعة منيوهات المطاعم والكافيهات بخامات عملية تتحمل الاستخدام اليومي، سواء ورق مقوى أو مغلف أو جلد فاخر.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_menus_solo_1797882779668.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 10,
  },
  {
    id: 'business-cards',
    name: 'كروت شخصية',
    details: 'طباعة وجهين · سلوفان مط أو لامع',
    summary:
      'كروت شخصية احترافية للأفراد والشركات والعيادات والمكاتب الهندسية والقانونية بتصميم واضح وخامات متينة.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_business_cards_solo_1797882779071.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 11,
  },
  {
    id: 'mugs',
    name: 'مجات',
    details: 'طباعة سبلميشن · ألوان ثابتة',
    summary:
      'طباعة على مجات سيراميك بالاسم أو الصورة أو شعار الشركة كهدايا دعائية أو هدايا شخصية بجودة طباعة عالية.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_mugs_solo_1797882777933.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 12,
  },
  {
    id: 'tshirts-uniforms',
    name: 'طباعة تيشيرتات ويونيفورم',
    details: 'شركات · مصانع · فرق عمل · مناسبات',
    summary:
      'طباعة تيشيرتات وبولو ويونيفورم موظفين وعمال الشركات والمصانع والمطاعم بشعار شركتك وألوان ثابتة تتحمل الغسيل.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_mugs_tshirts_1797874851582.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 13,
  },
  {
    id: 'bags',
    name: 'شنط كرافت وقماش',
    details: 'مطبوعة بشعارك · متاجر · معارض',
    summary:
      'تجهيز وطباعة شنط كرافت ورقية وشنط قماش بشعار متجرك أو شركتك بمقاسات مختلفة مناسبة للتغليف والهدايا والمعارض.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/custom_print_merch_1797872410260.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 14,
  },
  {
    id: 'portraits',
    name: 'بورتريهات',
    details: 'براويز خشبية · طباعة صور عالية الدقة',
    summary:
      'طباعة وتجهيز البورتريهات والصور الشخصية والتذكارية داخل براويز أنيقة جاهزة للتعليق بألوان ومقاسات متعددة.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_portraits_stickers_1797874850198.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 15,
  },
  {
    id: 'stickers',
    name: 'ستيكر برينت اند كت',
    details: 'قص بالكمبيوتر · تغليف منتجات · براندات',
    summary:
      'ستيكر برينت اند كت مقصوص بدقة بأي شكل لتغليف المنتجات والمطاعم والبراندات والمكاتب، بخامات لاصقة قوية وطباعة واضحة.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/prod_stickers_solo_1797882780372.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 16,
  },
  {
    id: 'safety-vests',
    name: 'فيستات أمن صناعي',
    details: 'عمال · مشرفين · مهندسين',
    summary:
      'فيستات أمن صناعي مطبوعة بشعار شركتك ومصممة للعمال والمشرفين والمهندسين، بخامات قوية عاكسة للإضاءة وكل المقاسات والكميات.',
    price: 0,
    priceLabel: '',
    imageUrl: '/src/assets/images/safety_vests_industrial_1797872408590.jpg',
    category: 'منتجات الجوكر برنت',
    active: true,
    sortOrder: 17,
  },
];

type FirestoreField = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
};

type FirestoreDoc = {
  name?: string;
  updateTime?: string;
  fields?: Record<string, FirestoreField>;
};

function readString(fields: Record<string, FirestoreField> | undefined, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val.trim() : '';
}

function readNumber(fields: Record<string, FirestoreField> | undefined, key: string): number {
  const f = fields?.[key];
  if (typeof f?.doubleValue === 'number' && Number.isFinite(f.doubleValue)) {
    return f.doubleValue;
  }
  if (typeof f?.integerValue === 'string') {
    const parsed = Number(f.integerValue);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function parseFirestoreProduct(doc: FirestoreDoc): SeoProduct | null {
  const fields = doc.fields;
  if (!fields) return null;
  const nameFromPath = doc.name ? doc.name.split('/').pop() || '' : '';
  const id = readString(fields, 'id') || nameFromPath;
  if (!ID_RE.test(id)) return null;

  const category = readString(fields, 'category') || 'منتجات الجوكر برنت';
  if (INTERNAL_CATEGORIES.has(category) || id === 'site-hero-content' || id === 'site-admin-maintenance') {
    return null;
  }
  const active = fields.active?.booleanValue !== false;
  if (!active) return null;

  const fallback = FALLBACK_SEO_PRODUCTS.find((p) => p.id === id);
  const name = readString(fields, 'name') || fallback?.name || '';
  if (!name) return null;

  return {
    id,
    name,
    details: readString(fields, 'details') || fallback?.details || '',
    summary: readString(fields, 'summary') || fallback?.summary || DEFAULT_DESCRIPTION,
    price: Math.max(0, readNumber(fields, 'price')),
    priceLabel: readString(fields, 'priceLabel'),
    imageUrl: readString(fields, 'imageUrl') || fallback?.imageUrl || DEFAULT_OG_IMAGE_PATH,
    category,
    active: true,
    sortOrder: readNumber(fields, 'sortOrder') || fallback?.sortOrder || 99,
    updatedAtIso: fields.updatedAt?.timestampValue || doc.updateTime,
  };
}

function getBaseDocsUrl(): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents`;
}

export async function fetchSeoProductById(rawId: string): Promise<SeoProduct | null> {
  const id = rawId.trim();
  if (!ID_RE.test(id)) return null;

  const fallback = FALLBACK_SEO_PRODUCTS.find((p) => p.id === id) ?? null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${getBaseDocsUrl()}/products/${encodeURIComponent(id)}`, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return fallback;
    }
    const doc = (await res.json()) as FirestoreDoc;
    return parseFirestoreProduct(doc) ?? fallback;
  } catch {
    return fallback;
  }
}

export async function fetchAllSeoProducts(): Promise<SeoProduct[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(`${getBaseDocsUrl()}/products?pageSize=100`, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return FALLBACK_SEO_PRODUCTS;
    }
    const payload = (await res.json()) as { documents?: FirestoreDoc[] };
    const parsed = (payload.documents ?? [])
      .map(parseFirestoreProduct)
      .filter((item): item is SeoProduct => item !== null)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return parsed.length > 0 ? parsed : FALLBACK_SEO_PRODUCTS;
  } catch {
    return FALLBACK_SEO_PRODUCTS;
  }
}

export function isValidProductId(raw: string): boolean {
  return ID_RE.test(raw.trim());
}

export function resolveAbsoluteImageUrl(
  rawImage: string,
  productId?: string,
  origin: string = CANONICAL_ORIGIN
): string {
  const trimmed = (rawImage || '').trim();
  const base = origin.replace(/\/+$/, '');
  const fallbackPath =
    (productId && FALLBACK_SEO_PRODUCTS.find((p) => p.id === productId)?.imageUrl) ||
    DEFAULT_OG_IMAGE_PATH;

  if (!trimmed || trimmed.startsWith('data:')) {
    return `${base}${fallbackPath}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${base}${trimmed}`;
  }
  return `${base}/${trimmed}`;
}

export function formatSeoPriceText(price: number, priceLabel?: string): string {
  const label = (priceLabel || '').trim();
  if (label) return label;
  if (Number.isFinite(price) && price > 0) {
    return `${Math.round(price).toLocaleString('en-US')} جنيه`;
  }
  return '';
}

export function buildProductSeoMeta(product: SeoProduct, origin: string = CANONICAL_ORIGIN) {
  const base = origin.replace(/\/+$/, '');
  const url = `${base}/product/${encodeURIComponent(product.id)}`;
  const image = resolveAbsoluteImageUrl(product.imageUrl, product.id, base);
  const priceText = formatSeoPriceText(product.price, product.priceLabel);

  const title = priceText
    ? `${product.name} — ${priceText} | ${BRAND_NAME}`
    : `${product.name} | ${BRAND_NAME}`;

  const descParts = [
    priceText ? `السعر: ${priceText}.` : '',
    product.details || '',
    product.summary || '',
  ].filter(Boolean);
  const description = descParts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 220);

  return { url, image, title, description, priceText };
}

export function buildProductJsonLd(product: SeoProduct, origin: string = CANONICAL_ORIGIN) {
  const base = origin.replace(/\/+$/, '');
  const { url, image } = buildProductSeoMeta(product, base);

  const productNode: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: product.summary || product.details || DEFAULT_DESCRIPTION,
    image: [image],
    url,
    sku: product.id,
    category: product.category || 'منتجات الجوكر برنت',
    brand: {
      '@type': 'Brand',
      name: BRAND_NAME,
    },
  };

  if (product.price > 0) {
    productNode.offers = {
      '@type': 'Offer',
      url,
      priceCurrency: 'EGP',
      price: Number(product.price.toFixed(2)),
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: BRAND_NAME,
        url: `${base}/`,
      },
    };
  }

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'الرئيسية',
        item: `${base}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'منتجاتنا',
        item: `${base}/#products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: url,
      },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [productNode, breadcrumbNode],
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function replaceTag(html: string, pattern: RegExp, replacement: string): string {
  return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

export function injectProductSeoIntoHtml(
  html: string,
  product: SeoProduct,
  origin: string = CANONICAL_ORIGIN
): string {
  const { url, image, title, description } = buildProductSeoMeta(product, origin);
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeUrl = escapeHtmlAttr(url);
  const safeImage = escapeHtmlAttr(image);
  const safeAlt = escapeHtmlAttr(`${product.name} - ${BRAND_NAME}`);

  let next = html;

  next = replaceTag(next, /<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  next = replaceTag(
    next,
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  next = replaceTag(
    next,
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${safeUrl}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="product" />`
  );
  next = replaceTag(
    next,
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${safeUrl}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${safeImage}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/i,
    `<meta property="og:image:alt" content="${safeAlt}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+name="twitter:url"[\s\S]*?\/>/i,
    `<meta name="twitter:url" content="${safeUrl}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  next = replaceTag(
    next,
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${safeImage}" />`
  );

  const extraTags: string[] = [];
  if (product.price > 0) {
    extraTags.push(
      `<meta property="product:price:amount" content="${escapeHtmlAttr(product.price.toFixed(2))}" />`,
      `<meta property="product:price:currency" content="EGP" />`
    );
  }
  const ldJson = buildProductJsonLd(product, origin);
  extraTags.push(
    `<script id="dynamic-seo-ldjson" type="application/ld+json">${serializeJsonLd(ldJson)}</script>`
  );

  next = next.replace(/<\/head>/i, `    ${extraTags.join('\n    ')}\n  </head>`);
  return next;
}

export function buildSitemapXml(
  products: SeoProduct[],
  origin: string = CANONICAL_ORIGIN
): string {
  const base = origin.replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const urls: string[] = [
    `  <url>\n    <loc>${escapeXml(`${base}/`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${escapeXml(`${base}/track`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>`,
  ];

  for (const product of products) {
    const loc = `${base}/product/${encodeURIComponent(product.id)}`;
    const lastmod = product.updatedAtIso
      ? product.updatedAtIso.slice(0, 10)
      : today;
    const imageUrl = resolveAbsoluteImageUrl(product.imageUrl, product.id, base);
    urls.push(
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.8</priority>',
        '    <image:image>',
        `      <image:loc>${escapeXml(imageUrl)}</image:loc>`,
        `      <image:title>${escapeXml(product.name)}</image:title>`,
        '    </image:image>',
        '  </url>',
      ].join('\n')
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

export function pickSafeRequestOrigin(
  headers: Record<string, string | string[] | undefined>
): string {
  const rawHost = headers['x-forwarded-host'] ?? headers.host;
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost || '').split(',')[0].trim();
  const hostname = host.split(':')[0].toLowerCase();

  if (
    hostname === 'eljokerprint.online' ||
    hostname === 'www.eljokerprint.online' ||
    hostname.endsWith('.vercel.app')
  ) {
    return `https://${host}`;
  }
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${host}`;
  }
  return CANONICAL_ORIGIN;
}
