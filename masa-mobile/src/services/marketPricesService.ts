import { siteFetchJson } from '../api/siteApi';
import type { AllMarketData } from '../types/marketPrices';

function isValidMarketPayload(data: AllMarketData | null): data is AllMarketData {
  return Boolean(
    data?.gold?.price24KPerGramQAR && data.silver?.pricePerGramQAR && data.diamond?.avg1CtPriceQAR,
  );
}

/** Live market prices from the website, or null when they cannot be loaded. */
export async function fetchMarketPrices(): Promise<AllMarketData | null> {
  const result = await siteFetchJson<AllMarketData>('/api/market-prices', { timeoutMs: 20_000 });
  return result.ok && isValidMarketPayload(result.data) ? result.data : null;
}
