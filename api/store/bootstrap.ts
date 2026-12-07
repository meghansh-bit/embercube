import {
  DEFAULT_BUNDLES,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
} from '../../server/seed.ts';

type ApiResponse = {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
  end: () => void;
};

type ApiRequest = { method?: string };

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  // Public catalogue is read-only. Never expose admin credentials or private order data here.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.json({
    settings: DEFAULT_SITE_SETTINGS,
    categories: DEFAULT_CATEGORIES,
    products: DEFAULT_PRODUCTS.filter((product) => product.enabled),
    bundles: DEFAULT_BUNDLES.filter((bundle) => bundle.enabled),
  });
}
