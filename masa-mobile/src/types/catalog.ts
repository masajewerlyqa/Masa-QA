export type Product = {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  price: string;
  priceUsd?: number;
  /** False when the current market price could not be loaded and `priceUsd` may be outdated. */
  hasLivePrice?: boolean;
  originalPrice?: string;
  discountLabel?: string;
  isFeatured?: boolean;
  isNew?: boolean;
  inStock?: boolean;
  description?: string;
  storeName?: string;
  brand?: string;
  metal?: string;
  rating?: number;
  reviewCount?: number;
  images?: string[];
  storeId?: string;
};

export type Category = {
  id: string;
  name: string;
};
