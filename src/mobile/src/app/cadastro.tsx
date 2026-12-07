import { Ionicons } from '@expo/vector-icons';
import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { BrandBackground } from '@/components/ui/BrandBackground';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import type { SelfRegisterRole } from '@/services/auth';
import { colors, spacing } from '@/theme';
import {
  isValidDocumentLength,
  isValidEmail,
  messageFromError,
  NAME_MIN,
  onlyDigits,
  PASSWORD_MIN,
} from '@/utils/validation';

type Errors = Partial<Record<'name' | 'email' | 'document' | 'password' | 'confirm' | 'terms', string>>;
type FocusField = 'name' | 'email' | 'document' | 'password' | 'confirm' | null;

/** Crie a sua conta (RF-101). Cliente (comprador) ou organizador (cria eventos). */
export default function RegisterScreen() {
  const { user, signUp } = useAuth();
  const [role, setRole] = useState<SelfRegisterRole>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [document, setDocument] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [focusedField, setFocusedField] = useState<FocusField>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (user) return <Redirect href="/" />;

  const isOrganizer = role === 'organizer';

  function validate(): Errors {
    const next: Errors = {};
    if (name.trim().length < NAME_MIN) next.name = `O nome precisa ter ao menos ${NAME_MIN} caracteres`;
    if (!isValidEmail(email)) next.email = 'Informe um e-mail válido';
    if (isOrganizer && onlyDigits(document).length === 0) {
      next.document = 'Informe o CPF ou CNPJ';
    } else if (document.length > 0 && !isValidDocumentLength(document)) {
      next.document = 'Informe um CPF ou CNPJ válido';
    }
    if (password.length < PASSWORD_MIN) next.password = `A senha precisa ter ao menos ${PASSWORD_MIN} caracteres`;
    if (confirm !== password) next.confirm = 'As senhas não conferem';
    if (!accepted) next.terms = 'É preciso aceitar os termos para continuar';
    return next;
  }

  async function submit() {
    if (submitting) return;
    setApiError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const digits = onlyDigits(document);
      await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        ...(digits ? { document: digits } : {}),
      });
      router.replace('/');
    } catch (e) {
      setApiError(messageFromError(e, 'Não foi possível concluir o cadastro.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <BrandBackground />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Logo />
            <Text style={styles.title}>Crie a sua Conta</Text>
            <Text style={styles.subtitle}>Preencha os seus dados para começar</Text>
          </View>

          {apiError ? <Alert variant="error">{apiError}</Alert> : null}

          <View style={styles.tabs} accessibilityRole="tablist">
            <RoleTab label="Quero Comprar" active={!isOrganizer} onPress={() => setRole('customer')} />
            <RoleTab label="Quero Criar Eventos" active={isOrganizer} onPress={() => setRole('organizer')} />
          </View>

          <View style={styles.fields}>
            {/* Nome Completo */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                {isOrganizer ? 'Nome completo ou razão social' : 'Nome Completo'}
              </Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'name' && styles.inputContainerFocused,
                  Boolean(errors.name) && styles.inputContainerError,
                ]}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="person" size={16} color="#002E62" />
                </View>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField((cur) => (cur === 'name' ? null : cur))}
                  placeholder={
                    isOrganizer
                      ? 'Digite o seu nome completo ou razão social'
                      : 'Digite o seu nome completo'
                  }
                  placeholderTextColor="rgba(0, 46, 98, 0.55)"
                  autoCapitalize="words"
                  autoComplete="name"
                  style={styles.input}
                />
              </View>
              {errors.name ? <Text style={styles.fieldError}>{errors.name}</Text> : null}
            </View>

            {/* E-mail */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>E-mail</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'email' && styles.inputContainerFocused,
                  Boolean(errors.email) && styles.inputContainerError,
                ]}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="mail" size={16} color="#002E62" />
                </View>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField((cur) => (cur === 'email' ? null : cur))}
                  placeholder="nome@email.com"
                  placeholderTextColor="rgba(0, 46, 98, 0.55)"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  inputMode="email"
                  style={styles.input}
                />
              </View>
              {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}
            </View>

            {/* CPF / CNPJ */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{isOrganizer ? 'CPF ou CNPJ' : 'CPF'}</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'document' && styles.inputContainerFocused,
                  Boolean(errors.document) && styles.inputContainerError,
                ]}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="id-card" size={16} color="#002E62" />
                </View>
                <TextInput
                  value={document}
                  onChangeText={setDocument}
                  onFocus={() => setFocusedField('document')}
                  onBlur={() => setFocusedField((cur) => (cur === 'document' ? null : cur))}
                  placeholder={isOrganizer ? '000.000.000-00 ou 00.000.000/0000-00' : '000.000.000-00'}
                  placeholderTextColor="rgba(0, 46, 98, 0.55)"
                  autoComplete="off"
                  keyboardType="number-pad"
                  inputMode="numeric"
                  style={styles.input}
                />
              </View>
              {errors.document ? <Text style={styles.fieldError}>{errors.document}</Text> : null}
            </View>

            {/* Senha */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Senha</Text>
                <Text style={styles.hint}>Mínimo 8 caracteres</Text>
              </View>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'password' && styles.inputContainerFocused,
                  Boolean(errors.password) && styles.inputContainerError,
                ]}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="lock-closed" size={16} color="#002E62" />
                </View>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField((cur) => (cur === 'password' ? null : cur))}
                  placeholder="Crie uma senha segura"
                  placeholderTextColor="rgba(0, 46, 98, 0.55)"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  style={styles.eyeButton}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#002E62"
                  />
                </Pressable>
              </View>
              {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
            </View>

            {/* Confirmar Senha */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirmar Senha</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'confirm' && styles.inputContainerFocused,
                  Boolean(errors.confirm) && styles.inputContainerError,
                ]}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="lock-closed" size={16} color="#002E62" />
                </View>
                <TextInput
                  value={confirm}
                  onChangeText={setConfirm}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField((cur) => (cur === 'confirm' ? null : cur))}
                  placeholder="Repita a sua senha"
                  placeholderTextColor="rgba(0, 46, 98, 0.55)"
                  secureTextEntry={!showConfirm}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowConfirm((prev) => !prev)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showConfirm ? 'Ocultar senha' : 'Mostrar senha'}
                  style={styles.eyeButton}
                >
                  <Ionicons
                    name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#002E62"
                  />
                </Pressable>
              </View>
              {errors.confirm ? <Text style={styles.fieldError}>{errors.confirm}</Text> : null}
            </View>
          </View>

          <Pressable
            onPress={() => setAccepted((prev) => !prev)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            hitSlop={6}
            style={styles.termsRow}
          >
            <View style={[styles.termsBox, accepted && styles.termsBoxChecked]}>
              {accepted ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
            </View>
            <View style={styles.termsTextWrap}>
              <Text style={styles.termsText}>
                Li e aceito os <Text style={styles.termsBold}>Termos e Condições</Text> e a{' '}
                <Text style={styles.termsBold}>Política de Privacidade.</Text>
              </Text>
            </View>
          </Pressable>
          {errors.terms ? <Text style={styles.termsError}>{errors.terms}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting, busy: submitting }}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && !submitting && styles.submitButtonPressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Criar Conta</Text>
            )}
          </Pressable>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Já tem uma conta?</Text>
            <Link href="/login" asChild>
              <Pressable hitSlop={6} style={styles.footerLinkWrap}>
                <Text style={styles.footerLink}>Entre agora</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RoleTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[styles.tab, active && styles.tabActive]}
    >
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: 16,
    flexGrow: 1,
    justifyContent: 'center',
  },

  header: { alignItems: 'center', gap: 6, marginBottom: 4 },
  title: {
    fontSize: 25,
    fontWeight: '700',
    color: '#002E62',
    marginTop: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(0, 46, 98, 0.70)',
    textAlign: 'center',
    lineHeight: 19.5,
  },

  tabs: {
    height: 50,
    flexDirection: 'row',
    backgroundColor: '#F2F6FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    padding: 4,
    gap: 4,
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    alignSelf: 'stretch',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  tabActive: { backgroundColor: '#002E62' },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(0, 46, 98, 0.65)',
    textAlign: 'center',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  fields: { gap: 12 },
  fieldGroup: { gap: 5 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: '#002E62',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19.5,
  },
  hint: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 19.5,
  },
  inputContainer: {
    height: 52,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputContainerFocused: {
    borderColor: '#002E62',
    borderWidth: 1.5,
  },
  inputContainerError: {
    borderColor: colors.danger,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#002E62',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  eyeButton: {
    paddingHorizontal: 10,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldError: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 1,
  },

  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingRight: 4,
  },
  termsBox: {
    width: 18,
    height: 18,
    marginTop: 1,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#002E62',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsBoxChecked: {
    backgroundColor: '#002E62',
    borderColor: '#002E62',
  },
  termsTextWrap: {
    flex: 1,
  },
  termsText: {
    color: 'rgba(0, 46, 98, 0.75)',
    fontSize: 13,
    lineHeight: 19,
  },
  termsBold: {
    color: '#002E62',
    fontWeight: '700',
  },
  termsError: { color: colors.danger, fontSize: 13, marginTop: -8 },

  submitButton: {
    height: 54,
    backgroundColor: '#002E62',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitButtonPressed: { opacity: 0.88 },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.11,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  footerText: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 13,
  },
  footerLinkWrap: {
    borderBottomWidth: 2,
    borderBottomColor: '#A5C63A',
    paddingBottom: 1,
  },
  footerLink: {
    color: '#002E62',
    fontWeight: '700',
    fontSize: 13,
  },
});