import { StyleSheet, Text } from 'react-native';
import { colors, radius } from '@/theme';

/** Selo verde-claro com o papel do usuário (ex.: "Organizador"), como nos wireframes. */
export function RoleBadge({ label }: { label: string }) {
  return <Text style={styles.badge}>{label}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
    overflow: 'hidden',
  },
});
