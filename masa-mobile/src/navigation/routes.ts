import type { InfoPageKey } from '../constants/infoPages';
import { useSettingsStore } from '../stores/settingsStore';
import { navigationRef } from './navigationRef';
import type { AuthStackParams } from './types';

function navigateWhenReady(action: () => void): void {
  if (navigationRef.isReady()) {
    action();
    return;
  }
  const interval = setInterval(() => {
    if (navigationRef.isReady()) {
      clearInterval(interval);
      action();
    }
  }, 50);
  setTimeout(() => clearInterval(interval), 5000);
}

/**
 * Ends the first-launch welcome flow: drops Welcome/RoleSelect from the stack
 * so back never returns to them, and lands on the marketplace.
 */
export function enterApp(): void {
  useSettingsStore.getState().setOnboarded(true);
  navigateWhenReady(() => {
    navigationRef.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  });
}

export function goHome(): void {
  if (!useSettingsStore.getState().onboarded) {
    enterApp();
    return;
  }
  navigateWhenReady(() => {
    navigationRef.navigate('MainTabs', { screen: 'Home' });
  });
}

export function goRoleSelect(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('RoleSelect');
  });
}

export function goDiscover(options?: { category?: string }): void {
  navigateWhenReady(() => {
    navigationRef.navigate('MainTabs', {
      screen: 'Discover',
      params: options?.category ? { category: options.category } : undefined,
    });
  });
}

export function goWishlist(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('MainTabs', { screen: 'Wishlist' });
  });
}

export function goCart(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('MainTabs', { screen: 'Cart' });
  });
}

export function goProfile(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('MainTabs', { screen: 'Profile' });
  });
}

export function goProduct(productId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Product', { productId });
  });
}

export function goAuth(params?: AuthStackParams): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Auth', params);
  });
}

export function goTools(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Tools');
  });
}

export function goSupport(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Support');
  });
}

export function goNotifications(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Notifications');
  });
}

export function goAdvisor(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Advisor');
  });
}

export function goZakat(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Zakat');
  });
}

export function goSellGold(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellGold');
  });
}

export function goMarketPrices(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('MarketPrices');
  });
}

export function goSellerPlans(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerPlans');
  });
}

export function goSellerApplication(params?: { view?: 'existing' }): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerApplication', params);
  });
}

export function goSellerDashboard(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerDashboard');
  });
}

export function goSellerApplicationSuccess(planId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerApplicationSuccess', { planId });
  });
}

export function goCheckout(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Checkout');
  });
}

/**
 * Order placed, not paid: the courier collects at delivery, so this confirms
 * the order rather than a payment.
 */
export function goOrderPlaced(orderId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('PaymentSuccess', { orderId });
  });
}

export function goInfo(page: { pageKey: InfoPageKey }): void {
  navigateWhenReady(() => {
    if (page.pageKey === 'marketPrices') {
      navigationRef.navigate('MarketPrices');
      return;
    }
    navigationRef.navigate('Info', { pageKey: page.pageKey });
  });
}

export function goDashboard(): void {
  goSellerDashboard();
}

export function goOrders(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Orders');
  });
}

export function goOrderDetail(orderId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('OrderDetail', { orderId });
  });
}

export function goSettings(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('Settings');
  });
}

export function goAdminDashboard(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('AdminDashboard');
  });
}

export function goAdminList(
  section: 'orders' | 'products' | 'stores' | 'sellers',
): void {
  navigateWhenReady(() => {
    navigationRef.navigate('AdminList', { section });
  });
}

export function goSellerProductForm(productId?: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerProductForm', { productId });
  });
}

export function goSellerOrderDetail(orderId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerOrderDetail', { orderId });
  });
}

export function goSellerSettings(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerSettings');
  });
}

export function goSellerAvailability(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerAvailability');
  });
}

export function goSellerPolicies(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerPolicies');
  });
}

export function goSellerReviews(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('SellerReviews');
  });
}

export function goAdminApplicationDetail(applicationId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('AdminApplicationDetail', { applicationId });
  });
}

export function goAdminReviews(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('AdminReviews');
  });
}

export function goAdminPromo(): void {
  navigateWhenReady(() => {
    navigationRef.navigate('AdminPromo');
  });
}

export function goStoreProfile(storeId: string): void {
  navigateWhenReady(() => {
    navigationRef.navigate('StoreProfile', { storeId });
  });
}
