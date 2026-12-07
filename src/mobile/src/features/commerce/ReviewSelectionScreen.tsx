import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ApiError } from '@/services/api';
import { createReservation, type ReservationItem } from '@/services/commerce';
import { getEvent, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';
import { formatCurrency, formatDate } from './format';

function parseItems(raw: string | undefined): ReservationItem[] {
  try {
    const items: unknown = JSON.parse(raw ?? '');
    if (!Array.isArray(items) || items.length === 0) return [];
    if (!items.every(item => item && typeof item.sectorId === 'string' && item.sectorId.length > 0 &&
      Number.isInteger(item.quantity) && item.quantity > 0 &&
      (item.seatId === undefined || (typeof item.seatId === 'string' && item.seatId.length > 0)))) return [];
    return items.map(({ sectorId, seatId, quantity }) => ({ sectorId, ...(seatId ? { seatId } : {}), quantity }));
  } catch { return []; }
}

export default function ReviewSelectionScreen() {
  const { eventId, items: rawItems } = useLocalSearchParams<{ eventId?: string; items?: string }>();
  const items = useMemo(() => parseItems(rawItems), [rawItems]);
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState('');
  const disablePrevention = usePreventRemove(reserving, () => setError('Aguarde a confirmação da reserva antes de sair.'));

  useEffect(() => {
    let active = true;
    async function load() {
      if (!eventId || !items.length) {
        setError('Seleção inválida. Volte ao evento e escolha os ingressos novamente.');
        setLoading(false);
        return;
      }
      try {
        const data = await getEvent(eventId);
        if (active) setEvent(data);
      } catch {
        if (active) setError('Não foi possível carregar os dados do evento.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [eventId, items]);

  const selectionValid = Boolean(event && items.length && items.every(item => {
    const sector = event.sectors.find(candidate => candidate.id === item.sectorId);
    if (!sector) return false;
    return event.kind === 'seated'
      ? item.quantity === 1 && sector.seats?.some(seat => seat.code === item.seatId && seat.available !== false)
      : !item.seatId;
  }));
  const total = event ? items.reduce((sum, item) => {
    const sector = event.sectors.find(candidate => candidate.id === item.sectorId);
    return sum + (sector?.priceCents ?? 0) * item.quantity;
  }, 0) : 0;

  async function reserve() {
    if (!event || !selectionValid || reserving) return;
    setReserving(true); setError('');
    try {
      const reservation = await createReservation(event.id, items);
      setReserving(false);
      disablePrevention();
      router.replace({ pathname: '/checkout', params: { reservationId: reservation.id } });
    } catch (cause) {
      setError(cause instanceof ApiError && cause.isNetworkError
        ? 'Não foi possível confirmar a reserva. Os lugares podem ficar temporariamente indisponíveis; confira a seleção antes de tentar novamente.'
        : messageFromError(cause, 'Não foi possível reservar os ingressos. Confira a disponibilidade.'));
    } finally { setReserving(false); }
  }

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <Pressable accessibilityRole="button" disabled={reserving} onPress={() => router.back()}><Text style={styles.back}>‹ Voltar ao evento</Text></Pressable>
      <Text style={styles.title}>Confira seus ingressos</Text>
      <Text style={styles.muted}>Os lugares ainda não estão reservados. Confirme abaixo para fazer a reserva temporária.</Text>
      {loading ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
      {event && !selectionValid ? <Alert variant="warning">A seleção não está mais disponível. Volte ao evento e escolha novamente.</Alert> : null}
      {event && selectionValid ? <>
        <View style={styles.card}>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <Text style={styles.muted}>{formatDate(event.startsAt)} · {event.venue.name}</Text>
          {items.map((item, index) => {
            const sector = event.sectors.find(candidate => candidate.id === item.sectorId)!;
            return <View key={`${item.sectorId}-${item.seatId ?? index}`} style={styles.row}>
              <Text style={styles.item}>{sector.name}{item.seatId ? ` · Assento ${item.seatId}` : ` · ${item.quantity} ingresso(s)`}</Text>
              <Text style={styles.item}>{formatCurrency(sector.priceCents * item.quantity)}</Text>
            </View>;
          })}
          <View style={styles.row}><Text style={styles.eventTitle}>Total estimado</Text><Text style={styles.eventTitle}>{formatCurrency(total)}</Text></View>
        </View>
        <Button label="Reservar e continuar" variant="accent" loading={reserving} onPress={() => void reserve()} />
      </> : null}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  back: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  title: { color: colors.primary, fontWeight: '800', fontSize: 24 },
  muted: { color: colors.textMuted, lineHeight: 20 },
  card: { padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface, gap: spacing.md },
  eventTitle: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  item: { color: colors.text, flexShrink: 1 },
});
