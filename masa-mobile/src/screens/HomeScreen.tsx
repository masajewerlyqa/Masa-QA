import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Bell,
  Calculator,
  ChevronRight,
  Coins,
  Gem,
  Search,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  I18nManager,
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductCard } from '../components/ProductCard';
import { WhatsappFloatingButton } from '../components/support/WhatsappFloatingButton';
import { ProductSkeletonGrid } from '../components/ui/ProductSkeleton';
import { webAssets } from '../constants/assets';
import { fontFamily, theme } from '../constants/theme';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../hooks/useAuth';
import { navigateToBecomeSeller } from '../lib/sellerNavigation';
import {
  goAdvisor,
  goDiscover,
  goMarketPrices,
  goNotifications,
  goProduct,
  goSellGold,
  goStoreProfile,
  goZakat,
} from '../navigation/routes';
import {
  getBestSellerProducts,
  getDiscountedProducts,
  getDiscoverProductsResult,
  getProductCategories,
} from '../services/productService';
import { useNotificationStore } from '../stores/notificationStore';
import { Category, Product } from '../types/catalog';

const PAD_X = 16;
const CAROUSEL_CARD_WIDTH = 164;

function SectionHeader({
  title,
  actionLabel,
  onAction,
  titleFont,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  titleFont: string;
}): React.JSX.Element {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { fontFamily: titleFont }]}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable hitSlop={8} onPress={onAction}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ProductCarousel({ products }: { products: Product[] }): React.JSX.Element {
  return (
    <FlatList
      contentContainerStyle={styles.carousel}
      data={products}
      horizontal
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <ProductCard
          onPress={() => goProduct(item.id)}
          product={item}
          width={CAROUSEL_CARD_WIDTH}
        />
      )}
      showsHorizontalScrollIndicator={false}
    />
  );
}

/** App home: the marketplace itself (search, categories, best sellers), not the web landing page. */
export function HomeScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { t, isArabic, setSearchQuery } = useSettings();
  const { user } = useAuth();
  const luxury = fontFamily(isArabic, 'luxury');
  const body = fontFamily(isArabic, 'body');

  const [query, setQuery] = useState('');
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const startNotifications = useNotificationStore((s) => s.start);

  // Home has its own header instead of MobileTopBar, so it keeps the
  // notification badge live itself (the store dedupes subscriptions). Home
  // stays mounted across sign-in/out, so this re-runs per user.
  const userId = user?.id;
  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;
    void (async () => {
      const cleanup = await startNotifications();
      if (cancelled) cleanup();
      else stop = cleanup;
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [startNotifications, userId]);

  // Never rejects: a failed main feed sets `failed`; the optional sections
  // (best sellers, offers, categories) just stay hidden when their query fails.
  const load = useCallback(async (): Promise<void> => {
    try {
      const [best, discounted, newest, categoryRows] = await Promise.all([
        getBestSellerProducts(10),
        getDiscountedProducts(10),
        getDiscoverProductsResult(24),
        getProductCategories(),
      ]);
      setBestSellers(best);
      setOffers(discounted);
      setLatest(newest.products);
      setCategories(categoryRows);
      setFailed(newest.failed);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load().then(() => setLoading(false));
  }, [load]);

  const onRefresh = useCallback(async (): Promise<void> => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onRetry = useCallback(async (): Promise<void> => {
    setLoading(true);
    await load();
    setLoading(false);
  }, [load]);

  const submitSearch = (): void => {
    setSearchQuery(query.trim());
    goDiscover();
  };

  const categoryThumbs = useMemo(() => {
    const thumbs = new Map<string, string>();
    for (const product of latest) {
      if (!thumbs.has(product.category)) thumbs.set(product.category, product.imageUrl);
    }
    return thumbs;
  }, [latest]);

  const stores = useMemo(() => {
    const seen = new Map<string, string>();
    for (const product of latest) {
      if (product.storeId && product.storeName && !seen.has(product.storeId)) {
        seen.set(product.storeId, product.storeName);
      }
    }
    return Array.from(seen, ([id, name]) => ({ id, name })).slice(0, 10);
  }, [latest]);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ??
    user?.email?.split('@')[0];

  // Categories are stored by their English name; show the translated label
  // when the dictionary has one.
  const categoryLabel = (category: Category): string => {
    const key = `marketplace.categories.${category.id}`;
    const label = t(key);
    return label === key ? category.name : label;
  };

  const isRtl = I18nManager.isRTL;
  const hasOffers = offers.length > 0;
  const tools: { label: string; Icon: LucideIcon; onPress: () => void }[] = [
    { label: t('appHome.toolAdvisor'), Icon: Sparkles, onPress: goAdvisor },
    { label: t('appHome.toolPrices'), Icon: TrendingUp, onPress: goMarketPrices },
    { label: t('appHome.toolZakat'), Icon: Calculator, onPress: goZakat },
    { label: t('appHome.toolSell'), Icon: Coins, onPress: goSellGold },
  ];

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.greeting}>
            <Text numberOfLines={1} style={[styles.greetingSmall, { fontFamily: body }]}>
              {displayName ? `${t('appHome.greetingUser')} ${displayName}` : t('appHome.greetingGuest')}
            </Text>
            <Text numberOfLines={1} style={[styles.greetingBig, { fontFamily: luxury }]}>
              {t('appHome.tagline')}
            </Text>
          </View>
          <Pressable
            accessibilityLabel={t('account.notifications.title')}
            onPress={() => goNotifications()}
            style={styles.bellBtn}
          >
            <Bell color={theme.colors.primary} size={20} />
            {unreadCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <Search color={theme.colors.masaGray} size={18} />
          <TextInput
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            placeholder={t('appHome.searchPlaceholder')}
            placeholderTextColor={theme.colors.masaGray}
            returnKeyType="search"
            style={[styles.searchInput, { fontFamily: body }]}
            value={query}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[theme.colors.primary]}
            onRefresh={() => void onRefresh()}
            refreshing={refreshing}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => goDiscover()} style={styles.bannerWrap}>
          <ImageBackground
            imageStyle={styles.bannerImage}
            resizeMode="cover"
            source={webAssets.heroBackground}
            style={styles.banner}
          >
            <LinearGradient
              colors={['rgba(83,28,36,0.95)', 'rgba(83,28,36,0.7)', 'rgba(83,28,36,0.15)']}
              // Dark end sits under the text, which is on the right in RTL.
              end={{ x: isRtl ? 0 : 1, y: 0 }}
              start={{ x: isRtl ? 1 : 0, y: 0 }}
              style={[StyleSheet.absoluteFill, styles.bannerImage]}
            />
            <Text style={styles.bannerEyebrow}>
              {t(hasOffers ? 'home.exclusiveOffers' : 'appHome.marketEyebrow')}
            </Text>
            <Text style={[styles.bannerTitle, { fontFamily: luxury }]}>
              {t(hasOffers ? 'appHome.bannerTitle' : 'appHome.marketTitle')}
            </Text>
            <View style={styles.bannerCta}>
              <Text style={styles.bannerCtaText}>
                {t(hasOffers ? 'appHome.bannerCta' : 'appHome.marketCta')}
              </Text>
              <ArrowRight
                color={theme.colors.primary}
                size={14}
                style={isRtl ? styles.flip : undefined}
              />
            </View>
          </ImageBackground>
        </Pressable>

        <View style={styles.toolsRow}>
          {tools.map(({ label, Icon, onPress }) => (
            <Pressable key={label} onPress={() => onPress()} style={styles.tool}>
              <View style={styles.toolIcon}>
                <Icon color={theme.colors.primary} size={22} />
              </View>
              <Text numberOfLines={2} style={[styles.toolLabel, { fontFamily: body }]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {categories.length > 0 ? (
          <>
            <SectionHeader
              actionLabel={t('appHome.seeAll')}
              onAction={() => goDiscover()}
              title={t('appHome.categories')}
              titleFont={luxury}
            />
            <FlatList
              contentContainerStyle={styles.carousel}
              data={categories}
              horizontal
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const thumb = categoryThumbs.get(item.name);
                return (
                  <Pressable
                    onPress={() => goDiscover({ category: item.id })}
                    style={styles.category}
                  >
                    <View style={styles.categoryCircle}>
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={styles.categoryImage} />
                      ) : (
                        <Gem color={theme.colors.primary} size={24} />
                      )}
                    </View>
                    <Text numberOfLines={1} style={[styles.categoryLabel, { fontFamily: body }]}>
                      {categoryLabel(item)}
                    </Text>
                  </Pressable>
                );
              }}
              showsHorizontalScrollIndicator={false}
            />
          </>
        ) : null}

        {loading ? (
          <View style={styles.padded}>
            <ProductSkeletonGrid count={4} />
          </View>
        ) : (
          <>
            {bestSellers.length > 0 ? (
              <>
                <SectionHeader
                  actionLabel={t('appHome.seeAll')}
                  onAction={() => goDiscover()}
                  title={t('appHome.bestSellers')}
                  titleFont={luxury}
                />
                <ProductCarousel products={bestSellers} />
              </>
            ) : null}

            {hasOffers ? (
              <>
                <SectionHeader
                  actionLabel={t('appHome.seeAll')}
                  onAction={() => goDiscover()}
                  title={t('appHome.offers')}
                  titleFont={luxury}
                />
                <ProductCarousel products={offers} />
              </>
            ) : null}

            {stores.length > 0 ? (
              <>
                <SectionHeader title={t('appHome.stores')} titleFont={luxury} />
                <FlatList
                  contentContainerStyle={styles.carousel}
                  data={stores}
                  horizontal
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <Pressable onPress={() => goStoreProfile(item.id)} style={styles.storeChip}>
                      <Store color={theme.colors.primary} size={16} />
                      <Text numberOfLines={1} style={[styles.storeName, { fontFamily: body }]}>
                        {item.name}
                      </Text>
                    </Pressable>
                  )}
                  showsHorizontalScrollIndicator={false}
                />
              </>
            ) : null}

            {latest.length > 0 ? (
              <>
                <SectionHeader
                  actionLabel={t('appHome.seeAll')}
                  onAction={() => goDiscover()}
                  title={t('appHome.newArrivals')}
                  titleFont={luxury}
                />
                <View style={styles.grid}>
                  {latest.slice(0, 8).map((item) => (
                    <View key={item.id} style={styles.gridItem}>
                      <ProductCard onPress={() => goProduct(item.id)} product={item} />
                    </View>
                  ))}
                </View>
              </>
            ) : failed ? (
              <View style={styles.stateBox}>
                <Text style={[styles.stateTitle, { fontFamily: luxury }]}>
                  {t('appHome.errorTitle')}
                </Text>
                <Text style={[styles.empty, { fontFamily: body }]}>{t('appHome.errorBody')}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void onRetry()}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryText}>{t('appHome.retry')}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.stateBox}>
                <Text style={[styles.empty, { fontFamily: body }]}>{t('appHome.empty')}</Text>
              </View>
            )}
          </>
        )}

        <Pressable onPress={() => void navigateToBecomeSeller()} style={styles.sellCard}>
          <View style={styles.sellIcon}>
            <Store color={theme.colors.white} size={22} />
          </View>
          <View style={styles.sellText}>
            <Text style={[styles.sellTitle, { fontFamily: luxury }]}>{t('appHome.sellTitle')}</Text>
            <Text style={[styles.sellBody, { fontFamily: body }]}>{t('appHome.sellBody')}</Text>
          </View>
          <ChevronRight
            color={theme.colors.primary}
            size={20}
            style={isRtl ? styles.flip : undefined}
          />
        </Pressable>
      </ScrollView>

      <WhatsappFloatingButton />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: theme.colors.background, flex: 1 },
  header: {
    backgroundColor: theme.colors.background,
    paddingBottom: 12,
    paddingHorizontal: PAD_X,
  },
  headerRow: { alignItems: 'center', flexDirection: 'row', gap: 12, marginBottom: 12 },
  greeting: { flex: 1 },
  greetingSmall: { color: theme.colors.masaGray, fontSize: 13, lineHeight: 18 },
  greetingBig: { color: theme.colors.primary, fontSize: 22, lineHeight: 30 },
  bellBtn: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderRadius: theme.radius.full,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  bellBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    height: 16,
    justifyContent: 'center',
    minWidth: 16,
    paddingHorizontal: 3,
    position: 'absolute',
    right: 4,
    top: 4,
  },
  bellBadgeText: { color: theme.colors.white, fontSize: 9, fontWeight: '700' },
  searchBar: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  searchInput: { color: theme.colors.foreground, flex: 1, fontSize: 14, paddingVertical: 0 },
  scroll: { paddingBottom: 96, paddingTop: 4 },
  padded: { paddingHorizontal: PAD_X },
  bannerWrap: { marginHorizontal: PAD_X },
  banner: { justifyContent: 'center', minHeight: 164, padding: 20 },
  bannerImage: { borderRadius: 20 },
  bannerEyebrow: {
    color: theme.colors.masaGold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  bannerTitle: {
    color: theme.colors.white,
    fontSize: 21,
    lineHeight: 28,
    marginBottom: 14,
    maxWidth: 230,
  },
  bannerCta: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.full,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  bannerCtaText: { color: theme.colors.primary, fontSize: 13, fontWeight: '700' },
  toolsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingHorizontal: PAD_X,
  },
  tool: { alignItems: 'center', gap: 8, width: '23%' },
  toolIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderRadius: 18,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  toolLabel: { color: theme.colors.masaDark, fontSize: 11, lineHeight: 15, textAlign: 'center' },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 28,
    paddingHorizontal: PAD_X,
  },
  sectionTitle: { color: theme.colors.primary, fontSize: 20, lineHeight: 28 },
  sectionAction: { color: theme.colors.masaGray, fontSize: 13, fontWeight: '600' },
  carousel: { gap: 12, paddingHorizontal: PAD_X },
  category: { alignItems: 'center', gap: 8, width: 72 },
  categoryCircle: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderColor: 'rgba(212,175,55,0.5)',
    borderRadius: 34,
    borderWidth: 1.5,
    height: 68,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 68,
  },
  categoryImage: { height: '100%', width: '100%' },
  categoryLabel: { color: theme.colors.masaDark, fontSize: 12 },
  storeChip: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    maxWidth: 200,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  storeName: { color: theme.colors.masaDark, flexShrink: 1, fontSize: 13 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: PAD_X,
    rowGap: 12,
  },
  gridItem: { width: '48.5%' },
  stateBox: { alignItems: 'center', gap: 8, paddingHorizontal: 32, paddingVertical: 32 },
  stateTitle: { color: theme.colors.primary, fontSize: 18, lineHeight: 26, textAlign: 'center' },
  empty: { color: theme.colors.masaGray, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  retryBtn: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.full,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 24,
  },
  retryText: { color: theme.colors.white, fontSize: 14, fontWeight: '700' },
  sellCard: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderRadius: 20,
    flexDirection: 'row',
    gap: 14,
    marginHorizontal: PAD_X,
    marginTop: 28,
    padding: 16,
  },
  sellIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  sellText: { flex: 1 },
  sellTitle: { color: theme.colors.primary, fontSize: 17, lineHeight: 24 },
  sellBody: { color: theme.colors.masaGray, fontSize: 12, lineHeight: 18 },
  flip: { transform: [{ rotate: '180deg' }] },
});
