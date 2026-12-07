import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useAuth } from '@/contexts/AuthContext';
import {
  deleteAccount,
  getProfile,
  requestEmailChange,
  updateProfile,
  type UserProfile,
} from '@/services/profile';

const webNoOutline = Platform.select({
  web: { outlineStyle: 'none' } as any,
});

function formatDocument(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (digits.length === 14) {
    return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return raw;
}

export default function AccountSecurityScreen() {
  const { user, signOut, updateUser } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Estados de edição dos dados cadastrais
  const [name, setName] = useState(user?.name ?? '');
  const [editingName, setEditingName] = useState(false);

  const [email, setEmail] = useState(user?.email ?? '');
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailPassword, setEmailPassword] = useState('');
  const [emailChangeRequested, setEmailChangeRequested] = useState(false);

  const [profileSaved, setProfileSaved] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);

  // Estados de segurança / senha
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Estado de exclusão de conta
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setName(data.name ?? '');
        setEmail(data.email ?? '');
      })
      .catch(() => {
        // Mantém os dados do contexto de autenticação caso falhe
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const activeRole = (profile?.role ?? user?.role ?? '').toLowerCase();
  const isAdminOrOrganizer =
    activeRole === 'admin' ||
    activeRole === 'administrator' ||
    activeRole === 'organizer' ||
    activeRole === 'organizador';

  const rawData = (profile ?? user) as any;
  const rawDocument =
    rawData?.cpf ||
    rawData?.cnpj ||
    rawData?.document ||
    rawData?.cpfCnpj ||
    rawData?.cpf_cnpj ||
    '';
  const documentValue = formatDocument(String(rawDocument));

  const documentLabel = isAdminOrOrganizer ? 'CPF / CNPJ' : 'CPF';

  async function handleSaveProfile() {
    setEditingName(false);
    setProfileFeedback(null);

    const initialEmail = profile?.email ?? user?.email ?? '';
    const trimmedEmail = email.trim();
    const emailChanged = trimmedEmail !== '' && trimmedEmail !== initialEmail;

    if (emailChanged) {
      await requestEmailChange({
        newEmail: trimmedEmail,
        currentPassword: emailPassword,
      });
      setEditingEmail(false);
      setEmailPassword('');
      setEmailChangeRequested(true);
      setProfileSaved(true);
      setProfileFeedback('Confirme o seu novo e-mail');
      setTimeout(() => setProfileSaved(false), 3000);
      return;
    }

    setEditingEmail(false);
    const updated = await updateProfile({ name });
    setProfile(updated);
    if (updated?.name) {
      setName(updated.name);
      if (user) {
        updateUser?.({ ...user, name: updated.name });
      }
    }
    setProfileSaved(true);
    setProfileFeedback('Nome atualizado com sucesso.');
    setTimeout(() => setProfileSaved(false), 3000);
  }

  function handleSavePassword() {
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('As senhas informadas não coincidem.');
      return;
    }

    setNewPassword('');
    setConfirmPassword('');
    setPasswordSaved(true);
    setTimeout(() => setPasswordSaved(false), 3000);
  }

  async function handleConfirmDeleteAccount() {
    setDeleteModalOpen(false);
    await deleteAccount();
    await signOut();
    router.replace('/login');
  }

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/minha-conta');
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          {/* Cabeçalho */}
          <View style={styles.headerRow}>
            <Pressable
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={18} color="#002E62" />
            </Pressable>
            <Text style={styles.screenTitle}>Dados da Conta e Segurança</Text>
          </View>

          {loadingProfile ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#002E62" />
            </View>
          ) : (
            <>
              {/* Card 1: Dados Cadastrais */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Dados Cadastrais</Text>
                <View style={styles.divider} />

                {/* Nome Completo */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>NOME COMPLETO</Text>
                    <Pressable
                      onPress={() => {
                        setEditingName((prev) => !prev);
                        setProfileSaved(false);
                      }}
                      hitSlop={6}
                      style={styles.editAction}
                    >
                      <MaterialIcons name="edit" size={14} color="#002E62" />
                      <Text style={styles.editActionText}>
                        {editingName ? 'Concluir' : 'Alterar'}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={[styles.inputBox, !editingName && styles.inputBoxIdle]}>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      editable={editingName}
                      spellCheck={false}
                      autoCorrect={false}
                      style={styles.inputText}
                    />
                  </View>
                </View>

                {/* E-mail */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>E-MAIL</Text>
                    <Pressable
                      onPress={() => {
                        setEditingEmail((prev) => !prev);
                        setProfileSaved(false);
                      }}
                      hitSlop={6}
                      style={styles.editAction}
                    >
                      <MaterialIcons name="edit" size={14} color="#002E62" />
                      <Text style={styles.editActionText}>
                        {editingEmail ? 'Concluir' : 'Alterar'}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={[styles.inputBox, !editingEmail && styles.inputBoxIdle]}>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      editable={editingEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      spellCheck={false}
                      autoCorrect={false}
                      style={styles.inputText}
                    />
                  </View>

                  {editingEmail ? (
                    <View style={[styles.inputBox, { marginTop: 6 }]}>
                      <TextInput
                        value={emailPassword}
                        onChangeText={setEmailPassword}
                        placeholder="Digite a senha atual"
                        placeholderTextColor="rgba(0, 46, 98, 0.65)"
                        secureTextEntry
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.inputText}
                      />
                    </View>
                  ) : null}
                </View>

                {/* CPF / CNPJ (Bloqueado) */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>{documentLabel}</Text>
                    <Ionicons name="lock-closed" size={14} color="rgba(0, 46, 98, 0.65)" />
                  </View>
                  <View style={[styles.inputBox, styles.inputBoxLocked]}>
                    <Text style={styles.lockedText}>
                      {documentValue || 'Não informado'}
                    </Text>
                  </View>
                </View>

                {profileFeedback ? (
                  <Alert variant="success">
                    {profileFeedback}
                  </Alert>
                ) : null}

                <Pressable
                  onPress={() => void handleSaveProfile()}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.primaryButton,
                    profileSaved && styles.savedButton,
                    pressed && styles.pressed,
                  ]}
                >
                  {profileSaved ? (
                    <View style={styles.savedButtonContent}>
                      <Ionicons name="checkmark" size={20} color="#002E62" />
                      <Text style={styles.savedButtonText}>Alterações Salvas</Text>
                    </View>
                  ) : (
                    <Text style={styles.primaryButtonText}>Salvar Alterações</Text>
                  )}
                </Pressable>
              </View>

              {/* Card 2: Segurança */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Segurança</Text>
                <View style={styles.divider} />

                {/* Senha Atual */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>SENHA ATUAL</Text>
                  </View>
                  <View style={[styles.inputBox, styles.inputBoxLocked]}>
                    <Text style={styles.lockedText}>************</Text>
                  </View>
                </View>

                {/* Nova Senha */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>NOVA SENHA</Text>
                    <Text style={styles.hintText}>Mínimo 8 caracteres</Text>
                  </View>
                  <View style={styles.passwordBox}>
                    <TextInput
                      value={newPassword}
                      onChangeText={(text) => {
                        setNewPassword(text);
                        if (passwordError) setPasswordError(null);
                        setPasswordSaved(false);
                      }}
                      placeholder="Crie uma senha segura"
                      placeholderTextColor="rgba(0, 46, 98, 0.65)"
                      secureTextEntry={!showNewPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      onPress={() => setShowNewPassword((prev) => !prev)}
                      hitSlop={8}
                      accessibilityLabel="Mostrar ou ocultar nova senha"
                    >
                      <Ionicons
                        name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color="#002E62"
                      />
                    </Pressable>
                  </View>
                </View>

                {/* Confirme Nova Senha */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>CONFIRME NOVA SENHA</Text>
                  </View>
                  <View style={styles.passwordBox}>
                    <TextInput
                      value={confirmPassword}
                      onChangeText={(text) => {
                        setConfirmPassword(text);
                        if (passwordError) setPasswordError(null);
                        setPasswordSaved(false);
                      }}
                      placeholder="Repita a sua senha"
                      placeholderTextColor="rgba(0, 46, 98, 0.65)"
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      hitSlop={8}
                      accessibilityLabel="Mostrar ou ocultar confirmação de senha"
                    >
                      <Ionicons
                        name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color="#002E62"
                      />
                    </Pressable>
                  </View>
                </View>

                {passwordError ? <Alert variant="error">{passwordError}</Alert> : null}

                <Pressable
                  onPress={handleSavePassword}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.primaryButton,
                    passwordSaved && styles.savedButton,
                    pressed && styles.pressed,
                  ]}
                >
                  {passwordSaved ? (
                    <View style={styles.savedButtonContent}>
                      <Ionicons name="checkmark" size={20} color="#002E62" />
                      <Text style={styles.savedButtonText}>Alterações Salvas</Text>
                    </View>
                  ) : (
                    <Text style={styles.primaryButtonText}>Salvar Alterações</Text>
                  )}
                </Pressable>
              </View>

              {/* Card 3: Atenção / Excluir Conta */}
              <View style={[styles.card, styles.dangerCard]}>
                <View style={styles.dangerHeader}>
                  <Ionicons name="alert-circle" size={22} color="#B91C1C" />
                  <Text style={styles.cardTitle}>Atenção</Text>
                </View>
                <View style={styles.dangerDivider} />

                <View style={styles.dangerContent}>
                  <Text style={styles.dangerSubtitle}>Excluir a conta</Text>
                  <Text style={styles.dangerDescription}>
                    Ao apagar a sua conta, os seus dados pessoais serão removidos permanentemente, de
                    acordo com a nossa política de privacidade (LGPD). Esta ação não pode ser desfeita.
                  </Text>
                </View>

                <Pressable
                  onPress={() => setDeleteModalOpen(true)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.dangerButton, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryButtonText}>Excluir Conta</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <ConfirmModal
        visible={deleteModalOpen}
        title="Excluir conta permanentemente?"
        description="Todos os seus dados e histórico serão removidos de acordo com a LGPD. Essa ação não pode ser desfeita."
        confirmLabel="Sim, excluir conta"
        cancelLabel="Cancelar"
        confirmVariant="danger"
        onConfirm={() => void handleConfirmDeleteAccount()}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 540,
    gap: 18,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 35,
    height: 35,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    flex: 1,
    color: '#002E62',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 28.6,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    padding: 20,
    gap: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardTitle: {
    color: '#002E62',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  fieldGroup: {
    gap: 4,
  },
  labelRow: {
    minHeight: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(0, 46, 98, 0.65)',
    letterSpacing: 0.4,
  },
  hintText: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 15,
  },
  editAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editActionText: {
    color: '#002E62',
    fontSize: 12,
    fontWeight: '700',
  },
  inputBox: {
    height: 44,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#002E62',
    justifyContent: 'center',
  },
  inputBoxIdle: {
    borderColor: '#E3E9F0',
  },
  inputBoxLocked: {
    backgroundColor: '#F2F6FA',
    borderColor: '#E3E9F0',
  },
  inputText: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '500',
    ...webNoOutline,
  },
  lockedText: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '500',
  },
  passwordBox: {
    height: 52,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  passwordInput: {
    flex: 1,
    color: '#002E62',
    fontSize: 14,
    fontWeight: '400',
    ...webNoOutline,
  },
  primaryButton: {
    height: 45,
    backgroundColor: '#002E62',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  savedButton: {
    backgroundColor: '#A5C63A',
  },
  savedButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  savedButtonText: {
    color: '#002E62',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  dangerCard: {
    borderColor: '#B91C1C',
  },
  dangerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dangerDivider: {
    height: 1,
    backgroundColor: '#B91C1C',
  },
  dangerContent: {
    gap: 8,
  },
  dangerSubtitle: {
    color: '#002E62',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19.5,
  },
  dangerDescription: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 17,
  },
  dangerButton: {
    height: 45,
    backgroundColor: '#B91C1C',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  pressed: {
    opacity: 0.85,
  },
});