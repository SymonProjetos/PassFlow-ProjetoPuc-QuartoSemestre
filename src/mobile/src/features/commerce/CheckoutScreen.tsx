import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import {
  cancelReservation,
  createOrder,
  getOrder,
  getReservation,
  listOrders,
  type OrderRecord,
  type Reservation,
} from '@/services/commerce';
import { getEvent, type EventSummary } from '@/services/events';
import { getProfile, type UserProfile } from '@/services/profile';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';
import { formatCurrency, formatDate, formatCountdown, remainingSeconds } from './format';

export default function CheckoutScreen() {
  const { reservationId } = useLocalSearchParams<{ reservationId?: string }>();
  const { user } = useAuth();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmLeaving, setConfirmLeaving] = useState(false);
  const [paymentAttempted, setPaymentAttempted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [allowExit, setAllowExit] = useState(false);
  const routedOrderId = useRef<string | null>(null);
  const pendingNavigation = useRef<null | (() => void)>(null);
  const awaitingPaymentReturn = useRef(false);
  const mountedRef = useRef(true);
  const disablePrevention = usePreventRemove(!allowExit && Boolean(reservationId), ({ repeat }) => {
    if (loading || submitting || leaving) {
      setError('Aguarde a operação em andamento antes de sair.');
      return;
    }
    pendingNavigation.current = repeat;
    setConfirmLeaving(true);
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!reservationId) {
        setError('A reserva não foi informada.');
        setLoading(false);
        return;
      }
      try {
        const [currentReservation, currentProfile, orders] = await Promise.all([
          getReservation(reservationId),
          getProfile(),
          listOrders().catch(() => null),
        ]);
        const currentEvent = await getEvent(currentReservation.eventId);
        if (!mounted) return;
        setReservation(currentReservation);
        setProfile(currentProfile);
        setEvent(currentEvent);
        setSecondsLeft(remainingSeconds(currentReservation.expiresAt));
        const relatedOrder = orders?.find(item => item.reservationId === currentReservation.id);
        if (relatedOrder?.status === 'pending_payment' || relatedOrder?.status === 'paid') setOrder(relatedOrder);
        if (!orders || relatedOrder) setPaymentAttempted(true);
      } catch (e) {
        if (mounted) setError(messageFromError(e, 'Não foi possível carregar o checkout.'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [reservationId]);

  useEffect(() => {
    if (!reservation?.expiresAt) return;
    const timer = setInterval(() => {
      setSecondsLeft(remainingSeconds(reservation.expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [reservation?.expiresAt]);

  const checkPayment = useCallback(async (_returnedFromStripe = false) => {
    if (!order?.id || refreshing || routedOrderId.current === order.id) return;
    setRefreshing(true);
    try {
      const current = await getOrder(order.id);
      if (!mountedRef.current) return;
      setOrder(current);
      setNotice(
        current.status === 'pending_payment'
          ? 'O pagamento ainda está sendo confirmado. Você pode atualizar novamente em instantes.'
          : null,
      );
      if (current.status === 'paid' && routedOrderId.current !== current.id) {
        routedOrderId.current = current.id;
        setAllowExit(true); disablePrevention();
        router.replace({ pathname: '/pagamento/sucesso', params: { orderId: current.id } });
      } else if (current.status === 'cancelled' && routedOrderId.current !== current.id) {
        routedOrderId.current = current.id;
        setAllowExit(true); disablePrevention();
        router.replace({ pathname: '/pagamento/cancelamento', params: { orderId: current.id } });
      }
    } catch (e) {
      if (mountedRef.current) {
        setError(messageFromError(e, 'Não foi possível atualizar o pagamento.'));
      }
    } finally {
      if (mountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [order?.id, refreshing, disablePrevention]);

  useEffect(() => {
    if (!order?.id) return;
    const urlSubscription = Linking.addEventListener('url', ({ url }) => {
      if (url.includes('/pagamento/sucesso') || url.includes('/pagamento/cancelamento')) {
        routedOrderId.current = order.id;
        awaitingPaymentReturn.current = false;
        setAllowExit(true); disablePrevention();
      }
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const returnedFromStripe = awaitingPaymentReturn.current;
        awaitingPaymentReturn.current = false;
        void checkPayment(returnedFromStripe);
      }
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void checkPayment();
    }, 8000);
    return () => {
      urlSubscription.remove();
      subscription.remove();
      clearInterval(timer);
    };
  }, [checkPayment, order?.id, disablePrevention]);

  const orderTotal = useMemo(() => {
    if (!event || !reservation) return 0;
    return reservation.items.reduce((total, item) => {
      const sector = event.sectors.find((candidate) => candidate.id === item.sectorId);
      return total + (sector?.priceCents ?? 0) * item.quantity;
    }, 0);
  }, [event, reservation]);

  async function startPayment() {
    if (!reservation || submitting || secondsLeft <= 0) return;
    if (!order?.paymentUrl && secondsLeft < 32 * 60) {
      setError('A reserva está perto de expirar para iniciar um novo Checkout Stripe. Volte e reserve os ingressos novamente.');
      return;
    }
    setError(null);
    setNotice(null);
    setPaymentAttempted(true);
    setSubmitting(true);
    try {
      const created = order?.paymentUrl ? order : await createOrder(reservation.id);
      setOrder(created);
      if (!created.paymentUrl) {
        setNotice('Pedido criado. O link de pagamento ainda não está disponível.');
        return;
      }
      const paymentUrl = new URL(created.paymentUrl);
      if (paymentUrl.protocol !== 'https:' || paymentUrl.hostname !== 'checkout.stripe.com') {
        throw new Error('O link de pagamento retornado pelo servidor não é confiável.');
      }
      awaitingPaymentReturn.current = true;
      await Linking.openURL(paymentUrl.toString());
    } catch (e) {
      awaitingPaymentReturn.current = false;
      setError(messageFromError(e, 'Não foi possível iniciar o pagamento seguro pelo Stripe.'));
    } finally {
      setSubmitting(false);
    }
  }

  function leaveCheckout() {
    if (loading || submitting || leaving) return;
    pendingNavigation.current = null;
    setConfirmLeaving(true);
  }

  async function confirmExit() {
    if (leaving || submitting) return;
    setLeaving(true);
    try {
      if (reservation?.status === 'pending' && !order && !paymentAttempted) {
        await cancelReservation(reservation.id);
      }
      const repeat = pendingNavigation.current;
      pendingNavigation.current = null;
      setConfirmLeaving(false);
      setAllowExit(true);
      disablePrevention();
      if (repeat) repeat();
      else if (router.canGoBack()) router.back();
      else router.replace('/comprar');
    } catch (e) {
      setConfirmLeaving(false);
      setError(messageFromError(e, 'Não foi possível liberar a reserva. Tente novamente.'));
    } finally { setLeaving(false); }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={leaveCheckout} disabled={submitting || leaving} accessibilityRole="button">
          <Text style={styles.back}>‹ Voltar</Text>
        </Pressable>
        <Text style={styles.title}>Checkout / Revisão</Text>
        <View style={[styles.timer, secondsLeft <= 300 && styles.timerUrgent]}>
          <Text style={styles.timerText}>
            {secondsLeft > 0
              ? `Seus ingressos estão reservados. Conclua a compra em ${formatCountdown(secondsLeft)}`
              : 'O tempo da reserva terminou.'}
          </Text>
        </View>
        {error ? <Alert variant="error">{error}</Alert> : null}
        {notice ? <Alert variant="success">{notice}</Alert> : null}
        {!reservation || !event ? (
          <Button label="Tentar novamente" variant="outline" onPress={() => router.replace('/comprar')} />
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dados do titular</Text>
              <InfoRow label="Nome completo" value={profile?.name ?? user?.name ?? '—'} />
              <InfoRow label="E-mail" value={profile?.email ?? user?.email ?? '—'} />
              <InfoRow label="CPF/CNPJ" value={profile?.document ?? 'Não informado'} />
              {profile?.phone ? <InfoRow label="Telefone / celular" value={profile.phone} /> : null}
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Pagamento seguro (Stripe)</Text>
              <Text style={styles.bodyText}>O pagamento será processado no ambiente seguro do Stripe Checkout.</Text>
              <View style={styles.stripeNote}>
                <Text style={styles.stripeMark}>S</Text>
                <Text style={styles.muted}>Os dados do cartão não são armazenados pelo PassFlow.</Text>
              </View>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Resumo do pedido</Text>
              <Text style={styles.eventTitle}>{event.title}</Text>
              <Text style={styles.muted}>{formatDate(event.startsAt)} · {event.venue.name}</Text>
              {reservation.items.map((item, index) => {
                const sector = event.sectors.find((candidate) => candidate.id === item.sectorId);
                return (
                  <View key={`${item.sectorId}-${item.seatId ?? index}`} style={styles.orderRow}>
                    <Text style={styles.bodyText}>
                      {sector?.name ?? 'Setor'}{item.seatId ? ` · Assento ${item.seatId}` : ''}
                      {item.quantity > 1 ? ` · ${item.quantity} ingressos` : ''}
                    </Text>
                    <Text style={styles.bodyText}>
                      {formatCurrency((sector?.priceCents ?? 0) * item.quantity)}
                    </Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.footer}>
              <View style={styles.totalRow}>
                <Text style={styles.muted}>Total estimado</Text>
                <Text style={styles.total}>{formatCurrency(order?.totalCents ?? orderTotal)}</Text>
              </View>
              {order?.status === 'pending_payment' ? (
                <>
                  <Button
                    label="Abrir pagamento no Stripe"
                    variant="accent"
                    onPress={() => void startPayment()}
                    loading={submitting}
                    disabled={secondsLeft <= 0 || (!order.paymentUrl && secondsLeft < 32 * 60)}
                  />
                  <Button
                    label="Já finalizei — atualizar status"
                    variant="outline"
                    onPress={() => void checkPayment()}
                    loading={refreshing}
                  />
                </>
              ) : (
                    <Button
                      label={order ? 'Ir para pagamento no Stripe' : 'Preparar pagamento no Stripe'}
                  variant="accent"
                  onPress={() => void startPayment()}
                  loading={submitting}
                  disabled={
                    secondsLeft <= 0 ||
                    order?.status === 'cancelled' ||
                    (!order?.paymentUrl && secondsLeft < 32 * 60)
                  }
                />
              )}
              {order ? (
                <Text style={styles.muted}>
                  Ao retornar do Stripe, o status será consultado no servidor antes de confirmar a compra.
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
      <Modal
        visible={confirmLeaving}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!leaving) setConfirmLeaving(false); }}
      >
        <View style={styles.backdrop}>
          <View style={styles.leaveModal}>
            <Text style={styles.cardTitle}>{!reservation || order || paymentAttempted ? 'Reserva ainda ativa' : 'Liberar reserva?'}</Text>
            <Text style={styles.muted}>
              {!reservation || order || paymentAttempted
                ? `Se sair, a reserva poderá continuar ativa até o prazo terminar${reservation ? ` (${formatCountdown(secondsLeft)})` : ''}. A sessão de pagamento pode continuar válida.`
                : 'Ao voltar, sua reserva será cancelada e os ingressos ficarão disponíveis novamente.'}
            </Text>
            <Button label="Continuar no checkout" disabled={leaving} onPress={() => { pendingNavigation.current = null; setConfirmLeaving(false); }} />
            <Button
              label={!reservation || order || paymentAttempted ? 'Sair mesmo assim' : 'Liberar e voltar'}
              variant="outline"
              loading={leaving}
              onPress={() => void confirmExit()}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  back: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  title: { color: colors.primary, fontWeight: '800', fontSize: 24 },
  timer: { backgroundColor: colors.accentSoft, padding: spacing.md, borderRadius: radius.sm },
  timerUrgent: { backgroundColor: colors.dangerSoft },
  timerText: { color: colors.primary, fontWeight: '700', textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: { color: colors.primary, fontWeight: '800', fontSize: 16, paddingBottom: spacing.xs },
  infoRow: { gap: 3 },
  infoLabel: { color: colors.textMuted, textTransform: 'uppercase', fontSize: 11, fontWeight: '700' },
  infoValue: { color: colors.text, fontSize: 15, paddingVertical: spacing.sm },
  bodyText: { color: colors.text, fontSize: 14, lineHeight: 20 },
  stripeNote: { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, padding: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  stripeMark: { color: colors.primaryText, backgroundColor: '#635bff', fontWeight: '800', padding: spacing.sm, borderRadius: radius.sm },
  muted: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  eventTitle: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  footer: { gap: spacing.sm },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  total: { color: colors.primary, fontSize: 22, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,35,64,0.6)', justifyContent: 'center', padding: spacing.lg },
  leaveModal: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
});
