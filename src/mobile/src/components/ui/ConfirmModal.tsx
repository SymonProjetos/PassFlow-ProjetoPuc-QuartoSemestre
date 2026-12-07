import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing } from '@/theme';

type ConfirmVariant = 'danger' | 'accent' | 'primary';

const BADGE_BG: Record<ConfirmVariant, string> = {
  danger: colors.danger,
  accent: colors.accent,
  primary: colors.primary,
};

const BADGE_FG: Record<ConfirmVariant, string> = {
  danger: colors.primaryText,
  accent: colors.accentText,
  primary: colors.primaryText,
};

/** Modal reutilizável para confirmações de ações sensíveis ou destrutivas (RF-103, RF-116). */
export function ConfirmModal({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  confirmVariant = 'danger',
  error,
  loading = false,
  onConfirm,
  onCancel,
  children,
}: {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: ConfirmVariant;
  error?: string | null;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) {
  function handleRequestClose() {
    if (!loading) onCancel();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleRequestClose}>
      <Pressable style={styles.backdrop} onPress={handleRequestClose}>
        <Pressable style={styles.modal} onPress={() => {}}>
          <View style={styles.center}>
            <View style={[styles.badge, { backgroundColor: BADGE_BG[confirmVariant] }]}>
              <Text style={[styles.badgeMark, { color: BADGE_FG[confirmVariant] }]}>!</Text>
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.description}>{description}</Text>
          </View>
          {children}
          {error ? <Alert variant="error">{error}</Alert> : null}
          <Button label={confirmLabel} variant={confirmVariant} onPress={onConfirm} loading={loading} />
          <Button label={cancelLabel} variant="outline" onPress={handleRequestClose} disabled={loading} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  center: { alignItems: 'center', gap: spacing.sm },
  badge: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeMark: { fontSize: 28, fontWeight: '900' },
  title: { fontSize: 20, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  description: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
});
