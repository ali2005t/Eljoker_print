import { IMAGES } from '../data/catalog';
import type { StorefrontProduct } from '../types/store';

export const CANONICAL_ORIGIN = 'https://eljokerprint.online';
const DYNAMIC_LDJSON_ID = 'dynamic-seo-ldjson';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setDynamicJsonLd(data: Record<string, unknown> | null): void {
  const existing = document.getElementById(DYNAMIC_LDJSON_ID);
  if (!data) {
    existing?.remove();
    return;
  }
  const script =
    existing instanceof HTMLScriptElement ? existing : document.createElement('script');
  script.id = DYNAMIC_LDJSON_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  if (!existing) {
    document.head.appendChild(script);
  }
}

function toAbsoluteImageUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.startsWith('data:')) {
    return `${CANONICAL_ORIGIN}${IMAGES.ogShowcase}`;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${CANONICAL_ORIGIN}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export function applyProductSeo(product: StorefrontProduct, brandName: string): void {
  const url = `${CANONICAL_ORIGIN}/product/${encodeURIComponent(product.id)}`;
  const image = toAbsoluteImageUrl(product.image);
  const priceLabel = (product.priceLabel || '').trim();
  const priceText =
    priceLabel ||
    (product.price > 0
      ? `${Math.round(product.price).toLocaleString('en-US')} جنيه`
      : '');

  const title = priceText
    ? `${product.name} — ${priceText} | ${brandName}`
    : `${product.name} | ${brandName}`;

  const description = [
    priceText ? `السعر: ${priceText}.` : '',
    product.details || '',
    product.summary || '',
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);

  document.title = title;
  upsertCanonical(url);
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:type', 'product');
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:image', image);
  upsertMeta('property', 'og:image:alt', `${product.name} - ${brandName}`);
  upsertMeta('name', 'twitter:url', url);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);

  if (product.price > 0) {
    upsertMeta('property', 'product:price:amount', product.price.toFixed(2));
    upsertMeta('property', 'product:price:currency', 'EGP');
  } else {
    removeMeta('property', 'product:price:amount');
    removeMeta('property', 'product:price:currency');
  }

  const productNode: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: product.summary || product.details || description,
    image: [image],
    url,
    sku: product.id,
    category: product.category || 'منتجات الجوكر برنت',
    brand: {
      '@type': 'Brand',
      name: brandName,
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
        name: brandName,
        url: `${CANONICAL_ORIGIN}/`,
      },
    };
  }

  setDynamicJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      productNode,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'الرئيسية',
            item: `${CANONICAL_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'منتجاتنا',
            item: `${CANONICAL_ORIGIN}/#products`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: url,
          },
        ],
      },
    ],
  });
}

export function applyDefaultSeo(
  title: string,
  description: string,
  path = '/'
): void {
  const url = `${CANONICAL_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
  const image = `${CANONICAL_ORIGIN}${IMAGES.ogShowcase}`;

  document.title = title;
  upsertCanonical(url);
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:image', image);
  upsertMeta('name', 'twitter:url', url);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);
  removeMeta('property', 'product:price:amount');
  removeMeta('property', 'product:price:currency');
  setDynamicJsonLd(null);
}
