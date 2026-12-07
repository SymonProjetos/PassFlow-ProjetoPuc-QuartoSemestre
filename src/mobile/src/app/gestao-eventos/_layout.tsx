import { Redirect, Stack } from 'expo-router';
import { canUseGate, useAuth } from '@/contexts/AuthContext';

export default function GestaoEventosLayout() {
  const { loading, user } = useAuth();
  if (loading) return null;
  if (!user) return <Redirect href="/login" />;
  if (!canUseGate(user)) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
