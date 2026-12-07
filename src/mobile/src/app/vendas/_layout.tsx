import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { canAccessDashboard, useAuth } from '@/contexts/AuthContext';
import { colors } from '@/theme';

/** Área de Gestão de Vendas do organizador: apenas organizer, org_admin ou admin. */
export default function VendasLayout() {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!user) return <Redirect href="/login" />;
  if (!canAccessDashboard(user)) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
