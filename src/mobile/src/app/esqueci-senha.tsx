import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { BrandBackground } from '@/components/ui/BrandBackground';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/fields';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { forgotPassword } from '@/services/auth';
import { colors, spacing } from '@/theme';
import { isValidEmail, messageFromError } from '@/utils/validation';

/** Esqueceu a senha? (RF-102) — envia o link de redefinição por e-mail. */
export default function ForgotPasswordScreen() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Redirect href="/" />;

  async function submit() {
    if (!isValidEmail(email) || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível enviar o link de redefinição.'));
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
            <Text style={styles.title}>Esqueceu a senha?</Text>
            <Text style={styles.subtitle}>
              Informe o e-mail da sua conta e enviaremos um link para você criar uma nova senha.
            </Text>
          </View>

          {sent ? (
            <>
              <Alert variant="success">
                Se houver uma conta com esse e-mail, enviamos um link de redefinição. Confira a sua caixa de entrada.
              </Alert>
              <Button label="Voltar para o login" onPress={() => router.replace('/login')} />
            </>
          ) : (
            <>
              {error ? <Alert variant="error">{error}</Alert> : null}
              <TextField
                label="E-mail"
                value={email}
                onChangeText={setEmail}
                placeholder="Digite o seu e-mail"
                autoCapitalize="none"
                keyboardType="email-address"
                inputMode="email"
                onSubmitEditing={submit}
                returnKeyType="send"
              />
              <Button
                label="Enviar link"
                onPress={submit}
                loading={submitting}
                disabled={!isValidEmail(email)}
              />
              <View style={styles.footer}>
                <Link href="/login" asChild>
                  <Pressable hitSlop={6}>
                    <Text style={styles.footerLink}>Voltar para o login</Text>
                  </Pressable>
                </Link>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1, justifyContent: 'center' },
  header: { alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  title: { fontSize: 26, fontWeight: '800', color: colors.primary, marginTop: spacing.sm },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xs },
  footerLink: { color: colors.primary, fontWeight: '800', fontSize: 14, textDecorationLine: 'underline' },
});
