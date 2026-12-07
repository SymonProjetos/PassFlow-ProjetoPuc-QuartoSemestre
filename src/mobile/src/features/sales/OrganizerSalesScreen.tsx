import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/features/commerce/format';
import { formatCount } from '@/features/dashboard/dashboard.helpers';
import { EventSelectorSheet } from '@/features/dashboard/EventSelectorSheet';
import {
  getEventDashboard,
  listOrganizerSales,
  type EventDashboardData,
  type OrganizerSalesResponse,
  type SaleOrderRecord,
} from '@/services/dashboard';
import { listMyEvents, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { OrderDetailsSheet } from './OrderDetailsSheet';
import {
  computeEventSalesMetrics,
  filterSalesOrders,
  formatOrderSubtitle,
  getMobileOrderStatusMeta,
  getSalesErrorMessage,
  groupOrdersByDay,
  selectSalesEvents,
  type SalesStatusFilter,
} from './sales.helpers';
import { SalesFiltersModal } from './SalesFiltersModal';

interface OrganizerSalesScreenProps {
  initialEventId?: string;
}

/**
 * Tela mobile de Gestão de Vendas do organizador:
 * resume os indicadores do evento selecionado e lista os pedidos agrupados por dia.
 */
export default function OrganizerSalesScreen({
  initialEventId,
}: OrganizerSalesScreenProps) {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [salesData, setSalesData] = useState<OrganizerSalesResponse | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<EventDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectorOpen, setSelectorOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<SaleOrderRecord | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SalesStatusFilter>('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const loadRequestIdRef = useRef(0);
  const dashboardRequestIdRef = useRef(0);

  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId) ?? events[0] ?? null,
    [events, selectedEventId],
  );

  const loadDashboardForEvent = useCallback(
    async (eventId: string, mode: 'initial' | 'refresh' = 'initial') => {
      const requestId = ++dashboardRequestIdRef.current;
      if (mode === 'initial') setLoadingDashboard(true);

      try {
        const data = await getEventDashboard(eventId);
        if (requestId !== dashboardRequestIdRef.current) return;
        setDashboard(data);
      } catch {
        if (requestId !== dashboardRequestIdRef.current) return;
        // Mantém fallback com os pedidos de GET /dashboard/sales sem bloquear a tela.
        setDashboard(null);
      } finally {
        if (requestId === dashboardRequestIdRef.current && mode === 'initial') {
          setLoadingDashboard(false);
        }
      }
    },
    [],
  );

  const loadAll = useCallback(
    async (mode: 'initial' | 'refresh', preferredId?: string) => {
      const loadId = ++loadRequestIdRef.current;
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const [myEvents, organizerSales] = await Promise.all([
          listMyEvents(),
          listOrganizerSales(),
        ]);
        if (loadId !== loadRequestIdRef.current) return;

        const orderedEvents = selectSalesEvents(myEvents);
        setEvents(orderedEvents);
        setSalesData(organizerSales);

        const target =
          (preferredId && orderedEvents.find((event) => event.id === preferredId)) ||
          orderedEvents[0] ||
          null;

        if (!target) {
          setSelectedEventId(null);
          setDashboard(null);
          return;
        }

        setSelectedEventId(target.id);
        await loadDashboardForEvent(target.id, mode);
      } catch (err) {
        if (loadId !== loadRequestIdRef.current) return;
        setError(getSalesErrorMessage(err));
      } finally {
        if (loadId === loadRequestIdRef.current) {
          if (mode === 'initial') setLoading(false);
          else setRefreshing(false);
        }
      }
    },
    [loadDashboardForEvent],
  );

  useEffect(() => {
    void loadAll('initial', initialEventId);
  }, [initialEventId, loadAll]);

  const eventOrders = useMemo(() => {
    if (!selectedEvent || !salesData) return [];
    return salesData.items.filter((order) => order.event.id === selectedEvent.id);
  }, [salesData, selectedEvent]);

  const paymentMethods = useMemo(() => {
    const methods = new Set(eventOrders.map((order) => order.paymentMethod || 'unknown'));
    return [...methods];
  }, [eventOrders]);

  function handleSelectEvent(event: EventSummary) {
    if (event.id === selectedEvent?.id) return;
    setSelectedEventId(event.id);
    setDashboard(null);

    const nextOrders = (salesData?.items ?? []).filter((order) => order.event.id === event.id);
    const nextMethods = new Set(nextOrders.map((order) => order.paymentMethod || 'unknown'));
    if (paymentFilter !== 'all' && !nextMethods.has(paymentFilter)) {
      setPaymentFilter('all');
    }

    void loadDashboardForEvent(event.id, 'initial');
  }

  const metrics = useMemo(() => {
    if (!selectedEvent) return null;
    return computeEventSalesMetrics(selectedEvent, eventOrders, dashboard);
  }, [dashboard, eventOrders, selectedEvent]);

  const filteredOrders = useMemo(
    () =>
      filterSalesOrders(eventOrders, {
        query: searchQuery,
        status: statusFilter,
        paymentMethod: paymentFilter,
      }),
    [eventOrders, paymentFilter, searchQuery, statusFilter],
  );

  const groupedOrders = useMemo(
    () => groupOrdersByDay(filteredOrders),
    [filteredOrders],
  );

  const activeFiltersCount =
    (statusFilter !== 'all' ? 1 : 0) + (paymentFilter !== 'all' ? 1 : 0);
  const hasSearchOrFilters = searchQuery.trim().length > 0 || activeFiltersCount > 0;

  function handleClearFilters() {
    setStatusFilter('all');
    setPaymentFilter('all');
  }

  function handleResetAllFilters() {
    setSearchQuery('');
    handleClearFilters();
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadAll('refresh', selectedEvent?.id)}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Vendas</Text>
        </View>

        {salesData && salesData.unavailableEventsCount > 0 ? (
          <Alert variant="error">
            {`Não foi possível carregar os pedidos de ${salesData.unavailableEventsCount} evento(s). Os dados exibidos podem estar parciais.`}
          </Alert>
        ) : null}

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.stateBox}>
            <Alert variant="error">{error}</Alert>
            <Button
              label="Tentar novamente"
              variant="outline"
              onPress={() => void loadAll('initial', selectedEvent?.id ?? initialEventId)}
            />
          </View>
        ) : !selectedEvent || !metrics ? (
          <View style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={38} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Nenhum evento ativo no momento</Text>
            <Text style={styles.emptySubtitle}>
              Eventos que já passaram não aparecem na tela de vendas. Assim que você publicar um
              próximo evento, os pedidos e indicadores aparecerão aqui.
            </Text>
            <Button
              label="Atualizar"
              variant="outline"
              onPress={() => void loadAll('initial', initialEventId)}
            />
          </View>
        ) : (
          <>
            <Pressable
              onPress={() => setSelectorOpen(true)}
              style={styles.eventSelectorPill}
              accessibilityRole="button"
              accessibilityLabel={`Selecionar evento: ${selectedEvent.title}`}
            >
              <Ionicons name="calendar-outline" size={16} color={colors.primary} />
              <Text style={styles.eventSelectorText} numberOfLines={1}>
                {selectedEvent.title}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} />
            </Pressable>

            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <Text style={styles.heroLabel}>Ingressos Vendidos</Text>
                <View
                  style={[
                    styles.statusBadge,
                    !metrics.salesActive && styles.statusBadgeClosed,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      !metrics.salesActive && styles.statusBadgeTextClosed,
                    ]}
                  >
                    {metrics.salesStatusLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.heroMetricsRow}>
                <View style={styles.soldBlock}>
                  <Text style={styles.soldBigValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatCount(metrics.soldTickets)}
                    {metrics.totalCapacity > 0 ? (
                      <Text style={styles.soldCapacityText}>
                        {` / ${formatCount(metrics.totalCapacity)}`}
                      </Text>
                    ) : null}
                  </Text>
                </View>

                <View style={styles.revenueBlock}>
                  <Text style={styles.revenueLabel}>RECEITA LÍQUIDA</Text>
                  <View style={styles.revenueValueRow}>
                    {loadingDashboard ? (
                      <ActivityIndicator size="small" color={colors.accentSoft} />
                    ) : null}
                    <Text style={styles.revenueValue} numberOfLines={1} adjustsFontSizeToFit>
                      {formatCurrency(metrics.netRevenueCents)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.subCardsRow}>
                <View style={styles.subCard}>
                  <Text style={styles.subCardLabel}>APROVADOS</Text>
                  <Text style={styles.subCardValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatCount(metrics.approvedOrders)}
                  </Text>
                  <Text style={styles.subCardSubText}>Pedidos</Text>
                </View>

                <View style={styles.subCard}>
                  <Text style={styles.subCardLabel}>DISPONÍVEIS</Text>
                  <Text style={styles.subCardValue} numberOfLines={1} adjustsFontSizeToFit>
                    {metrics.availableTickets === null
                      ? '—'
                      : formatCount(metrics.availableTickets)}
                  </Text>
                  <Text style={styles.subCardSubText}>Ingressos</Text>
                </View>

                <View style={styles.subCard}>
                  <Text style={styles.subCardLabel}>PENDENTES</Text>
                  <Text style={styles.subCardValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatCount(metrics.pendingReservations)}
                  </Text>
                  <Text style={styles.subCardSubText}>Reservas</Text>
                </View>
              </View>
            </View>

            <View style={styles.toolbarRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={colors.primary} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Buscar por pedido, cliente ou ingresso"
                  placeholderTextColor={colors.placeholder}
                  style={styles.searchInput}
                  autoCorrect={false}
                  returnKeyType="search"
                  accessibilityLabel="Buscar por pedido, cliente ou ingresso"
                />
                {searchQuery.length > 0 ? (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Limpar busca"
                  >
                    <Ionicons name="close-circle" size={18} color={colors.placeholder} />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                onPress={() => setFiltersOpen(true)}
                style={[
                  styles.filterButton,
                  activeFiltersCount > 0 && styles.filterButtonActive,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Filtros"
              >
                <Ionicons name="options-outline" size={17} color={colors.primary} />
                <Text style={styles.filterButtonText}>Filtros</Text>
                {activeFiltersCount > 0 ? (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Pedidos do Evento</Text>
              <Text style={styles.sectionCount}>
                {`${filteredOrders.length} ${filteredOrders.length === 1 ? 'registro' : 'registros'}`}
              </Text>
            </View>

            {eventOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="cart-outline" size={32} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>Nenhuma venda registrada</Text>
                <Text style={styles.emptySubtitle}>
                  Quando seus clientes comprarem ingressos deste evento, os pedidos aparecerão aqui.
                </Text>
              </View>
            ) : filteredOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="search-outline" size={32} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>Nenhum pedido encontrado</Text>
                <Text style={styles.emptySubtitle}>
                  Nenhum pedido corresponde aos termos de busca ou filtros aplicados.
                </Text>
                {hasSearchOrFilters ? (
                  <Button
                    label="Limpar filtros"
                    variant="outline"
                    onPress={handleResetAllFilters}
                  />
                ) : null}
              </View>
            ) : (
              <View style={styles.groupsWrap}>
                {groupedOrders.map((group) => (
                  <View key={group.dateKey} style={styles.dayGroup}>
                    <Text style={styles.dayLabel}>{group.label}</Text>
                    <View style={styles.ordersCard}>
                      {group.orders.map((order, index) => {
                        const statusMeta = getMobileOrderStatusMeta(order.status);
                        return (
                          <Pressable
                            key={order.id}
                            onPress={() => setSelectedOrder(order)}
                            style={({ pressed }) => [
                              styles.orderRow,
                              index > 0 && styles.orderRowDivider,
                              pressed && styles.orderRowPressed,
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel={`Pedido de ${order.customer.name}, ${formatCurrency(order.totalCents)}, ${statusMeta.label}`}
                          >
                            <View style={styles.orderLeft}>
                              <Text style={styles.customerName} numberOfLines={1}>
                                {order.customer.name}
                              </Text>
                              <Text style={styles.orderSubtitle} numberOfLines={1}>
                                {formatOrderSubtitle(order)}
                              </Text>
                            </View>

                            <View style={styles.orderRight}>
                              <Text style={styles.orderAmount}>
                                {formatCurrency(order.totalCents)}
                              </Text>
                              <View style={styles.orderStatusRow}>
                                <View
                                  style={[
                                    styles.orderStatusDot,
                                    { backgroundColor: statusMeta.dotColor },
                                  ]}
                                />
                                <Text style={styles.orderStatusText}>{statusMeta.label}</Text>
                              </View>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <EventSelectorSheet
        visible={selectorOpen}
        events={events}
        selectedEventId={selectedEvent?.id ?? null}
        onSelect={handleSelectEvent}
        onClose={() => setSelectorOpen(false)}
        searchPlaceholder="Buscar por evento ativo"
      />

      <SalesFiltersModal
        visible={filtersOpen}
        value={{ status: statusFilter, paymentMethod: paymentFilter }}
        paymentMethods={paymentMethods}
        onClose={() => setFiltersOpen(false)}
        onApply={(next) => {
          setStatusFilter(next.status);
          setPaymentFilter(next.paymentMethod);
          setFiltersOpen(false);
        }}
        onClear={() => {
          handleClearFilters();
          setFiltersOpen(false);
        }}
      />

      <OrderDetailsSheet
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  header: {
    paddingTop: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primary,
  },
  centerBox: {
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBox: {
    gap: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  eventSelectorPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxWidth: '100%',
  },
  eventSelectorText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  heroCard: {
    backgroundColor: colors.dark,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroLabel: {
    color: 'rgba(248, 250, 252, 0.78)',
    fontSize: 13,
    fontWeight: '500',
  },
  statusBadge: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  statusBadgeClosed: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  statusBadgeText: {
    color: colors.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  statusBadgeTextClosed: {
    color: colors.darkText,
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  soldBlock: {
    flex: 1,
    minWidth: 0,
  },
  soldBigValue: {
    color: colors.primaryText,
    fontSize: 30,
    fontWeight: '800',
  },
  soldCapacityText: {
    color: 'rgba(248, 250, 252, 0.72)',
    fontSize: 14,
    fontWeight: '600',
  },
  revenueBlock: {
    alignItems: 'flex-end',
    flexShrink: 1,
    gap: 2,
  },
  revenueLabel: {
    color: 'rgba(248, 250, 252, 0.72)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  revenueValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  revenueValue: {
    color: colors.primaryText,
    fontSize: 18,
    fontWeight: '800',
  },
  subCardsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  subCard: {
    flex: 1,
    backgroundColor: colors.darkSurface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 12,
    gap: 4,
  },
  subCardLabel: {
    color: 'rgba(248, 250, 252, 0.72)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  subCardValue: {
    color: colors.primaryText,
    fontSize: 18,
    fontWeight: '800',
  },
  subCardSubText: {
    color: colors.accentSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: colors.text,
    paddingVertical: 10,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  filterButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTint,
  },
  filterButtonText: {
    color: colors.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    color: colors.primaryText,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionCount: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  groupsWrap: {
    gap: spacing.md,
  },
  dayGroup: {
    gap: spacing.sm,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.accentStrong,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  ordersCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  orderRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  orderRowPressed: {
    backgroundColor: colors.surfaceTint,
  },
  orderLeft: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  orderSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
  },
  orderRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  orderAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  orderStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  orderStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  orderStatusText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.primary,
  },
});
