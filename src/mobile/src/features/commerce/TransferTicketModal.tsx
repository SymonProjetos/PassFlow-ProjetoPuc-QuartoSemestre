import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/fields';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/services/api';
import { transferTicket, type TicketRecord } from '@/services/commerce';
import type { EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { isValidEmail, messageFromError } from '@/utils/validation';

interface TransferTicketModalProps {
  visible: boolean;
  ticket: TicketRecord | null;
  event?: EventSummary | null;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
}

/** Modal reutilizável de transferência de titularidade do ingresso (RF-115 + aviso RF-120). */
export function TransferTicketModal({
  visible,
  ticket,
  event,
  onClose,
  onSuccess,
}: TransferTicketModalProps) {
  const { user } = useAuth();
  const [recipientEmail, setRecipientEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      setRecipientEmail('');
      setError(null);
      setSubmitting(false);
    }
  }, [visible, ticket?.id]);

  function handleClose() {
    if (submitting) return;
    onClose();
  }

  async function submit() {
    if (!ticket || submitting) return;

    const cleanEmail = recipientEmail.trim();
    if (!isValidEmail(cleanEmail)) {
      setError('Informe um e-mail válido para o destinatário.');
      return;
    }

    if (user?.email && cleanEmail.toLowerCase() === user.email.trim().toLowerCase()) {
      setError('Você não pode transferir o ingresso para o seu próprio e-mail.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await transferTicket(ticket.id, cleanEmail);
      await onSuccess();
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setError('Destinatário não encontrado. Confira se o e-mail possui cadastro no PassFlow.');
      } else {
        setError(messageFromError(e, 'Não foi possível transferir o ingresso.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const sectorName =
    event?.sectors.find((item) => item.id === ticket?.sectorId)?.name ?? 'Setor';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose}>
          <Pressable style={styles.modal} onPress={() => {}}>
            <View style={styles.header}>
              <View style={styles.badge}>
                <Ionicons name="swap-horizontal" size={24} color={colors.accentText} />
              </View>
              <Text style={styles.title}>Transferir Ingresso</Text>
              <Text style={styles.subtitle}>
                Informe o e-mail da conta PassFlow que receberá a titularidade deste ingresso.
              </Text>
            </View>

            {ticket ? (
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>{event?.title ?? 'Ingresso'}</Text>
                <Text style={styles.summaryMeta}>
                  {sectorName}
                  {ticket.seatId ? ` · Assento ${ticket.seatId}` : ' · Ingresso individual'}
                </Text>
              </View>
            ) : null}

            <View style={styles.warningBox}>
              <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
              <Text style={styles.warningText}>
                Esta ação é irreversível: o QR Code atual será invalidado na hora e o destinatário
                receberá um aviso por e-mail em instantes.
              </Text>
            </View>

            {error ? <Alert variant="error">{error}</Alert> : null}

            <TextField
              label="E-mail do destinatário"
              icon="mail-outline"
              value={recipientEmail}
              onChangeText={(text) => {
                setRecipientEmail(text);
                if (error) setError(null);
              }}
              placeholder="E-mail do destinatário"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              inputMode="email"
              accessibilityLabel="E-mail do destinatário"
            />

            <Button
              label="Confirmar transferência"
              variant="accent"
              onPress={() => void submit()}
              loading={submitting}
              disabled={submitting}
            />
            <Button
              label="Voltar"
              variant="outline"
              onPress={handleClose}
              disabled={submitting}
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  summaryCard: {
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.sm,
    padding: spacing.sm + 4,
    gap: 2,
  },
  summaryTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  summaryMeta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.sm,
    padding: spacing.sm + 4,
  },
  warningText: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
});
