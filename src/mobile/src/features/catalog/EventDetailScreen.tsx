import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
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
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, formatShortDate, formatTime } from '@/features/commerce/format';
import { ApiError } from '@/services/api';
import {
  createReservation,
  getAvailability,
  type InventoryAvailability,
  type ReservationItem,
} from '@/services/commerce';
import { getEvent, resolveEventImageUrl, type EventSummary } from '@/services/events';
import { colors } from '@/theme';
import { messageFromError } from '@/utils/validation';
import {
  formatEventLocation,
  formatVenueFullAddress,
  getEventModeLabel,
  getStartingPriceCents,
} from './catalog.helpers';
import { SeatMapModal } from './SeatMapModal';

const MAX_TICKETS_PER_SECTOR = 10;
const MAX_SEATED_TICKETS = 4;

/** Tela pública de detalhes do evento e seleção de ingressos (RF-108). */
export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();

  const [event, setEvent] = useState<EventSummary | null>(null);
  const [availability, setAvailability] = useState<InventoryAvailability | null>(null);
  const [availabilityUnavailable, setAvailabilityUnavailable] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedSeats, setSelectedSeats] = useState<Record<string, string[]>>({});
  const [seatMapOpen, setSeatMapOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reserveError, setReserveError] = useState<string | null>(null);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      setError(null);
      setNotFound(false);
      setAvailabilityUnavailable(false);

      try {
        const [eventData, availabilityData] = await Promise.all([
          getEvent(id),
          getAvailability(id).catch(() => null),
        ]);
        setEvent(eventData);
        setAvailability(availabilityData);
        setAvailabilityUnavailable(availabilityData === null);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 400 || e.status === 404)) {
          setNotFound(true);
        } else {
          setError(messageFromError(e, 'Não foi possível carregar os detalhes do evento.'));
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

  const selectedItems = useMemo<ReservationItem[]>(() => {
    if (!event) return [];
    return event.sectors.flatMap((sector) => {
      if (event.kind === 'seated') {
        return (selectedSeats[sector.id] ?? []).map((seatId) => ({
          sectorId: sector.id,
          seatId,
          quantity: 1,
        }));
      }
      const quantity = quantities[sector.id] ?? 0;
      return quantity > 0 ? [{ sectorId: sector.id, quantity }] : [];
    });
  }, [event, quantities, selectedSeats]);

  const totalCents = useMemo(() => {
    if (!event) return 0;
    return selectedItems.reduce((total, item) => {
      const sector = event.sectors.find((candidate) => candidate.id === item.sectorId);
      return total + (sector?.priceCents ?? 0) * item.quantity;
    }, 0);
  }, [event, selectedItems]);

  const isRunningLow = useMemo(() => {
    if (!availability || availability.sectors.length === 0) return false;
    const totals = availability.sectors.reduce(
      (acc, sector) => ({
        capacity: acc.capacity + sector.capacity,
        available: acc.available + sector.available,
      }),
      { capacity: 0, available: 0 },
    );
    return totals.capacity > 0 && totals.available > 0 && totals.available / totals.capacity <= 0.15;
  }, [availability]);

  function availableInSector(sectorId: string) {
    return availability?.sectors.find((sector) => sector.sectorId === sectorId)?.available ?? 0;
  }

  function toggleSeat(sectorId: string, seatCode: string) {
    setSelectedSeats((current) => {
      const existingInSector = current[sectorId] ?? [];
      if (existingInSector.includes(seatCode)) {
        return {
          ...current,
          [sectorId]: existingInSector.filter((code) => code !== seatCode),
        };
      }
      const totalSelected = Object.values(current).reduce((acc, list) => acc + list.length, 0);
      if (totalSelected >= MAX_SEATED_TICKETS) return current;
      return {
        ...current,
        [sectorId]: [...existingInSector, seatCode],
      };
    });
  }

  async function handleOpenSeatMap() {
    if (!event || !availability) return;
    setSeatMapOpen(true);
    try {
      const fresh = await getAvailability(event.id);
      setAvailability(fresh);
      const takenSet = new Set(
        (fresh.takenSeats ?? []).map((t) => `${t.sectorId}:${t.seatCode}`),
      );
      setSelectedSeats((current) => {
        const next: Record<string, string[]> = {};
        for (const [sectorId, codes] of Object.entries(current)) {
          next[sectorId] = codes.filter((code) => !takenSet.has(`${sectorId}:${code}`));
        }
        return next;
      });
    } catch {
      // mantém disponibilidade atual em caso de erro
    }
  }

  async function handleBuy() {
    if (!event || selectedItems.length === 0 || reserving) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setReserveError(null);
    setReserving(true);
    try {
      const reservation = await createReservation(event.id, selectedItems);
      router.push({ pathname: '/checkout', params: { reservationId: reservation.id } });
    } catch (e) {
      setReserveError(messageFromError(e, 'Não foi possível reservar os ingressos selecionados.'));
    } finally {
      setReserving(false);
    }
  }

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/eventos');
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (notFound || !event) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <View style={styles.errorState}>
          <Ionicons name="alert-circle-outline" size={44} color={colors.primary} />
          <Text style={styles.errorTitle}>
            {notFound ? 'Evento não encontrado ou indisponível' : 'Erro ao carregar evento'}
          </Text>
          {error ? <Alert variant="error">{error}</Alert> : null}
          <Text style={styles.errorBody}>
            Verifique se o evento ainda está publicado ou volte para a vitrine para escolher outra opção.
          </Text>
          {!notFound ? (
            <Button label="Tentar novamente" variant="outline" onPress={() => void load('initial')} />
          ) : null}
          <Button label="Voltar para eventos" onPress={() => router.replace('/eventos')} />
        </View>
      </SafeAreaView>
    );
  }

  const imageUri = resolveEventImageUrl(event.imageUrl);
  const showImage = Boolean(imageUri) && !imageFailed;
  const startingPrice = getStartingPriceCents(event);
  const modeLabel = getEventModeLabel(event).toUpperCase();
  const selectedSeatLabels = event.sectors.flatMap((sector) =>
    (selectedSeats[sector.id] ?? []).map((code) => ({
      key: `${sector.id}-${code}`,
      label: `${sector.name} · Assento ${code}`,
      priceCents: sector.priceCents,
    })),
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
        <View style={styles.hero}>
          {showImage ? (
            <Image
              source={{ uri: imageUri! }}
              style={styles.heroImage}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <Ionicons name="image-outline" size={56} color={colors.placeholder} />
          )}

          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={styles.badgesRow}>
            {isRunningLow ? (
              <View style={styles.urgencyBadge}>
                <Ionicons name="flame" size={12} color={colors.primaryText} />
                <Text style={styles.urgencyText}>Esgotando</Text>
              </View>
            ) : null}
            <View style={styles.modePill}>
              <Text style={styles.modeText}>{modeLabel}</Text>
            </View>
          </View>

          <Text style={styles.title}>{event.title}</Text>

          <View style={styles.infoCard}>
            <View style={styles.iconBox}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoTitle}>{formatShortDate(event.startsAt)}</Text>
              <Text style={styles.infoSubtitle}>
                Início às {formatTime(event.startsAt)}
                {event.endsAt ? ` · Término às ${formatTime(event.endsAt)}` : ''}
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.iconBox}>
              <Ionicons name="location-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoTitle}>{formatEventLocation(event.venue)}</Text>
              <Text style={styles.infoSubtitle}>{formatVenueFullAddress(event.venue)}</Text>
            </View>
          </View>

          {event.description ? (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionLabel}>Sobre o evento</Text>
              <Text style={styles.descriptionText}>{event.description}</Text>
            </View>
          ) : null}

          <View style={styles.ticketsCard}>
            <View style={styles.ticketsHeader}>
              <Text style={styles.startingCaption}>INGRESSOS A PARTIR DE</Text>
              <Text style={styles.startingPrice}>
                {startingPrice === 0
                  ? 'Gratuito'
                  : startingPrice !== null
                    ? formatCurrency(startingPrice)
                    : 'Consulte'}
              </Text>
            </View>

            <View style={styles.divider} />

            {availabilityUnavailable ? (
              <Alert variant="warning">
                Não foi possível consultar a disponibilidade em tempo real. Puxe para atualizar em instantes.
              </Alert>
            ) : null}

            {reserveError ? <Alert variant="error">{reserveError}</Alert> : null}

            {event.kind === 'seated' ? (
              <View style={styles.seatedWrap}>
                <Pressable
                  onPress={() => void handleOpenSeatMap()}
                  disabled={!availability}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.mapButton,
                    !availability && styles.disabledControl,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="map-outline" size={18} color={colors.primary} />
                  <Text style={styles.mapButtonText}>Escolher no Mapa</Text>
                </Pressable>

                <View style={styles.divider} />

                {selectedSeatLabels.length === 0 ? (
                  <Text style={styles.noSeatText}>Nenhum Assento Selecionado</Text>
                ) : (
                  <View style={styles.selectedSeatsList}>
                    {selectedSeatLabels.map((item) => (
                      <View key={item.key} style={styles.selectedSeatRow}>
                        <Text style={styles.selectedSeatName}>{item.label}</Text>
                        <Text style={styles.selectedSeatPrice}>{formatCurrency(item.priceCents)}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.divider} />

                <View style={styles.subtotalRow}>
                  <Text style={styles.subtotalLabel}>Total</Text>
                  <Text style={styles.subtotalValue}>{formatCurrency(totalCents)}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.sectorsList}>
                {event.sectors.map((sector) => {
                  const qty = quantities[sector.id] ?? 0;
                  const available = availableInSector(sector.id);
                  const canDecrease = qty > 0;
                  const canIncrease =
                    Boolean(availability) && available > qty && qty < MAX_TICKETS_PER_SECTOR;

                  return (
                    <View key={sector.id} style={styles.sectorRow}>
                      <View style={styles.sectorInfo}>
                        <Text style={styles.sectorName}>{sector.name}</Text>
                        <Text style={styles.sectorPrice}>
                          {sector.priceCents === 0 ? 'Gratuito' : formatCurrency(sector.priceCents)}
                        </Text>
                        {availability ? (
                          <Text style={styles.sectorAvailable}>
                            {available > 0 ? `${available} disponíveis` : 'Esgotado'}
                          </Text>
                        ) : null}
                      </View>

                      <View style={styles.stepperGroup}>
                        <Pressable
                          onPress={() =>
                            setQuantities((current) => ({
                              ...current,
                              [sector.id]: Math.max(0, (current[sector.id] ?? 0) - 1),
                            }))
                          }
                          disabled={!canDecrease}
                          accessibilityRole="button"
                          accessibilityLabel={`Diminuir quantidade de ${sector.name}`}
                          style={[styles.stepperButton, !canDecrease && styles.stepperDisabled]}
                        >
                          <Text style={styles.stepperText}>−</Text>
                        </Pressable>

                        <Text style={styles.stepperValue}>{qty}</Text>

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
                          disabled={!canIncrease}
                          accessibilityRole="button"
                          accessibilityLabel={`Aumentar quantidade de ${sector.name}`}
                          style={[styles.stepperButton, !canIncrease && styles.stepperDisabled]}
                        >
                          <Text style={styles.stepperText}>+</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Total</Text>
          <Text style={styles.bottomTotal}>{formatCurrency(totalCents)}</Text>
        </View>
        <View style={styles.buyButtonWrap}>
          <Button
            label="Comprar Ingressos"
            variant="accent"
            onPress={() => void handleBuy()}
            loading={reserving}
            disabled={selectedItems.length === 0 || !availability}
          />
        </View>
      </View>

      <SeatMapModal
        visible={seatMapOpen}
        event={event}
        availability={availability}
        selectedSeats={selectedSeats}
        onToggleSeat={toggleSeat}
        onClose={() => setSeatMapOpen(false)}
      />

      <Modal
        visible={authModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAuthModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setAuthModalOpen(false)}>
          <Pressable style={styles.authModal} onPress={() => {}}>
            <View style={styles.authIconCircle}>
              <Ionicons name="person-outline" size={24} color={colors.accentText} />
            </View>
            <Text style={styles.authTitle}>Entre para reservar seus ingressos</Text>
            <Text style={styles.authSubtitle}>
              Para garantir sua reserva e receber os ingressos na carteira digital, acesse sua conta PassFlow.
            </Text>
            <Button
              label="Entrar na minha conta"
              variant="accent"
              onPress={() => {
                setAuthModalOpen(false);
                router.push('/login');
              }}
            />
            <Button
              label="Criar conta"
              variant="outline"
              onPress={() => {
                setAuthModalOpen(false);
                router.push('/cadastro');
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  centerScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorState: {
    width: '100%',
    gap: 16,
    alignItems: 'center',
  },
  errorTitle: {
    color: '#002E62',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorBody: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 24,
  },
  hero: {
    height: 310,
    backgroundColor: '#F2F6FA',
    borderRadius: 5.2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 12,
    gap: 15,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  urgencyBadge: {
    height: 20,
    paddingHorizontal: 6,
    backgroundColor: '#FF5500',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  urgencyEmoji: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
  },
  urgencyText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
  },
  modePill: {
    height: 20,
    paddingHorizontal: 8,
    backgroundColor: '#F2F6FA',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: {
    color: 'rgba(0, 46, 98, 0.75)',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.11,
  },
  title: {
    color: '#002E62',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 24,
    letterSpacing: 0.11,
  },
  infoCard: {
    height: 65,
    paddingHorizontal: 10,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  iconBox: {
    width: 35,
    height: 35,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  infoTitle: {
    color: '#002E62',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  infoSubtitle: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 11,
    fontWeight: '400',
    lineHeight: 15,
  },
  ticketsCard: {
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    gap: 15,
  },
  ticketsHeader: {
    paddingHorizontal: 17,
    gap: 2,
  },
  startingCaption: {
    color: 'rgba(0, 46, 98, 0.60)',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    lineHeight: 13,
  },
  startingPrice: {
    color: '#002E62',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  divider: {
    height: 1,
    marginHorizontal: 17,
    backgroundColor: '#E2E8F0',
  },
  sectorsList: {
    gap: 12,
  },
  sectorRow: {
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectorInfo: {
    flex: 1,
    gap: 4,
  },
  sectorName: {
    color: '#002E62',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 17,
  },
  sectorType: {
    color: '#002E62',
    fontSize: 12,
    fontWeight: '500',
  },
  sectorPrice: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 15.6,
  },
  sectorAvailable: {
    color: 'rgba(0, 46, 98, 0.60)',
    fontSize: 11,
    fontWeight: '500',
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 31.2,
  },
  stepperButton: {
    width: 31.2,
    height: 31.2,
    borderRadius: 10,
    backgroundColor: '#A5C63A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: {
    color: '#002E62',
    fontSize: 18,
    fontWeight: '700',
  },
  stepperDisabled: {
    opacity: 0.4,
  },
  stepperValue: {
    width: 31.2,
    textAlign: 'center',
    color: '#002E62',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 16.9,
  },
  seatedWrap: {
    paddingHorizontal: 15,
    gap: 12,
  },
  mapButton: {
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#002E62',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  mapButtonText: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledControl: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  noSeatText: {
    textAlign: 'center',
    color: 'rgba(0, 46, 98, 0.60)',
    fontSize: 13,
    paddingVertical: 4,
  },
  selectedSeatsList: {
    gap: 6,
  },
  selectedSeatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtotalLabel: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '700',
  },
  subtotalValue: {
    color: '#002E62',
    fontSize: 16,
    fontWeight: '700',
  },
  selectedSeatName: {
    color: '#002E62',
    fontSize: 13,
    fontWeight: '600',
  },
  selectedSeatPrice: {
    color: '#002E62',
    fontSize: 13,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9F0',
    borderRadius: 14,
    padding: 15,
    gap: 8,
  },
  sectionLabel: {
    color: '#002E62',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19.5,
  },
  descriptionText: {
    color: 'rgba(0, 46, 98, 0.75)',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E3E9F0',
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 12,
  },
  bottomTotalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  bottomLabel: {
    color: 'rgba(0, 46, 98, 0.75)',
    fontSize: 13,
    fontWeight: '400',
  },
  bottomTotal: {
    color: '#002E62',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 23.4,
  },
  buyButtonWrap: {
    minWidth: 170,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 20, 45, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  authModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    gap: 16,
  },
  authIconCircle: {
    alignSelf: 'center',
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#A5C63A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authTitle: {
    color: '#002E62',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  authSubtitle: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});