import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { Feedback, FeedbackTone } from './feedback';

const BACKGROUND: Record<FeedbackTone, string> = {
  success: colors.success,
  danger: colors.danger,
  warning: colors.warning,
};

const ICON: Record<FeedbackTone, string> = { success: '✓', danger: '✕', warning: '!' };

/**
 * Resultado em TELA CHEIA, com cor forte e texto grande: o operador entende de
 * longe, com pouca luz e sem precisar ler. Toque em qualquer lugar para fechar.
 */
export function FeedbackOverlay({ feedback, onDismiss }: { feedback: Feedback; onDismiss(): void }) {
  return (
    <Pressable
      testID="feedback-overlay"
      onPress={onDismiss}
      style={[StyleSheet.absoluteFill, styles.container, { backgroundColor: BACKGROUND[feedback.tone] }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      accessibilityLabel={`${feedback.title}. ${feedback.detail ?? ''}`}
    >
      <View style={styles.iconCircle}>
        <Text style={styles.icon}>{ICON[feedback.tone]}</Text>
      </View>
      <Text style={styles.title}>{feedback.title}</Text>
      {feedback.detail ? <Text style={styles.detail}>{feedback.detail}</Text> : null}
      <Text style={styles.hint}>Toque para continuar</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 6,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  icon: { color: '#FFFFFF', fontSize: 80, fontWeight: '800', lineHeight: 92 },
  title: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', textAlign: 'center' },
  detail: {
    color: '#FFFFFF',
    fontSize: 20,
    textAlign: 'center',
    marginTop: spacing.md,
    opacity: 0.95,
  },
  hint: { color: '#FFFFFF', opacity: 0.7, marginTop: spacing.xl, fontSize: 14 },
});
