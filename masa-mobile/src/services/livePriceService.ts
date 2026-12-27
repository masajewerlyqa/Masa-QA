import { sitePostJson, sitePostJsonAuthed } from '../api/siteApi';
import { getSupabase } from '../api/client';

export type LivePrice = { price: number; originalPrice: number | null };

const MAX_IDS_PER_REQUEST = 100;

/**
 * Prices follow the live gold, silver and diamond market and are calculated on
 * the server, which is also what an order is charged at. `products.price` is
 * only the value from the last time the seller saved the product.
 */
export async function getLivePrices(ids: string[]): Promise<Record<string, LivePrice>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return {};

  const { data } = await getSupabase().auth.getSession();
  const post = data.session ? sitePostJsonAuthed : sitePostJson;
  const batches: string[][] = [];
  for (let i = 0; i < unique.length; i += MAX_IDS_PER_REQUEST) {
    batches.push(unique.slice(i, i + MAX_IDS_PER_REQUEST));
  }
  const results = await Promise.all(
    batches.map((batch) =>
      post<{ prices?: Record<string, LivePrice> }>('/api/products/prices', { ids: batch }),
    ),
  );
  return Object.assign({}, ...results.map((r) => (r.ok ? (r.data.prices ?? {}) : {})));
}
