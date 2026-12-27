import {
  CANONICAL_ORIGIN,
  fetchSeoProductById,
  injectProductSeoIntoHtml,
  isValidProductId,
  pickSafeRequestOrigin,
} from './_lib/seo.js';

type VercelRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
};
type VercelResponse = {
  status(code: number): VercelResponse;
  send(body: string): void;
  setHeader(name: string, value: string): void;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method not allowed');
  }

  const rawId = req.query?.id;
  const productId = (Array.isArray(rawId) ? rawId[0] : rawId || '').trim();
  const fetchOrigin = pickSafeRequestOrigin(req.headers);

  try {
    const htmlRes = await fetch(`${fetchOrigin}/index.html`, {
      headers: { Accept: 'text/html' },
    });
    if (!htmlRes.ok) {
      return res.status(502).send('Unable to load application shell.');
    }
    const baseHtml = await htmlRes.text();

    let finalHtml = baseHtml;
    if (isValidProductId(productId)) {
      const product = await fetchSeoProductById(productId);
      if (product) {
        finalHtml = injectProductSeoIntoHtml(baseHtml, product, CANONICAL_ORIGIN);
      }
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Cache-Control',
      'public, s-maxage=300, stale-while-revalidate=600'
    );
    return res.status(200).send(finalHtml);
  } catch (error) {
    console.error('OG product render failed:', error);
    return res.status(500).send('Unable to render product page.');
  }
}
