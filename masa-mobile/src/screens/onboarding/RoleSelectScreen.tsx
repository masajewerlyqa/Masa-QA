import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Check, ShoppingBag, Store } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily, theme } from '../../constants/theme';
import { useSettings } from '../../context/SettingsContext';
import { enterApp, goAuth, goSellerPlans } from '../../navigation/routes';
import { clearPreRegistrationSellerPlan } from '../../services/pendingSellerPlanStorage';

type Role = 'buyer' | 'seller';

function RoleCard({
  Icon,
  title,
  description,
  selected,
  onPress,
  titleFont,
  bodyFont,
}: {
  Icon: LucideIcon;
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
  titleFont: string;
  bodyFont: string;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.card, selected ? styles.cardSelected : null]}
    >
      <View style={[styles.iconWrap, selected ? styles.iconWrapSelected : null]}>
        <Icon color={selected ? theme.colors.white : theme.colors.primary} size={26} />
      </View>
      <View style={styles.cardText}>
        <Text style={[styles.cardTitle, { fontFamily: titleFont }]}>{title}</Text>
        <Text style={[styles.cardDesc, { fontFamily: bodyFont }]}>{description}</Text>
      </View>
      <View style={[styles.radio, selected ? styles.radioSelected : null]}>
        {selected ? <Check color={theme.colors.white} size={14} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

/** Second step of the welcome flow: buyer or seller, then the matching sign-up path. */
export function RoleSelectScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { t, isArabic } = useSettings();
  const luxury = fontFamily(isArabic, 'luxury');
  const body = fontFamily(isArabic, 'body');
  const [role, setRole] = useState<Role>('buyer');

  const onContinue = (): void => {
    if (role === 'seller') {
      // Seller sign-up requires a plan first; SellerPlans forwards to sign-up.
      goSellerPlans();
      return;
    }
    void clearPreRegistrationSellerPlan();
    goAuth({ mode: 'signup', intent: 'buyer' });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.topRow}>
        <Pressable
          accessibilityLabel={t('onboarding.back')}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <ArrowLeft
            color={theme.colors.primary}
            size={20}
            style={I18nManager.isRTL ? styles.flip : undefined}
          />
        </Pressable>
        <View style={styles.steps}>
          <View style={styles.stepDone} />
          <View style={styles.stepActive} />
          <View style={styles.stepTodo} />
        </View>
        <View style={styles.backBtnSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { fontFamily: luxury }]}>{t('onboarding.roleTitle')}</Text>
        <Text style={[styles.subtitle, { fontFamily: body }]}>{t('onboarding.roleSubtitle')}</Text>

        <View accessibilityRole="radiogroup" style={styles.cards}>
          <RoleCard
            bodyFont={body}
            description={t('onboarding.buyerDesc')}
            Icon={ShoppingBag}
            onPress={() => setRole('buyer')}
            selected={role === 'buyer'}
            title={t('onboarding.buyerTitle')}
            titleFont={luxury}
          />
          <RoleCard
            bodyFont={body}
            description={t('onboarding.sellerDesc')}
            Icon={Store}
            onPress={() => setRole('seller')}
            selected={role === 'seller'}
            title={t('onboarding.sellerTitle')}
            titleFont={luxury}
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={onContinue}
          style={({ pressed }) => [styles.primaryBtn, pressed ? styles.pressed : null]}
        >
          <Text style={styles.primaryBtnText}>{t('onboarding.continue')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => enterApp()}
          style={styles.guestBtn}
        >
          <Text style={styles.guestText}>{t('onboarding.browseGuest')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: theme.colors.masaLight, flex: 1 },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backBtn: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  backBtnSpacer: { width: 44 },
  steps: { flexDirection: 'row', gap: 6 },
  stepDone: { backgroundColor: theme.colors.primary, borderRadius: 2, height: 4, opacity: 0.35, width: 20 },
  stepActive: { backgroundColor: theme.colors.primary, borderRadius: 2, height: 4, width: 32 },
  stepTodo: { backgroundColor: 'rgba(83,28,36,0.15)', borderRadius: 2, height: 4, width: 20 },
  content: { paddingBottom: 24, paddingHorizontal: 24, paddingTop: 32 },
  title: { color: theme.colors.primary, fontSize: 30, lineHeight: 38, marginBottom: 10 },
  subtitle: { color: theme.colors.masaGray, fontSize: 15, lineHeight: 23, marginBottom: 28 },
  cards: { gap: 14 },
  card: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.border,
    borderRadius: 20,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 14,
    padding: 18,
  },
  cardSelected: { borderColor: theme.colors.primary, ...theme.shadows.lg },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: theme.colors.masaLight,
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  iconWrapSelected: { backgroundColor: theme.colors.primary },
  cardText: { flex: 1 },
  cardTitle: { color: theme.colors.masaDark, fontSize: 18, lineHeight: 24, marginBottom: 4 },
  cardDesc: { color: theme.colors.masaGray, fontSize: 13, lineHeight: 19 },
  radio: {
    alignItems: 'center',
    borderColor: 'rgba(83,28,36,0.25)',
    borderRadius: 12,
    borderWidth: 1.5,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  radioSelected: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  footer: { paddingHorizontal: 24 },
  primaryBtn: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 16,
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryBtnText: { color: theme.colors.white, fontSize: 16, fontWeight: '700' },
  guestBtn: { alignItems: 'center', marginTop: 16 },
  guestText: { color: theme.colors.masaGray, fontSize: 14, textDecorationLine: 'underline' },
  pressed: { opacity: 0.88 },
  flip: { transform: [{ rotate: '180deg' }] },
});
