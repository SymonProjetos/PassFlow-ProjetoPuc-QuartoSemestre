import { Redirect, Stack } from 'expo-router';
import { canUseGate, useAuth } from '@/contexts/AuthContext';

/** Área da portaria: só para operador de portaria (ou admin). */
export default function PortariaLayout() {
  const { loading, user } = useAuth();

  if (loading) return null;
  if (!user) return <Redirect href="/login" />;
  if (!canUseGate(user)) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
