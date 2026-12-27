import {
  CANONICAL_ORIGIN,
  buildSitemapXml,
  fetchAllSeoProducts,
} from './_lib/seo.js';

type VercelRequest = {
  method?: string;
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

  try {
    const products = await fetchAllSeoProducts();
    const xml = buildSitemapXml(products, CANONICAL_ORIGIN);

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader(
      'Cache-Control',
      'public, s-maxage=3600, stale-while-revalidate=86400'
    );
    return res.status(200).send(xml);
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    return res.status(500).send('Unable to generate sitemap.');
  }
}
