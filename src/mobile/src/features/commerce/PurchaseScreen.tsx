import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { createReservation, getAvailability, type InventoryAvailability, type ReservationItem } from '@/services/commerce';
import { listPublishedEvents, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';
import { formatCurrency, formatDate } from './format';

const MAX_TICKETS_PER_SECTOR = 10;

export default function PurchaseScreen() {
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventSummary | null>(null);
  const [availability, setAvailability] = useState<InventoryAvailability | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedSeats, setSelectedSeats] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setError(null);
    setEvents(null);
    try {
      setEvents(await listPublishedEvents(new Date()));
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível carregar os eventos.'));
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  async function chooseEvent(event: EventSummary) {
    setSelectedEvent(event);
    setAvailability(null);
    setQuantities({});
    setSelectedSeats({});
    setError(null);
    setLoading(true);
    try {
      setAvailability(await getAvailability(event.id));
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível consultar a disponibilidade.'));
    } finally {
      setLoading(false);
    }
  }

  const selectedItems = useMemo<ReservationItem[]>(() => {
    if (!selectedEvent) return [];
    return selectedEvent.sectors.flatMap((sector) => {
      if (selectedEvent.kind === 'seated') {
        return (selectedSeats[sector.id] ?? []).map((seatId) => ({
          sectorId: sector.id,
          seatId,
          quantity: 1,
        }));
      }
      const quantity = quantities[sector.id] ?? 0;
      return quantity ? [{ sectorId: sector.id, quantity }] : [];
    });
  }, [quantities, selectedEvent, selectedSeats]);

  const totalCents = useMemo(() => {
    if (!selectedEvent) return 0;
    return selectedItems.reduce((total, item) => {
      const sector = selectedEvent.sectors.find((candidate) => candidate.id === item.sectorId);
      return total + (sector?.priceCents ?? 0) * item.quantity;
    }, 0);
  }, [selectedEvent, selectedItems]);

  function availableInSector(sectorId: string) {
    return availability?.sectors.find((sector) => sector.sectorId === sectorId)?.available ?? 0;
  }

  function toggleSeat(sectorId: string, seatCode: string) {
    setSelectedSeats((current) => {
      const selected = current[sectorId] ?? [];
      const next = selected.includes(seatCode)
        ? selected.filter((code) => code !== seatCode)
        : selected.length < 4
          ? [...selected, seatCode]
          : selected;
      return { ...current, [sectorId]: next };
    });
  }

  async function reserve() {
    if (!selectedEvent || selectedItems.length === 0 || reserving) return;
    setError(null);
    setReserving(true);
    try {
      const reservation = await createReservation(selectedEvent.id, selectedItems);
      router.push({ pathname: '/checkout', params: { reservationId: reservation.id } });
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível reservar os ingressos selecionados.'));
    } finally {
      setReserving(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} accessibilityRole="button">
            <Text style={styles.back}>‹ Voltar</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/carteira')} accessibilityRole="button">
            <Text style={styles.link}>Meus ingressos</Text>
          </Pressable>
        </View>
        <Text style={styles.title}>Comprar ingressos</Text>
        <Text style={styles.subtitle}>Escolha um evento e os ingressos para continuar.</Text>
        {error ? <Alert variant="error">{error}</Alert> : null}
        {!events ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : events.length === 0 ? (
          <Text style={styles.empty}>Nenhum evento disponível no momento.</Text>
        ) : (
          <View style={styles.section}>
            {events.map((event) => (
              <Pressable
                key={event.id}
                onPress={() => void chooseEvent(event)}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedEvent?.id === event.id }}
                style={[styles.eventCard, selectedEvent?.id === event.id && styles.selectedEvent]}
              >
                <Text style={styles.eventTitle}>{event.title}</Text>
                <Text style={styles.muted}>{formatDate(event.startsAt)}</Text>
                <Text style={styles.muted}>{event.venue.name} · {event.venue.city}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {selectedEvent ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Escolha os ingressos</Text>
            <Text style={styles.muted}>
              {selectedEvent.kind === 'seated'
                ? 'Selecione até 4 assentos. A disponibilidade é atualizada pelo servidor.'
                : 'A quantidade final será confirmada ao reservar.'}
            </Text>
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : availability ? (
              selectedEvent.sectors.map((sector) => {
                const available = availableInSector(sector.id);
                const selectedCount = selectedEvent.kind === 'seated'
                  ? (selectedSeats[sector.id] ?? []).length
                  : quantities[sector.id] ?? 0;
                return (
                  <View key={sector.id} style={styles.sectorCard}>
                    <View style={styles.sectorHeading}>
                      <View style={styles.sectorInfo}>
                        <Text style={styles.sectorName}>{sector.name}</Text>
                        <Text style={styles.muted}>{available} disponíveis · {formatCurrency(sector.priceCents)}</Text>
                      </View>
                      <Text style={styles.quantityLabel}>{selectedCount} selecionado(s)</Text>
                    </View>
                    {selectedEvent.kind === 'seated' ? (
                      <View style={styles.seatGrid}>
                        {(sector.seats ?? []).map((seat) => {
                          const taken = availability.takenSeats.some(
                            (item) => item.sectorId === sector.id && item.seatCode === seat.code,
                          );
                          const selected = (selectedSeats[sector.id] ?? []).includes(seat.code);
                          return (
                            <Pressable
                              key={seat.code}
                              disabled={taken}
                              onPress={() => toggleSeat(sector.id, seat.code)}
                              accessibilityRole="button"
                              accessibilityState={{ disabled: taken, selected }}
                              accessibilityLabel={`Assento ${seat.code}${taken ? ', ocupado' : ''}`}
                              style={[styles.seat, taken && styles.seatTaken, selected && styles.seatSelected]}
                            >
                              <Text style={[styles.seatText, taken && styles.seatTakenText]}>{seat.code}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <View style={styles.quantityControls}>
                        <Pressable
                          onPress={() =>
                            setQuantities((current) => ({
                              ...current,
                              [sector.id]: Math.max(0, (current[sector.id] ?? 0) - 1),
                            }))
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Diminuir quantidade de ${sector.name}`}
                          style={styles.stepper}
                        >
                          <Text style={styles.stepperText}>−</Text>
                        </Pressable>
                        <Text style={styles.quantityValue}>{quantities[sector.id] ?? 0}</Text>
                        <Pressable
                          onPress={() =>
                            setQuantities((current) => ({
                              ...current,
                              [sector.id]: Math.min(
                                MAX_TICKETS_PER_SECTOR,
                                available,
                                (current[sector.id] ?? 0) + 1,
                              ),
                            }))
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Aumentar quantidade de ${sector.name}`}
                          disabled={available === 0 || (quantities[sector.id] ?? 0) >= MAX_TICKETS_PER_SECTOR}
                          style={styles.stepper}
                        >
                          <Text style={styles.stepperText}>+</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })
            ) : null}
          </View>
        ) : null}

        {selectedItems.length > 0 ? (
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total estimado</Text>
            <Text style={styles.total}>{formatCurrency(totalCents)}</Text>
            <Text style={styles.muted}>O valor final é confirmado pelo servidor no pedido.</Text>
          </View>
        ) : null}
        <Button
          label="Reservar e continuar"
          variant="accent"
          onPress={() => void reserve()}
          loading={reserving}
          disabled={!selectedEvent || loading || selectedItems.length === 0}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  link: { color: colors.primary, fontWeight: '700' },
  title: { color: colors.primary, fontWeight: '800', fontSize: 26 },
  subtitle: { color: colors.textMuted, fontSize: 15 },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.primary, fontWeight: '800', fontSize: 19 },
  eventCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  selectedEvent: { borderColor: colors.primary, borderWidth: 2 },
  eventTitle: { color: colors.primary, fontWeight: '800', fontSize: 17 },
  muted: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  empty: { color: colors.textMuted, textAlign: 'center', padding: spacing.lg },
  sectorCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  sectorHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  sectorInfo: { flex: 1, gap: 2 },
  sectorName: { color: colors.primary, fontWeight: '800', fontSize: 16 },
  quantityLabel: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  quantityControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepper: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperText: { color: colors.primary, fontSize: 24, fontWeight: '700' },
  quantityValue: { color: colors.text, fontSize: 18, fontWeight: '700', minWidth: 24, textAlign: 'center' },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  seat: {
    minWidth: 42,
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  seatSelected: { backgroundColor: colors.accentSoft, borderColor: colors.accentStrong },
  seatTaken: { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
  seatText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  seatTakenText: { color: colors.textMuted },
  totalCard: {
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  totalLabel: { color: colors.textMuted, fontSize: 14 },
  total: { color: colors.primary, fontSize: 24, fontWeight: '800' },
});
