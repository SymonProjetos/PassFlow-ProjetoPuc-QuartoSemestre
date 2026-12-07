import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getProfile, listTeam, type UserProfile } from '@/services/profile';
import { colors, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';

type RoleBadgeConfig = {
  label: string;
  bg: string;
  text: string;
};

function getRoleConfig(role?: string) {
  const normalized = (role ?? '').toLowerCase();

  const isAdmin = normalized === 'admin' || normalized === 'administrator';
  const isOrganizer = normalized === 'organizer' || normalized === 'organizador';
  const isOperator =
    normalized === 'operator' ||
    normalized === 'gate_operator' ||
    normalized === 'staff' ||
    normalized === 'portaria';

  let badge: RoleBadgeConfig | null = null;
  if (isAdmin) {
    badge = { label: 'Administrador', bg: '#002E62', text: '#FFFFFF' };
  } else if (isOperator) {
    badge = { label: 'Operador de Portaria', bg: '#A5C63A', text: '#002E62' };
  } else if (isOrganizer) {
    badge = { label: 'Organizador', bg: '#E6F99D', text: '#002E62' };
  }

  return {
    badge,
    usesCnpj: isAdmin || isOrganizer,
    canManageTeam: isAdmin || isOrganizer,
    hasStripe: isAdmin,
  };
}

function getInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || '?';
}

export default function AccountScreen() {
  const { user, loading, signOut } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [teamCount, setTeamCount] = useState<number | null>(null);

  const activeRole = profile?.role ?? user?.role;
  const roleConfig = getRoleConfig(activeRole);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setProfile(await getProfile());
    } catch (e) {
      setLoadError(messageFromError(e, 'Não foi possível carregar o seu perfil.'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!roleConfig.canManageTeam) return;
    listTeam()
      .then((team) => setTeamCount(team.length))
      .catch(() => setTeamCount(null));
  }, [roleConfig.canManageTeam]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.screen, styles.boot]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }
  if (!user) return <Redirect href="/login" />;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={styles.title}>Meu Perfil</Text>

          {loadError ? (
            <>
              <Alert variant="error">{loadError}</Alert>
              <Button label="Tentar novamente" variant="outline" onPress={() => void load()} />
            </>
          ) : !profile ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <>
              {/* Cartão Principal do Usuário */}
              <View style={styles.profileCard}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarInitial}>{getInitial(profile.name)}</Text>
                </View>

                <View style={styles.profileInfo}>
                  <Text style={styles.name} numberOfLines={2}>
                    {profile.name}
                  </Text>
                  <Text style={styles.email} numberOfLines={1}>
                    {profile.email}
                  </Text>

                  {roleConfig.badge ? (
                    <View
                      style={[
                        styles.roleBadge,
                        { backgroundColor: roleConfig.badge.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleBadgeText,
                          { color: roleConfig.badge.text },
                        ]}
                      >
                        {roleConfig.badge.label}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Cartão de Opções do Perfil */}
              <View style={styles.menuCard}>
                <Pressable
                  onPress={() => router.push('/minha-conta/dados')}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
                >
                  <View style={styles.menuIconBox}>
                    <Ionicons name="shield" size={20} color="#002E62" />
                  </View>
                  <View style={styles.menuTextGroup}>
                    <Text style={styles.menuTitle} numberOfLines={1}>
                      Dados da Conta e Segurança
                    </Text>
                    <Text style={styles.menuSubtitle} numberOfLines={1}>
                      {`Nome, e-mail, ${roleConfig.usesCnpj ? 'CPF/CNPJ' : 'CPF'} e senha`}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#7A8CA5" />
                </Pressable>

                {roleConfig.canManageTeam ? (
                  <>
                    <View style={styles.divider} />
                    <Pressable
                      onPress={() => router.push('/minha-conta/equipe')}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
                    >
                      <View style={styles.menuIconBox}>
                        <Ionicons name="people" size={20} color="#002E62" />
                      </View>
                      <View style={styles.menuTextGroup}>
                        <Text style={styles.menuTitle} numberOfLines={1}>
                          Gestão de Equipe
                        </Text>
                        <Text style={styles.menuSubtitle} numberOfLines={1}>
                          {teamCount === null
                            ? 'Convide e gerencie a sua equipe'
                            : `${teamCount} ${teamCount === 1 ? 'membro ativo' : 'membros ativos'}`}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#7A8CA5" />
                    </Pressable>
                  </>
                ) : null}

                {roleConfig.hasStripe ? (
                  <>
                    <View style={styles.divider} />
                    <Pressable
                      onPress={() => router.push('/minha-conta/recebimentos' as any)}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
                    >
                      <View style={styles.menuIconBox}>
                        <Ionicons name="card" size={20} color="#002E62" />
                      </View>
                      <View style={styles.menuTextGroup}>
                        <Text style={styles.menuTitle} numberOfLines={1}>
                          Recebimentos (Stripe)
                        </Text>
                        <Text style={styles.menuSubtitle} numberOfLines={1}>
                          Repasses automáticos
                        </Text>
                      </View>
                      <View style={styles.pendingPill}>
                        <Text style={styles.pendingPillText}>Pendente</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#7A8CA5" />
                    </Pressable>
                  </>
                ) : null}
              </View>

              {/* Botão Sair da Conta */}
              <Pressable
                onPress={async () => {
                  await signOut();
                  router.replace('/login');
                }}
                accessibilityRole="button"
                accessibilityLabel="Sair da Conta"
                style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
              >
                <Ionicons name="log-out-outline" size={20} color="#002E62" />
                <Text style={styles.signOutText}>Sair da Conta</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    width: '100%',
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  boot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    alignItems: 'center',
    paddingBottom: spacing.xl,
  },
  container: {
    width: '100%',
    maxWidth: 540,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#002E62',
    marginBottom: 4,
  },
  loading: {
    paddingVertical: spacing.xl,
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9F0',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#002E62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#A5C63A',
    fontSize: 24,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 3,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: '#002E62',
  },
  email: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#64748B',
  },
  roleBadge: {
    marginTop: 5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },

  menuCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9F0',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  menuIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F2F6FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextGroup: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#002E62',
  },
  menuSubtitle: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
  },
  pendingPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pendingPillText: {
    color: '#B45309',
    fontSize: 11.5,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#E3E9F0',
  },

  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    backgroundColor: '#FFFFFF',
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#002E62',
  },
  pressed: {
    opacity: 0.75,
  },
});