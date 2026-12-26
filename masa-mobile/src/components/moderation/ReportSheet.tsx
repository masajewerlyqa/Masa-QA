import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MasaButton } from '../MasaButton';
import { theme } from '../../constants/theme';
import { textStyle } from '../../constants/typography';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../hooks/useAuth';
import { goAuth } from '../../navigation/routes';
import {
  REPORT_REASONS,
  blockUser,
  reportContent,
  type ReportReason,
  type ReportTargetType,
} from '../../services/moderationService';

export type ReportTarget = {
  type: ReportTargetType;
  id: string;
  author?: { id: string; name: string | null } | null;
};

type ReportSheetProps = {
  target: ReportTarget | null;
  onClose: () => void;
  onReported?: (target: ReportTarget) => void;
  onBlocked?: (userId: string) => void;
};

const REASON_KEYS: Record<ReportReason, string> = {
  spam: 'moderation.reasonSpam',
  abusive: 'moderation.reasonAbusive',
  misleading: 'moderation.reasonMisleading',
  other: 'moderation.reasonOther',
};

const TITLE_KEYS: Record<ReportTargetType, string> = {
  review: 'moderation.reportReview',
  product: 'moderation.reportListing',
  store: 'moderation.reportStore',
};

export function ReportSheet({
  target,
  onClose,
  onReported,
  onBlocked,
}: ReportSheetProps): React.JSX.Element {
  const { t, isArabic } = useSettings();
  const { user } = useAuth();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setReason(null);
    setDetails('');
    setSending(false);
  }, [target?.type, target?.id]);

  useEffect(() => {
    if (target && !user) {
      onClose();
      goAuth();
    }
  }, [target, user, onClose]);

  const canBlock = Boolean(target?.author?.id && user && target.author.id !== user.id);

  const submit = async (): Promise<void> => {
    if (!target || !user || !reason) return;
    setSending(true);
    const result = await reportContent({
      reporterId: user.id,
      targetType: target.type,
      targetId: target.id,
      reason,
      details,
    });
    setSending(false);
    if (!result.ok) {
      Alert.alert(t('moderation.failed'));
      return;
    }
    onReported?.(target);
    onClose();
    Alert.alert(t('moderation.thanksTitle'), t('moderation.thanksBody'));
  };

  const confirmBlock = (): void => {
    const author = target?.author;
    if (!target || !user || !author) return;
    Alert.alert(t('moderation.blockConfirmTitle'), t('moderation.blockConfirmBody'), [
      { text: t('moderation.cancel'), style: 'cancel' },
      {
        text: t('moderation.block'),
        style: 'destructive',
        onPress: () => {
          void blockUser({ blockerId: user.id, blockedId: author.id, reviewId: target.id }).then(
            (result) => {
              if (!result.ok) {
                Alert.alert(t('moderation.failed'));
                return;
              }
              onBlocked?.(author.id);
              onClose();
              Alert.alert(t('moderation.blockedTitle'), t('moderation.thanksBody'));
            },
          );
        },
      },
    ]);
  };

  const blockLabel = target?.author?.name
    ? t('moderation.blockUser').replace('{name}', target.author.name)
    : t('moderation.blockUserFallback');

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={Boolean(target && user)}
    >
      <Pressable
        accessibilityLabel={t('moderation.cancel')}
        onPress={onClose}
        style={styles.backdrop}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={[textStyle(isArabic, 'cardTitle'), styles.title]}>
            {target ? t(TITLE_KEYS[target.type]) : ''}
          </Text>
          <Text style={[textStyle(isArabic, 'body'), styles.subtitle]}>
            {t('moderation.whyReporting')}
          </Text>

          <View style={styles.reasons}>
            {REPORT_REASONS.map((value) => {
              const active = reason === value;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  key={value}
                  onPress={() => setReason(value)}
                  style={[styles.reason, active ? styles.reasonActive : null]}
                >
                  <Text style={[textStyle(isArabic, 'body'), active ? styles.reasonTextActive : null]}>
                    {t(REASON_KEYS[value])}
                  </Text>
                  <Ionicons
                    color={active ? theme.colors.primary : theme.colors.masaGray}
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                  />
                </Pressable>
              );
            })}
          </View>

          <TextInput
            maxLength={1000}
            multiline
            onChangeText={setDetails}
            placeholder={t('moderation.detailsPlaceholder')}
            placeholderTextColor={theme.colors.masaGray}
            style={[styles.details, { textAlign: isArabic ? 'right' : 'left' }]}
            value={details}
          />

          <MasaButton
            disabled={!reason || sending}
            label={sending ? t('moderation.sending') : t('moderation.submit')}
            onPress={() => void submit()}
          />

          {canBlock ? (
            <Pressable accessibilityRole="button" onPress={confirmBlock} style={styles.blockRow}>
              <Ionicons color={theme.colors.primary} name="person-remove-outline" size={18} />
              <Text style={[textStyle(isArabic, 'body'), styles.blockText]}>{blockLabel}</Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    gap: 12,
    paddingBottom: 36,
    paddingHorizontal: 20,
    paddingTop: 10,
    marginTop: 'auto',
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    height: 4,
    marginBottom: 4,
    width: 40,
  },
  title: { color: theme.colors.primary },
  subtitle: { color: theme.colors.masaGray },
  reasons: {
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  reason: {
    alignItems: 'center',
    borderBottomColor: theme.colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  reasonActive: { backgroundColor: 'rgba(83, 28, 36, 0.05)' },
  reasonTextActive: { color: theme.colors.primary, fontWeight: '600' },
  details: {
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    color: theme.colors.masaDark,
    minHeight: 72,
    paddingHorizontal: 14,
    paddingVertical: 10,
    textAlignVertical: 'top',
  },
  blockRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  blockText: { color: theme.colors.primary, fontWeight: '600' },
});
