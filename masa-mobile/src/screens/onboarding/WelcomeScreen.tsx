import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, BadgeCheck, Gem, Lock } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import {
  Animated,
  I18nManager,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { webAssets } from '../../constants/assets';
import { fontFamily, theme } from '../../constants/theme';
import { useSettings } from '../../context/SettingsContext';
import { enterApp, goAuth, goRoleSelect } from '../../navigation/routes';

/** First-launch splash: replaces the web marketing home as the app's entry point. */
export function WelcomeScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isFocused = useIsFocused();
  const { t, isArabic, language, setLanguage } = useSettings();
  const luxury = fontFamily(isArabic, 'luxury');
  const body = fontFamily(isArabic, 'body');
  const compact = height < 700;

  const reveal = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(reveal, {
      toValue: 1,
      duration: 700,
      delay: 150,
      useNativeDriver: true,
    }).start();
  }, [reveal]);

  const trust = [
    { Icon: Lock, label: t('onboarding.trustPayments') },
    { Icon: BadgeCheck, label: t('onboarding.trustSellers') },
    { Icon: Gem, label: t('onboarding.trustAuthentic') },
  ];

  return (
    <ImageBackground resizeMode="cover" source={webAssets.heroBackground} style={styles.root}>
      {/* This screen stays mounted under RoleSelect/Auth; only force light icons while visible. */}
      {isFocused ? <StatusBar style="light" /> : null}
      <LinearGradient
        colors={['rgba(40,10,15,0.55)', 'rgba(40,10,15,0.15)', 'rgba(83,28,36,0.88)', '#3A1218']}
        locations={[0, 0.3, 0.68, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Scrolls only when content exceeds the screen (small phones, large text). */}
      <ScrollView
        bounces={false}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.top, { paddingTop: insets.top + 16 }]}>
          <Image resizeMode="contain" source={webAssets.logoFooter} style={styles.logo} />
          <Pressable
            accessibilityLabel={t(language === 'ar' ? 'common.english' : 'common.arabic')}
            accessibilityRole="button"
            onPress={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
            style={styles.langBtn}
          >
            <Text style={styles.langText}>{language === 'ar' ? 'EN' : 'ع'}</Text>
          </Pressable>
        </View>

        <Animated.View
          style={[
            styles.bottom,
            { paddingBottom: insets.bottom + 24 },
            {
              opacity: reveal,
              transform: [
                { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
              ],
            },
          ]}
        >
          <Text style={[styles.eyebrow, { fontFamily: body }]}>
            {t('onboarding.welcomeEyebrow')}
          </Text>
          <Text
            style={[styles.title, compact ? styles.titleCompact : null, { fontFamily: luxury }]}
          >
            {t('onboarding.welcomeTitle')}
          </Text>
          <Text style={[styles.body, { fontFamily: body }]}>{t('onboarding.welcomeBody')}</Text>

          <View style={styles.trustRow}>
            {trust.map(({ Icon, label }) => (
              <View key={label} style={styles.trustItem}>
                <Icon color={theme.colors.masaGold} size={16} />
                <Text style={styles.trustLabel}>{label}</Text>
              </View>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => goRoleSelect()}
            style={({ pressed }) => [styles.primaryBtn, pressed ? styles.pressed : null]}
          >
            <Text style={styles.primaryBtnText}>{t('onboarding.getStarted')}</Text>
            <ArrowRight
              color={theme.colors.primary}
              size={18}
              style={I18nManager.isRTL ? styles.flip : undefined}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => goAuth({ mode: 'signin' })}
            style={({ pressed }) => [styles.secondaryBtn, pressed ? styles.pressed : null]}
          >
            <Text style={styles.secondaryBtnText}>{t('onboarding.haveAccount')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => enterApp()}
            style={styles.guestBtn}
          >
            <Text style={styles.guestText}>{t('onboarding.browseGuest')}</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: theme.colors.primary, flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  top: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  logo: { height: 44, width: 140 },
  langBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: theme.radius.full,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  langText: { color: theme.colors.white, fontSize: 13, fontWeight: '700' },
  bottom: { paddingHorizontal: 24 },
  eyebrow: {
    color: theme.colors.masaGold,
    fontSize: 12,
    letterSpacing: 2,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  title: { color: theme.colors.white, fontSize: 34, lineHeight: 42, marginBottom: 12 },
  titleCompact: { fontSize: 28, lineHeight: 36 },
  body: { color: 'rgba(255,255,255,0.82)', fontSize: 15, lineHeight: 23, marginBottom: 20 },
  trustRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 28 },
  trustItem: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  trustLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  primaryBtn: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryBtnText: { color: theme.colors.primary, fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    alignItems: 'center',
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  guestBtn: { alignItems: 'center', marginTop: 18 },
  guestText: { color: 'rgba(255,255,255,0.75)', fontSize: 14, textDecorationLine: 'underline' },
  pressed: { opacity: 0.85 },
  flip: { transform: [{ rotate: '180deg' }] },
});
