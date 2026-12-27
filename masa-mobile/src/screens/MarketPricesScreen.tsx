import { useCallback, useEffect, useState } from 'react';

import { MarketPricesContent } from '../components/market-prices/MarketPricesContent';
import { MarketingPageScroll } from '../components/page-layout/MarketingPageScroll';
import { fetchMarketPrices } from '../services/marketPricesService';
import type { AllMarketData } from '../types/marketPrices';

export function MarketPricesScreen(): React.JSX.Element {
  const [data, setData] = useState<AllMarketData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setData(await fetchMarketPrices());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <MarketingPageScroll>
      <MarketPricesContent
        data={data}
        loading={loading}
        onRetry={() => void load()}
      />
    </MarketingPageScroll>
  );
}
