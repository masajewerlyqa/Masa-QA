import { useEffect, useState } from 'react';

import { fetchMarketPrices } from '../services/marketPricesService';

/** Live 24K gold price in QAR per gram. Stays null until it loads, or if it cannot be loaded. */
export function useLiveGoldPrice(): number | null {
  const [price, setPrice] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    void fetchMarketPrices().then((data) => {
      if (mounted && data) setPrice(data.gold.price24KPerGramQAR);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return price;
}
