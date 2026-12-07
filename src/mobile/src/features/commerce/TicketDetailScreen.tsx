import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { ApiError } from '@/services/api';
import { getTicket, type TicketRecord } from '@/services/commerce';
import { getEvent, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';
import {
  formatDate,
  formatShortDate,
  getTicketEventExpirationMs,
  isTicketEventEnded,
  ticketStatusLabel,
} from './format';
import { TicketQrCode } from './TicketQrCode';
import { TransferTicketModal } from './TransferTicketModal';

const MAX_TIMEOUT_MS = 2_147_483_647;

/** Tela dedicada do ingresso com QR Code dinâmico e transferência (RF-114 e RF-115). */
export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!id) {
        setUnavailable(true);
        setError('Ingresso não encontrado ou indisponível.');
        setLoading(false);
        return;
      }

      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      setError(null);
      setUnavailable(false);

      try {
        const ticketData = await getTicket(id);
        const eventData = await getEvent(ticketData.eventId).catch(() => null);
        setTicket(ticketData);
        setEvent(eventData);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 404)) {
          setUnavailable(true);
          setError('Ingresso não encontrado ou transferido para outra conta.');
        } else {
          setError(messageFromError(e, 'Não foi possível carregar os detalhes do ingresso.'));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void load('initial');
  }, [load]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(Date.now());
        void load('refresh');
      }
    });
    return () => subscription.remove();
  }, [load]);

  useEffect(() => {
    if (ticket?.status !== 'valid') return;
    const expiryMs = getTicketEventExpirationMs(event);
    if (expiryMs === null || expiryMs <= now) return;
    const delay = expiryMs - now;
    if (delay > MAX_TIMEOUT_MS) return;

    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [event, now, ticket?.status]);

  const sectorName =
    event?.sectors.find((item) => item.id === ticket?.sectorId)?.name ?? 'Setor';
  const eventEnded = isTicketEventEnded(event, now);
  const isActive = ticket?.status === 'valid' && !eventEnded;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load('refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.replace('/carteira')}
            accessibilityRole="button"
            style={styles.headerAction}
          >
            <Ionicons name="chevron-back" size={18} color={colors.primary} />
            <Text style={styles.headerLink}>Meus Ingressos</Text>
          </Pressable>

          <Pressable
            onPress={() => void load('refresh')}
            accessibilityRole="button"
            disabled={loading || refreshing}
          >
            <Text style={styles.headerLink}>
              {refreshing ? 'Atualizando...' : 'Atualizar'}
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : unavailable || !ticket ? (
          <View style={styles.card}>
            <Alert variant="error">
              {error ?? 'Ingresso não encontrado ou transferido para outra conta.'}
            </Alert>
            <Button
              label="Voltar para Meus Ingressos"
              onPress={() => router.replace('/carteira')}
            />
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.logoWrap}>
              <Logo size="small" />
            </View>

            {error ? <Alert variant="error">{error}</Alert> : null}

            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusBadge,
                  isActive
                    ? styles.statusValid
                    : ticket.status === 'cancelled'
                      ? styles.statusCancelled
                      : styles.statusUsed,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    isActive
                      ? styles.statusValidText
                      : ticket.status === 'cancelled'
                        ? styles.statusCancelledText
                        : styles.statusUsedText,
                  ]}
                >
                  {ticket.status === 'valid' && eventEnded
                    ? 'Encerrado'
                    : ticketStatusLabel(ticket.status)}
                </Text>
              </View>
            </View>

            <Text style={styles.eventTitle}>{event?.title ?? 'Ingresso PassFlow'}</Text>
            <Text style={styles.eventSubtitle}>
              {event ? `${formatShortDate(event.startsAt)} · ` : ''}
              {sectorName}
              {ticket.seatId ? ` (Assento ${ticket.seatId})` : ''}
            </Text>

            {event?.venue ? (
              <Text style={styles.venueText}>
                {event.venue.name} · {event.venue.city}
              </Text>
            ) : null}

            <Text style={styles.issuedText}>Emitido em {formatDate(ticket.createdAt)}</Text>

            {isActive ? (
              <TicketQrCode code={ticket.code} />
            ) : ticket.status === 'used' ? (
              <View style={styles.inactiveNotice}>
                <Ionicons name="checkmark-done-circle-outline" size={28} color={colors.primary} />
                <Text style={styles.inactiveTitle}>Ingresso já utilizado</Text>
                <Text style={styles.inactiveBody}>
                  {ticket.usedAt
                    ? `Validação registrada em ${formatDate(ticket.usedAt)}.`
                    : 'Este ingresso já foi validado na portaria.'}
                </Text>
              </View>
            ) : ticket.status === 'cancelled' ? (
              <View style={[styles.inactiveNotice, styles.cancelledNotice]}>
                <Ionicons name="close-circle-outline" size={28} color={colors.danger} />
                <Text style={[styles.inactiveTitle, styles.cancelledTitle]}>
                  Ingresso cancelado
                </Text>
                <Text style={styles.inactiveBody}>
                  Este ingresso foi cancelado ou reembolsado e não é mais válido para entrada.
                </Text>
              </View>
            ) : (
              <View style={styles.inactiveNotice}>
                <Ionicons name="time-outline" size={28} color={colors.primary} />
                <Text style={styles.inactiveTitle}>Evento encerrado</Text>
                <Text style={styles.inactiveBody}>
                  Este evento já passou do horário de término e o ingresso não está mais ativo para
                  entrada.
                </Text>
              </View>
            )}

            {isActive ? (
              <Button
                label="Transferir Ingresso"
                variant="outline"
                onPress={() => setTransferOpen(true)}
                style={styles.fullWidthBtn}
              />
            ) : null}

            <Button
              label="Fechar"
              variant="primary"
              onPress={() => router.replace('/carteira')}
              style={styles.fullWidthBtn}
            />
          </View>
        )}
      </ScrollView>

      <TransferTicketModal
        visible={transferOpen}
        ticket={ticket}
        event={event}
        onClose={() => setTransferOpen(false)}
        onSuccess={() => {
          setTransferOpen(false);
          router.replace({ pathname: '/carteira', params: { transferido: '1' } });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerLink: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  centerBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg + 4,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  logoWrap: {
    alignItems: 'center',
  },
  statusRow: {
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  statusValid: {
    backgroundColor: colors.accentSoft,
  },
  statusUsed: {
    backgroundColor: colors.surfaceAlt,
  },
  statusCancelled: {
    backgroundColor: colors.dangerSoft,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  statusValidText: {
    color: colors.accentText,
  },
  statusUsedText: {
    color: colors.textMuted,
  },
  statusCancelledText: {
    color: colors.danger,
  },
  eventTitle: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  eventSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  venueText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  issuedText: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  inactiveNotice: {
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  cancelledNotice: {
    backgroundColor: colors.dangerSoft,
  },
  inactiveTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  cancelledTitle: {
    color: colors.danger,
  },
  inactiveBody: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  fullWidthBtn: {
    width: '100%',
  },
});
