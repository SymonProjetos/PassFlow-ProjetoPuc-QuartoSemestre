import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { canAccessDashboard, useAuth } from '@/contexts/AuthContext';
import { colors, spacing } from '@/theme';

/**
 * Ponto de entrada: decide o destino conforme a sessão e o perfil.
 * - operador de portaria       → /portaria (validação de ingressos)
 * - organizador / admin        → /painel (dashboard do organizador RF-119)
 * - visitantes e clientes      → /eventos (vitrine pública / Home RF-107)
 */
export default function Index() {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (user?.role === 'gate_operator') return <Redirect href="/portaria" />;
  if (canAccessDashboard(user)) return <Redirect href="/painel" />;
  return <Redirect href="/eventos" />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
});
