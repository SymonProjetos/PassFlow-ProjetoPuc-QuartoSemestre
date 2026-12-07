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
import { Checkbox } from '@/components/ui/fields';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { spacing } from '@/theme';
import { isValidEmail, messageFromError } from '@/utils/validation';

/**
 * Acesse sua conta (RF-102). Autentica pelo `useAuth().signIn`, que guarda o
 * token no armazenamento seguro e o injeta nas próximas chamadas à API.
 */
export default function LoginScreen() {
  const { user, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Redirect href="/" />;

  const canSubmit = isValidEmail(email) && password.length > 0;

  async function submit() {
    if (!canSubmit || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      // O index.tsx decide o destino conforme o perfil do usuário.
      router.replace('/');
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível entrar.'));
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
          <View style={styles.main}>
            <View style={styles.header}>
              <Logo />
              <Text style={styles.title}>Acesse sua conta</Text>
              <Text style={styles.subtitle}>
                Entre para gerenciar seus ingressos e eventos.
              </Text>
            </View>

            {error ? <Alert variant="error">{error}</Alert> : null}

            <View style={styles.fields}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>E-mail</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'email' && styles.inputContainerFocused,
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
                    placeholder="Digite o seu e-mail"
                    placeholderTextColor="rgba(0, 46, 98, 0.55)"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    inputMode="email"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Senha</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'password' && styles.inputContainerFocused,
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
                    placeholder="Digite a sua senha"
                    placeholderTextColor="rgba(0, 46, 98, 0.55)"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoComplete="password"
                    onSubmitEditing={submit}
                    returnKeyType="go"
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
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.rememberWrap}>
                <Checkbox checked={remember} onChange={setRemember}>
                  Lembrar de mim
                </Checkbox>
              </View>
              <Link href="/esqueci-senha" asChild>
                <Pressable hitSlop={6} style={styles.forgotWrap}>
                  <Text style={styles.link} numberOfLines={1}>
                    Esqueceu a senha?
                  </Text>
                </Pressable>
              </Link>
            </View>

            <Pressable
              onPress={submit}
              disabled={!canSubmit || submitting}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSubmit || submitting, busy: submitting }}
              style={({ pressed }) => [
                styles.submitButton,
                pressed && canSubmit && !submitting && styles.submitButtonPressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Entrar</Text>
              )}
            </Pressable>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Não tem uma conta?</Text>
              <Link href="/cadastro" asChild>
                <Pressable hitSlop={6} style={styles.footerLinkWrap}>
                  <Text style={styles.footerLink}>Cadastra-se agora</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: spacing.lg,
    flexGrow: 1,
  },

  main: {
    flex: 1,
    justifyContent: 'center',
    gap: 18,
  },
  header: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  title: {
    fontSize: 25,
    fontWeight: '700',
    color: '#002E62',
    marginTop: 14,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(0, 46, 98, 0.70)',
    textAlign: 'center',
    lineHeight: 20,
  },

  fields: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: '#002E62',
    fontSize: 13,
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

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: 2,
  },
  // "Lembrar de mim" cede espaço; o link de recuperação nunca sai da tela.
  rememberWrap: { flexShrink: 1, minWidth: 0 },
  forgotWrap: { flexShrink: 0 },
  link: {
    color: '#002E62',
    fontWeight: '500',
    fontSize: 13,
    textDecorationLine: 'underline',
  },

  submitButton: {
    height: 54,
    backgroundColor: '#002E62',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitButtonPressed: {
    opacity: 0.88,
  },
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
    marginTop: 8,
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