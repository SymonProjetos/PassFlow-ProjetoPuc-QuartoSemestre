import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  listOrders,
  listTickets,
  requestRefund,
  type OrderRecord,
  type TicketRecord,
} from '@/services/commerce';
import { getEvent, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';
import {
  formatCurrency,
  formatDate,
  formatTicketDateParts,
  getTicketEventExpirationMs,
  isTicketActive,
  isTicketEventEnded,
  orderStatusLabel,
  ticketStatusLabel,
} from './format';
import { TransferTicketModal } from './TransferTicketModal';

type WalletTab = 'upcoming' | 'past' | 'orders';
const MAX_TIMEOUT_MS = 2_147_483_647;

/** Carteira digital do comprador: ingressos (RF-114/115) e pedidos/reembolso (RF-116/120). */
export default function WalletScreen() {
  const { transferido } = useLocalSearchParams<{ transferido?: string }>();

  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [events, setEvents] = useState<Record<string, EventSummary>>({});
  const [tab, setTab] = useState<WalletTab>('upcoming');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    transferido === '1'
      ? 'Ingresso transferido com sucesso. O destinatário receberá um aviso por e-mail em instantes.'
      : null,
  );
  const [pendingTicketSync, setPendingTicketSync] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const [transferTarget, setTransferTarget] = useState<TicketRecord | null>(null);
  const [refundTarget, setRefundTarget] = useState<OrderRecord | null>(null);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState(false);

  useEffect(() => {
    if (transferido === '1') {
      setNotice(
        'Ingresso transferido com sucesso. O destinatário receberá um aviso por e-mail em instantes.',
      );
    }
  }, [transferido]);

  const load = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    setError(null);

    try {
      const [ticketData, orderData] = await Promise.all([
        listTickets(),
        listOrders(),
      ]);

      const eventIds = [
        ...new Set([
          ...ticketData.map((ticket) => ticket.eventId),
          ...orderData.flatMap((order) => order.items.map((item) => item.eventId)),
        ]),
      ];

      const eventEntries = await Promise.all(
        eventIds.map(async (eventId) => [eventId, await getEvent(eventId).catch(() => null)] as const),
      );

      const loadedEvents: Record<string, EventSummary> = {};
      for (const [eventId, eventData] of eventEntries) {
        if (eventData) loadedEvents[eventId] = eventData;
      }

      setTickets(ticketData);
      setOrders(orderData);
      setEvents(loadedEvents);
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível carregar sua carteira.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load('initial');
  }, [load]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(Date.now());
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let nextExpiryMs: number | null = null;
    for (const ticket of tickets) {
      if (ticket.status !== 'valid') continue;
      const expiryMs = getTicketEventExpirationMs(events[ticket.eventId]);
      if (expiryMs !== null && expiryMs > now) {
        if (nextExpiryMs === null || expiryMs < nextExpiryMs) {
          nextExpiryMs = expiryMs;
        }
      }
    }
    if (nextExpiryMs === null) return;
    const delay = nextExpiryMs - now;
    if (delay > MAX_TIMEOUT_MS) return;

    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [events, now, tickets]);

  const visibleTickets = useMemo(
    () =>
      tickets.filter((ticket) => {
        const active = isTicketActive(ticket, events[ticket.eventId], now);
        return tab === 'upcoming' ? active : !active;
      }),
    [events, now, tab, tickets],
  );

  function handleSelectTab(nextTab: WalletTab) {
    setTab(nextTab);
    if (pendingTicketSync && (nextTab === 'upcoming' || nextTab === 'past')) {
      setPendingTicketSync(false);
      void load('refresh');
    }
  }

  async function submitRefund() {
    if (!refundTarget || refunding) return;
    setRefundError(null);
    setRefunding(true);

    try {
      const updatedOrder = await requestRefund(refundTarget.id);
      setOrders((prev) =>
        prev.map((item) => (item.id === updatedOrder.id ? updatedOrder : item)),
      );
      setRefundTarget(null);
      setPendingTicketSync(true);
      setNotice(
        'Reembolso solicitado com sucesso. Os ingressos vinculados serão cancelados em instantes e você receberá a confirmação por e-mail em instantes.',
      );
      void load('refresh');
    } catch (e) {
      setRefundError(messageFromError(e, 'Não foi possível solicitar o reembolso.'));
    } finally {
      setRefunding(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load('refresh')}
            tintColor={colors.primary}
          />
        }
      >
        <Text style={styles.title}>Meus Ingressos</Text>

        {notice ? <Alert variant="success">{notice}</Alert> : null}
        {error ? <Alert variant="error">{error}</Alert> : null}

        <View style={styles.tabs}>
          <Pressable
            onPress={() => handleSelectTab('upcoming')}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'upcoming' }}
            style={[styles.tab, tab === 'upcoming' && styles.activeTab]}
          >
            <Text style={[styles.tabText, tab === 'upcoming' && styles.activeTabText]}>
              Próximos
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleSelectTab('past')}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'past' }}
            style={[styles.tab, tab === 'past' && styles.activeTab]}
          >
            <Text style={[styles.tabText, tab === 'past' && styles.activeTabText]}>
              Passados
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleSelectTab('orders')}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'orders' }}
            style={[styles.tab, tab === 'orders' && styles.activeTab]}
          >
            <Text style={[styles.tabText, tab === 'orders' && styles.activeTabText]}>
              Pedidos
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : tab === 'orders' ? (
          orders.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.empty}>Nenhum pedido encontrado.</Text>
              <Button
                label="Explorar eventos"
                variant="outline"
                onPress={() => router.push('/eventos')}
              />
            </View>
          ) : (
            orders.map((order) => {
              const event = events[order.items[0]?.eventId];
              const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

              return (
                <View key={order.id} style={styles.orderCard}>
                  <View style={styles.orderHeading}>
                    <Text style={styles.eventTitle}>{event?.title ?? 'Pedido'}</Text>
                    <View
                      style={[
                        styles.orderBadge,
                        order.status === 'paid'
                          ? styles.orderPaidBadge
                          : order.status === 'refunded' || order.status === 'cancelled'
                            ? styles.orderCancelledBadge
                            : styles.orderPendingBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.orderStatus,
                          order.status === 'paid'
                            ? styles.orderPaidText
                            : order.status === 'refunded' || order.status === 'cancelled'
                              ? styles.orderCancelledText
                              : styles.orderPendingText,
                        ]}
                      >
                        {orderStatusLabel(order.status)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.muted}>
                    Pedido #{order.id.slice(-8)} · {formatDate(order.createdAt)}
                  </Text>

                  <Text style={styles.muted}>
                    {totalItems} {totalItems === 1 ? 'ingresso' : 'ingressos'}
                  </Text>

                  <Text style={styles.orderAmount}>{formatCurrency(order.totalCents)}</Text>

                  {order.status === 'paid' ? (
                    <Button
                      label="Solicitar reembolso"
                      variant="outline"
                      onPress={() => {
                        setRefundError(null);
                        setRefundTarget(order);
                      }}
                    />
                  ) : null}
                </View>
              );
            })
          )
        ) : visibleTickets.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.empty}>
              {tab === 'upcoming'
                ? 'Você ainda não tem ingressos próximos.'
                : 'Nenhum ingresso passado.'}
            </Text>
            {tab === 'upcoming' ? (
              <Button
                label="Explorar eventos"
                variant="outline"
                onPress={() => router.push('/eventos')}
              />
            ) : null}
          </View>
        ) : (
          visibleTickets.map((ticket) => {
            const event = events[ticket.eventId];
            const sector = event?.sectors.find((item) => item.id === ticket.sectorId);
            const dateParts = event ? formatTicketDateParts(event.startsAt) : null;
            const eventEnded = isTicketEventEnded(event, now);
            const isActive = ticket.status === 'valid' && !eventEnded;

            return (
              <View key={ticket.id} style={styles.ticketCard}>
                <View style={styles.ticketDate}>
                  <Text style={styles.month}>{dateParts?.month ?? '—'}</Text>
                  <Text style={styles.day}>{dateParts?.day ?? '—'}</Text>
                  <Text style={styles.year}>{dateParts?.year ?? ''}</Text>
                  {dateParts?.time ? (
                    <View style={styles.timeRow}>
                      <Ionicons name="time-outline" size={12} color={colors.textMuted} />
                      <Text style={styles.timeText}>{dateParts.time}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.ticketDetails}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/carteira/[id]', params: { id: ticket.id } })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir detalhes do ingresso ${event?.title ?? ''}`}
                    style={styles.ticketSummaryPress}
                  >
                    <Text style={styles.eventTitle}>{event?.title ?? 'Evento'}</Text>

                    <View style={styles.locationRow}>
                      <Ionicons name="location-outline" size={13} color={colors.textMuted} />
                      <Text style={styles.muted} numberOfLines={1}>
                        {event?.venue
                          ? `${event.venue.name} - ${event.venue.city}`
                          : 'Local indisponível'}
                      </Text>
                    </View>

                    <View style={styles.ticketMeta}>
                      <View style={styles.metaColumn}>
                        <Text style={styles.metaLabel}>SETOR</Text>
                        <Text style={styles.metaValue} numberOfLines={1}>
                          {sector?.name ?? 'Setor'}
                        </Text>
                      </View>
                      <View style={styles.metaDivider} />
                      <View style={styles.metaColumn}>
                        <Text style={styles.metaLabel}>
                          {ticket.seatId ? 'ASSENTO' : 'STATUS'}
                        </Text>
                        <Text style={styles.metaValue} numberOfLines={1}>
                          {ticket.seatId
                            ? ticket.seatId
                            : ticket.status === 'valid' && eventEnded
                              ? 'Encerrado'
                              : ticketStatusLabel(ticket.status)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>

                  {isActive ? (
                    <>
                      <Button
                        label="Abrir QR Code"
                        variant="accent"
                        onPress={() =>
                          router.push({ pathname: '/carteira/[id]', params: { id: ticket.id } })
                        }
                      />
                      <Button
                        label="Transferir Ingresso"
                        variant="outline"
                        onPress={() => setTransferTarget(ticket)}
                      />
                    </>
                  ) : (
                    <Pressable
                      onPress={() =>
                        router.push({ pathname: '/carteira/[id]', params: { id: ticket.id } })
                      }
                      accessibilityRole="button"
                      style={styles.unavailable}
                    >
                      <Text style={styles.muted}>
                        {ticket.status === 'used'
                          ? 'Ingresso utilizado'
                          : ticket.status === 'cancelled'
                            ? 'Ingresso cancelado'
                            : 'Evento encerrado'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <TransferTicketModal
        visible={Boolean(transferTarget)}
        ticket={transferTarget}
        event={transferTarget ? events[transferTarget.eventId] : null}
        onClose={() => setTransferTarget(null)}
        onSuccess={async () => {
          setTransferTarget(null);
          setNotice(
            'Ingresso transferido com sucesso. O destinatário receberá um aviso por e-mail em instantes.',
          );
          await load('refresh');
        }}
      />

      <ConfirmModal
        visible={Boolean(refundTarget)}
        title="Solicitar reembolso?"
        description="Esta ação é irreversível. O reembolso exige pelo menos 24h de antecedência do evento e nenhum ingresso utilizado. Você receberá a confirmação por e-mail em instantes."
        confirmLabel="Confirmar solicitação"
        cancelLabel="Voltar"
        confirmVariant="danger"
        error={refundError}
        loading={refunding}
        onConfirm={() => void submitRefund()}
        onCancel={() => {
          setRefundError(null);
          setRefundTarget(null);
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  back: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  link: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  title: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  activeTab: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.textMuted,
    fontWeight: '700',
    fontSize: 13,
  },
  activeTabText: {
    color: colors.primaryText,
  },
  centerBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyBox: {
    gap: spacing.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  empty: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 14,
  },
  ticketCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  ticketDate: {
    width: 86,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    gap: 2,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  month: {
    color: colors.accentStrong,
    fontSize: 12,
    fontWeight: '800',
  },
  day: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '800',
  },
  year: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  timeText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  ticketDetails: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  ticketSummaryPress: {
    gap: spacing.xs + 2,
  },
  eventTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  muted: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
  ticketMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    marginTop: 2,
  },
  metaColumn: {
    flex: 1,
    gap: 2,
  },
  metaDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
    marginHorizontal: spacing.sm,
  },
  metaLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  metaValue: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  unavailable: {
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
  },
  orderCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  orderHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orderBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  orderPaidBadge: {
    backgroundColor: colors.successSoft,
  },
  orderPendingBadge: {
    backgroundColor: colors.warningSoft,
  },
  orderCancelledBadge: {
    backgroundColor: colors.dangerSoft,
  },
  orderStatus: {
    fontSize: 11,
    fontWeight: '800',
  },
  orderPaidText: {
    color: colors.success,
  },
  orderPendingText: {
    color: colors.warning,
  },
  orderCancelledText: {
    color: colors.danger,
  },
  orderAmount: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: '800',
  },
});
