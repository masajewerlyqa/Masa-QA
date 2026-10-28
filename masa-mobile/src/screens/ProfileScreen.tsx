import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  ChevronRight,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DiamondPattern } from '../components/DiamondPattern';
import { MobileFooter } from '../components/MobileFooter';
import { WhatsappFloatingButton } from '../components/support/WhatsappFloatingButton';
import { fontFamily, theme } from '../constants/theme';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../hooks/useAuth';
import { navigateToBecomeSeller } from '../lib/sellerNavigation';
import {
  goAdminDashboard,
  goAuth,
  goCart,
  goNotifications,
  goOrders,
  goSellerDashboard,
  goSettings,
  goSupport,
  goWishlist,
} from '../navigation/routes';
import { signOut } from '../services/authService';
import { getProfileSummary, ProfileSummary } from '../services/profileService';
import type { ProfileRole } from '../services/profileAuthService';
import { useCartStore } from '../stores/cartStore';
import { useNotificationStore } from '../stores/notificationStore';
import { useWishlistStore } from '../stores/wishlistStore';

const PAD_X = 16;

function roleLabel(role: ProfileRole | undefined, t: (key: string) => string): string {
  switch (role) {
    case 'admin':
      return t('account.accountPage.roleLabels.admin');
    case 'seller':
      return t('account.accountPage.roleLabels.seller');
    case 'pending_seller':
      return t('account.accountPage.roleLabels.pending_seller');
    case 'customer':
    default:
      return t('account.accountPage.roleLabels.customer');
  }
}

function initialsOf(name: string | undefined, email: string | undefined): string {
  const source = name?.trim() || email?.split('@')[0] || '';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase() || 'M';
}

/** Account tab: profile header, quick stats, menu, then the site footer (only shown here). */
export function ProfileScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t, isArabic } = useSettings();
  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const cartCount = useCartStore((s) => s.count);
  const wishlistCount = useWishlistStore((s) => s.count);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const luxury = fontFamily(isArabic, 'luxury');
  const body = fontFamily(isArabic, 'body');

  // useFocusEffect (not useEffect) so returning from Settings after a save
  // shows the updated name/phone immediately -- this screen instance is
  // never remounted by a back-navigation, only re-focused.
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      if (!user) setSummary(null);
      else getProfileSummary().then((data) => mounted && setSummary(data));
      return () => {
        mounted = false;
      };
    }, [user]),
  );

  const role = summary?.role;
  const displayName = summary?.fullName?.trim() || user?.email?.split('@')[0] || '';
  const email = summary?.email ?? user?.email ?? '';

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[theme.colors.primary, '#3A1218']}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={[styles.hero, { paddingTop: insets.top + 16 }]}
        >
          <View style={styles.pattern}>
            <DiamondPattern />
          </View>

          {user ? (
            <>
              <View style={styles.heroActions}>
                <Pressable
                  accessibilityLabel={t('account.notifications.title')}
                  onPress={() => goNotifications()}
                  style={styles.heroIconBtn}
                >
                  <Bell color={theme.colors.white} size={20} />
                  {unreadCount > 0 ? <View style={styles.heroDot} /> : null}
                </Pressable>
                <Pressable
                  accessibilityLabel={t('account.accountPage.settings')}
                  onPress={() => goSettings()}
                  style={styles.heroIconBtn}
                >
                  <Settings color={theme.colors.white} size={20} />
                </Pressable>
              </View>

              <View style={styles.identity}>
                <View style={styles.avatar}>
                  <Text style={[styles.avatarText, { fontFamily: luxury }]}>
                    {initialsOf(summary?.fullName, email)}
                  </Text>
                </View>
                <View style={styles.identityText}>
                  <Text numberOfLines={1} style={[styles.name, { fontFamily: luxury }]}>
                    {displayName}
                  </Text>
                  <Text numberOfLines={1} style={[styles.email, { fontFamily: body }]}>
                    {email}
                  </Text>
                  {summary ? (
                    <View style={styles.roleBadge}>
                      <ShieldCheck color={theme.colors.masaGold} size={12} />
                      <Text style={styles.roleText}>{roleLabel(role, t)}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </>
          ) : (
            <View style={styles.guestHero}>
              <View style={styles.guestIcon}>
                <Sparkles color={theme.colors.masaGold} size={26} />
              </View>
              <Text style={[styles.name, styles.center, { fontFamily: luxury }]}>
                {t('profile.guestTitle')}
              </Text>
              <Text style={[styles.email, styles.center, { fontFamily: body }]}>
                {t('profile.guestBody')}
              </Text>
              <View style={styles.guestButtons}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => goAuth({ mode: 'signin' })}
                  style={styles.guestPrimary}
                >
                  <Text style={styles.guestPrimaryText}>{t('auth.register.signIn')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => goAuth({ mode: 'signup', intent: 'buyer' })}
                  style={styles.guestSecondary}
                >
                  <Text style={styles.guestSecondaryText}>{t('profile.createAccount')}</Text>
                </Pressable>
              </View>
            </View>
          )}
        </LinearGradient>

        {user ? (
          <View style={styles.statsCard}>
            <Stat
              count={summary?.ordersCount}
              Icon={Package}
              label={t('account.accountPage.orders')}
              onPress={goOrders}
            />
            <View style={styles.statDivider} />
            <Stat count={wishlistCount} Icon={Heart} label={t('mobileNav.wishlist')} onPress={goWishlist} />
            <View style={styles.statDivider} />
            <Stat count={cartCount} Icon={ShoppingBag} label={t('mobileNav.cart')} onPress={goCart} />
          </View>
        ) : null}

        <View style={styles.body}>
          {/*
            Admins get the admin dashboard, not the seller one. Routing them
            to the seller dashboard sent every admin into "we could not link
            a store to your account" -- correct behaviour from the API (an
            admin has no store), but a dead end in the UI.
          */}
          {user && summary ? (
            role === 'admin' ? (
              <RoleBanner
                body={t('profile.adminBody')}
                Icon={LayoutDashboard}
                onPress={goAdminDashboard}
                title={t('admin.overview.platformOverview')}
              />
            ) : role === 'seller' ? (
              <RoleBanner
                body={t('profile.sellerBody')}
                Icon={LayoutDashboard}
                onPress={goSellerDashboard}
                title={t('seller.overview.dashboard')}
              />
            ) : role === 'pending_seller' ? (
              <RoleBanner
                body={t('profile.pendingBody')}
                Icon={Store}
                onPress={() => void navigateToBecomeSeller()}
                title={t('profile.continueApplication')}
              />
            ) : (
              <RoleBanner
                body={t('appHome.sellBody')}
                Icon={Store}
                onPress={() => void navigateToBecomeSeller()}
                title={t('footer.supportLinks.becomeSeller')}
              />
            )
          ) : null}

          {user ? (
            <MenuGroup title={t('profile.sectionAccount')}>
              <MenuRow Icon={Package} label={t('account.accountPage.orders')} onPress={goOrders} />
              <MenuRow Icon={Heart} label={t('mobileNav.wishlist')} onPress={goWishlist} />
              <MenuRow
                badge={unreadCount}
                Icon={Bell}
                label={t('account.notifications.title')}
                onPress={goNotifications}
              />
              <MenuRow
                hint={
                  summary?.ordersCount
                    ? t('account.accountPage.savedAddressDesc')
                    : t('account.accountPage.noAddressYet')
                }
                Icon={MapPin}
                label={t('account.accountPage.savedAddresses')}
              />
              <MenuRow Icon={Settings} label={t('account.accountPage.settings')} onPress={goSettings} last />
            </MenuGroup>
          ) : null}

          <MenuGroup title={t('profile.sectionHelp')}>
            <MenuRow Icon={LifeBuoy} label={t('navbar.support')} onPress={goSupport} last={!user} />
            {user ? (
              <MenuRow
                danger
                Icon={LogOut}
                label={t('profile.signOut')}
                onPress={() => void signOut()}
                last
              />
            ) : null}
          </MenuGroup>
        </View>

        <MobileFooter />
      </ScrollView>
      <WhatsappFloatingButton />
    </View>
  );
}

function Stat({
  Icon,
  count,
  label,
  onPress,
}: {
  Icon: LucideIcon;
  count: number | undefined;
  label: string;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.stat}>
      <Icon color={theme.colors.primary} size={18} />
      <Text style={styles.statCount}>{count ?? '—'}</Text>
      <Text numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

function RoleBanner({
  Icon,
  title,
  body,
  onPress,
}: {
  Icon: LucideIcon;
  title: string;
  body: string;
  onPress: () => void;
}): React.JSX.Element {
  const { isArabic } = useSettings();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.banner}>
      <View style={styles.bannerIcon}>
        <Icon color={theme.colors.white} size={22} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.bannerTitle, { fontFamily: fontFamily(isArabic, 'luxury') }]}>
          {title}
        </Text>
        <Text style={[styles.bannerBody, { fontFamily: fontFamily(isArabic, 'body') }]}>
          {body}
        </Text>
      </View>
      <ChevronRight
        color={theme.colors.primary}
        size={20}
        style={I18nManager.isRTL ? styles.flip : undefined}
      />
    </Pressable>
  );
}

function MenuGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.groupCard}>{children}</View>
    </View>
  );
}

function MenuRow({
  Icon,
  label,
  hint,
  badge,
  onPress,
  danger,
  last,
}: {
  Icon: LucideIcon;
  label: string;
  hint?: string;
  badge?: number;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
}): React.JSX.Element {
  const { isArabic } = useSettings();
  const color = danger ? '#B42318' : theme.colors.primary;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        last ? null : styles.rowDivider,
        pressed && onPress ? styles.rowPressed : null,
      ]}
    >
      <View style={[styles.rowIcon, danger ? styles.rowIconDanger : null]}>
        <Icon color={color} size={18} />
      </View>
      <View style={styles.flex}>
        <Text
          style={[
            styles.rowLabel,
            danger ? { color } : null,
            { fontFamily: fontFamily(isArabic, 'body') },
          ]}
        >
          {label}
        </Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {badge ? (
        <View style={styles.rowBadge}>
          <Text style={styles.rowBadgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
      {onPress && !danger ? (
        <ChevronRight
          color={theme.colors.masaGray}
          size={18}
          style={I18nManager.isRTL ? styles.flip : undefined}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: theme.colors.masaLight, flex: 1 },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  flip: { transform: [{ rotate: '180deg' }] },
  hero: {
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    paddingBottom: 56,
    paddingHorizontal: PAD_X + 4,
  },
  pattern: { ...StyleSheet.absoluteFillObject, opacity: 0.12 },
  heroActions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginBottom: 12 },
  heroIconBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: theme.radius.full,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  heroDot: {
    backgroundColor: theme.colors.masaGold,
    borderColor: theme.colors.primary,
    borderRadius: 5,
    borderWidth: 1.5,
    height: 10,
    position: 'absolute',
    right: 10,
    top: 10,
    width: 10,
  },
  identity: { alignItems: 'center', flexDirection: 'row', gap: 16 },
  avatar: {
    alignItems: 'center',
    backgroundColor: theme.colors.secondary,
    borderColor: 'rgba(212,175,55,0.8)',
    borderRadius: 38,
    borderWidth: 2,
    height: 76,
    justifyContent: 'center',
    width: 76,
  },
  avatarText: { color: theme.colors.primary, fontSize: 26, lineHeight: 34 },
  identityText: { flex: 1, gap: 4 },
  name: { color: theme.colors.white, fontSize: 22, lineHeight: 30 },
  email: { color: 'rgba(255,255,255,0.78)', fontSize: 13, lineHeight: 19 },
  roleBadge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212,175,55,0.16)',
    borderColor: 'rgba(212,175,55,0.45)',
    borderRadius: theme.radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  roleText: { color: theme.colors.masaGold, fontSize: 11, fontWeight: '700' },
  guestHero: { alignItems: 'center', gap: 8, paddingTop: 16 },
  guestIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    marginBottom: 4,
    width: 64,
  },
  guestButtons: { alignSelf: 'stretch', gap: 10, marginTop: 16 },
  guestPrimary: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 16,
  },
  guestPrimaryText: { color: theme.colors.primary, fontSize: 15, fontWeight: '700' },
  guestSecondary: {
    alignItems: 'center',
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 16,
  },
  guestSecondaryText: { color: theme.colors.white, fontSize: 15, fontWeight: '600' },
  statsCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 20,
    flexDirection: 'row',
    marginHorizontal: PAD_X,
    marginTop: -36,
    paddingVertical: 14,
    ...theme.shadows.lg,
  },
  stat: { alignItems: 'center', flex: 1, gap: 4, paddingHorizontal: 4 },
  statCount: { color: theme.colors.masaDark, fontSize: 20, fontWeight: '700' },
  statLabel: { color: theme.colors.masaGray, fontSize: 12 },
  statDivider: { backgroundColor: theme.colors.border, marginVertical: 6, width: 1 },
  body: { gap: 20, paddingHorizontal: PAD_X, paddingTop: 20 },
  banner: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderColor: 'rgba(212,175,55,0.45)',
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 16,
  },
  bannerIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  bannerTitle: { color: theme.colors.primary, fontSize: 17, lineHeight: 24 },
  bannerBody: { color: theme.colors.masaGray, fontSize: 12, lineHeight: 18 },
  group: { gap: 8 },
  groupTitle: {
    color: theme.colors.masaGray,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    paddingHorizontal: 4,
    textTransform: 'uppercase',
  },
  groupCard: { backgroundColor: theme.colors.white, borderRadius: 18, overflow: 'hidden' },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rowDivider: { borderBottomColor: theme.colors.border, borderBottomWidth: 1 },
  rowPressed: { backgroundColor: theme.colors.masaLight },
  rowIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderRadius: 12,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  rowIconDanger: { backgroundColor: '#FEF3F2' },
  rowLabel: { color: theme.colors.masaDark, fontSize: 15 },
  rowHint: { color: theme.colors.masaGray, fontSize: 12, lineHeight: 17, marginTop: 2 },
  rowBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    justifyContent: 'center',
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  rowBadgeText: { color: theme.colors.white, fontSize: 11, fontWeight: '700' },
});
