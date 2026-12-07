import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';

type Variant = 'error' | 'success' | 'warning';

const BG: Record<Variant, string> = {
  error: colors.dangerSoft,
  success: colors.successSoft,
  warning: colors.warningSoft,
};

const FG: Record<Variant, string> = {
  error: colors.danger,
  success: colors.success,
  warning: colors.warning,
};

/** Cartão de aviso no topo de um formulário ou seção (erro, confirmação ou alerta). */
export function Alert({ variant = 'error', children }: { variant?: Variant; children: React.ReactNode }) {
  return (
    <View
      style={[styles.alert, { backgroundColor: BG[variant] }]}
      accessibilityRole="alert"
    >
      <Text style={[styles.text, { color: FG[variant] }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  text: { fontSize: 14, fontWeight: '600' },
});
