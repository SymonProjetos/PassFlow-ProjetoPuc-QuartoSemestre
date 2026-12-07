import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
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
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useAuth } from '@/contexts/AuthContext';
import {
  createTeamMember,
  listTeam,
  removeTeamMember,
  type TeamMember,
  type TeamMemberCreated,
  type TeamMemberRole,
} from '@/services/profile';
import { colors, radius, spacing } from '@/theme';
import { isValidEmail, messageFromError, NAME_MIN } from '@/utils/validation';
import { ASSIGNABLE_ROLES, canManageTeam, ROLE_LABEL } from '@/utils/roles';

/**
 * Gestão de Equipe (RF-101) — o organizador/administrador lista, adiciona e
 * remove membros. Espelha o contrato real de /users/me/team: o cadastro aceita
 * nome, e-mail e papel (sem CPF) e devolve uma senha temporária exibida uma vez.
 */
export default function TeamScreen() {
  const { user, loading } = useAuth();

  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<TeamMember | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setTeam(await listTeam());
    } catch (e) {
      setLoadError(messageFromError(e, 'Não foi possível carregar a equipe.'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.screen, styles.boot]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }
  if (!user) return <Redirect href="/login" />;
  if (!canManageTeam(user.role)) return <Redirect href="/minha-conta" />;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.primary} />
          </Pressable>

          <Text style={styles.headerTitle}>Gestão de Equipe</Text>

          <Pressable
            onPress={() => setAddOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Adicionar membro"
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
          >
            <Ionicons name="add" size={18} color={colors.accentText} />
            <Text style={styles.addButtonText}>Adicionar</Text>
          </Pressable>
        </View>

        {loadError ? (
          <>
            <Alert variant="error">{loadError}</Alert>
            <Button label="Tentar novamente" variant="outline" onPress={() => void load()} />
          </>
        ) : team === null ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : team.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={40} color={colors.placeholder} />
            <Text style={styles.emptyText}>
              Nenhum membro na equipe ainda. Use "Adicionar" para incluir o primeiro colaborador.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {team.map((member, index) => (
              <Pressable
                key={member.id}
                onPress={() => setSelected(member)}
                accessibilityRole="button"
                accessibilityLabel={member.name}
                style={({ pressed }) => [
                  styles.memberRow,
                  index > 0 && styles.memberDivider,
                  pressed && styles.pressed,
                ]}
              >
                <Avatar name={member.name} size={45} />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={styles.memberEmail}>{member.email}</Text>
                  <Text style={styles.memberRole}>{ROLE_LABEL[member.role]}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.placeholder} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <AddMemberSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={(member) => setTeam((cur) => [...(cur ?? []), member])}
      />

      <MemberDetailSheet
        member={selected}
        onClose={() => setSelected(null)}
        onRemoved={(id) => {
          setTeam((cur) => (cur ?? []).filter((m) => m.id !== id));
          setSelected(null);
        }}
      />
    </SafeAreaView>
  );
}

/** Bottom sheet "Novo Membro": nome, e-mail e papel; mostra a senha temporária ao fim. */
function AddMemberSheet({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (member: TeamMember) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamMemberRole>('gate_operator');
  const [focusedField, setFocusedField] = useState<'name' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<TeamMemberCreated | null>(null);
  const [copied, setCopied] = useState(false);

  function close() {
    setName('');
    setEmail('');
    setRole('gate_operator');
    setFocusedField(null);
    setError(null);
    setSubmitting(false);
    setCreated(null);
    setCopied(false);
    onClose();
  }

  async function copyPassword() {
    if (!created || Platform.OS !== 'web') return;
    const clipboard = (globalThis as typeof globalThis & {
      navigator?: { clipboard?: { writeText: (text: string) => Promise<void> } };
    }).navigator?.clipboard;
    if (!clipboard) return;
    try {
      await clipboard.writeText(created.temporaryPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function submit() {
    if (submitting) return;
    if (name.trim().length < NAME_MIN || !isValidEmail(email)) {
      setError('Informe o nome completo e um e-mail válido.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const member = await createTeamMember({ name: name.trim(), email: email.trim(), role });
      onCreated(member);
      setCreated(member);
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível adicionar o membro.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <BottomSheet visible={visible && created === null} onClose={close}>
        <View style={styles.sheetForm}>
          <Text style={styles.sheetTitle}>Novo Membro</Text>

          {error ? <Alert variant="error">{error}</Alert> : null}

          <View style={styles.field}>
            <Text style={styles.label}>NOME COMPLETO</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField((cur) => (cur === 'name' ? null : cur))}
              placeholder="Digite o nome completo"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="words"
              style={[styles.input, focusedField === 'name' && styles.inputFocused]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>E-MAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField((cur) => (cur === 'email' ? null : cur))}
              placeholder="nome@email.com"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              keyboardType="email-address"
              inputMode="email"
              style={[styles.input, focusedField === 'email' && styles.inputFocused]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.sectionLabel}>TIPO DE USUÁRIO</Text>
            <View style={styles.roleList}>
              {ASSIGNABLE_ROLES.map((option) => {
                const active = role === option.role;
                return (
                  <Pressable
                    key={option.role}
                    onPress={() => setRole(option.role)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[styles.roleCard, active && styles.roleCardActive]}
                  >
                    <View style={styles.roleTexts}>
                      <Text style={styles.roleTitle}>{option.label}</Text>
                      <Text style={styles.roleDesc}>{option.description}</Text>
                    </View>
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active ? <View style={styles.radioDot} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.sheetActions}>
            <Button
              label="Adicionar membro"
              variant="accent"
              style={styles.sheetActionButton}
              onPress={submit}
              loading={submitting}
            />
            <Button
              label="Cancelar"
              variant="outline"
              style={styles.sheetActionButton}
              onPress={close}
            />
          </View>
        </View>
      </BottomSheet>

      <Modal visible={visible && created !== null} transparent animationType="fade">
        <View style={styles.successBackdrop}>
          {created ? (
            <View style={styles.successCard}>
              <View style={styles.successSquareIcon}>
                <Ionicons name="checkmark" size={24} color={colors.accentText} />
              </View>

              <Text style={styles.successModalTitle}>Membro adicionado!</Text>

              <Text style={styles.successModalText}>
                Envie estas credenciais ao colaborador. A senha temporária aparece apenas agora —
                ele poderá trocá-la no primeiro acesso.
              </Text>

              <View style={styles.credBox}>
                <View style={styles.credRow}>
                  <Text style={styles.credLabel}>E-MAIL</Text>
                  <Text style={styles.credValue} selectable>
                    {created.email}
                  </Text>
                </View>

                <View style={styles.credDivider} />

                <View style={styles.credRow}>
                  <View style={styles.credHeaderRow}>
                    <Text style={styles.credPasswordLabel}>SENHA TEMPORÁRIA</Text>
                    <Text style={styles.oneTimeTag}>Uso único</Text>
                  </View>

                  <View style={styles.passwordCopyRow}>
                    <Text style={styles.credPassword} selectable>
                      {created.temporaryPassword}
                    </Text>

                    {Platform.OS === 'web' ? (
                      <Pressable
                        onPress={() => void copyPassword()}
                        accessibilityRole="button"
                        accessibilityLabel="Copiar senha temporária"
                        style={({ pressed }) => [
                          styles.copyButton,
                          copied && styles.copyButtonCopied,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Ionicons
                          name={copied ? 'checkmark' : 'copy-outline'}
                          size={14}
                          color={colors.primary}
                        />
                        <Text style={styles.copyButtonText}>
                          {copied ? 'Copiado' : 'Copiar'}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>

              <Pressable
                onPress={close}
                accessibilityRole="button"
                style={({ pressed }) => [styles.closePrimaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.closePrimaryButtonText}>Fechar</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

/** Bottom sheet de detalhe do membro com ação de remoção (RF-101). */
function MemberDetailSheet({
  member,
  onClose,
  onRemoved,
}: {
  member: TeamMember | null;
  onClose: () => void;
  onRemoved: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!member) return;
    setError(null);
    setRemoving(true);
    try {
      await removeTeamMember(member.id);
      onRemoved(member.id);
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível remover o membro.'));
      setRemoving(false);
      setConfirming(false);
    }
  }

  return (
    <BottomSheet visible={member !== null} onClose={onClose}>
      {member ? (
        <>
          <View style={styles.detailHeader}>
            <Avatar name={member.name} />
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>{member.name}</Text>
              <Text style={styles.memberEmail}>{member.email}</Text>
              <Text style={styles.memberRole}>{ROLE_LABEL[member.role]}</Text>
            </View>
          </View>
          {error ? <Alert variant="error">{error}</Alert> : null}
          <Button label="Remover da equipe" variant="danger" onPress={() => setConfirming(true)} />

          <ConfirmModal
            visible={confirming}
            title="Remover membro?"
            description={`${member.name} perderá o acesso ao PassFlow imediatamente. Esta ação não pode ser desfeita.`}
            confirmLabel="Remover membro"
            cancelLabel="Cancelar"
            confirmVariant="danger"
            onCancel={() => setConfirming(false)}
            onConfirm={remove}
            loading={removing}
          />
        </>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  boot: { alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.md, gap: 18 },
  loading: { paddingVertical: spacing.xl },

  header: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 35,
    height: 35,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  addButton: {
    height: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  addButtonText: { color: colors.accentText, fontWeight: '700', fontSize: 13 },
  pressed: { opacity: 0.7 },

  empty: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },

  list: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: spacing.md,
  },
  memberDivider: { borderTopWidth: 1, borderTopColor: colors.surfaceTint },
  memberInfo: { flex: 1, gap: 2 },
  memberName: { fontSize: 15, fontWeight: '800', color: colors.primary },
  memberEmail: { fontSize: 12, color: colors.textMuted },
  memberRole: { fontSize: 11, color: colors.primary, fontWeight: '500', marginTop: 2 },

  sheetForm: {
    gap: 16,
  },
  field: { gap: 8 },
  label: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 15,
    color: colors.text,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  inputFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },

  roleList: {
    gap: 12,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  roleCardActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  roleTexts: { flex: 1, gap: 4 },
  roleTitle: { fontSize: 16, fontWeight: '800', color: colors.primary },
  roleDesc: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },

  sheetActions: {
    gap: 12,
    marginTop: 8,
  },
  sheetActionButton: {
    borderRadius: 14,
    minHeight: 50,
  },

  sheetTitle: { fontSize: 22, fontWeight: '800', color: colors.primary },

  /* Modal centralizado de sucesso conforme referência */
  successBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  successCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 14,
  },
  successSquareIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successModalTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  successModalText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  credBox: {
    alignSelf: 'stretch',
    backgroundColor: colors.surfaceTint,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  credRow: {
    gap: 4,
  },
  credHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  credLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  credPasswordLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  oneTimeTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.primary,
  },
  credValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  passwordCopyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  credPassword: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1.5,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  copyButtonCopied: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  copyButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  credDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  closePrimaryButton: {
    alignSelf: 'stretch',
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  closePrimaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryText,
  },

  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});