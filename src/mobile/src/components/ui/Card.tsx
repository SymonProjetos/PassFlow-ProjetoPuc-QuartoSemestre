import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, radius, spacing } from '@/theme';

/** Cartão branco com borda — bloco base das telas (Dados Pessoais, Segurança). */
export function Card({
  title,
  danger = false,
  children,
  style,
}: {
  title?: string;
  danger?: boolean;
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.card, danger && styles.cardDanger, style]}>
      {title ? (
        <Text style={[styles.title, danger && styles.titleDanger]}>{title}</Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardDanger: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  titleDanger: { color: colors.danger },
});
