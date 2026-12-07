import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { getUserInitial } from '@/features/catalog/catalog.helpers';
import { formatCurrency } from '@/features/commerce/format';
import { getEventDashboard, type EventDashboardData } from '@/services/dashboard';
import { listMyEvents, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import {
  computeDashboardMetrics,
  formatCount,
  formatEventScheduleMeta,
  formatRelativeActivityTime,
  getActiveEvents,
  getDashboardErrorMessage,
  getEventStatusBadge,
  selectDefaultActiveEvent,
} from './dashboard.helpers';
import { EventSelectorSheet } from './EventSelectorSheet';

const MAX_ACTIVITY_ITEMS = 5;

type DashboardNotification = {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  actionLabel?: string;
  actionRoute?: string;
};

interface OrganizerDashboardScreenProps {
  initialEventId?: string;
}

/**
 * Dashboard mobile do organizador (RF-119): exibe o evento ativo do dia ou o
 * próximo evento mais próximo, com seleção via bottom sheet e acesso direto à portaria.
 */
export default function OrganizerDashboardScreen({
  initialEventId,
}: OrganizerDashboardScreenProps) {
  const { user } = useAuth();

  const [activeEvents, setActiveEvents] = useState<EventSummary[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<EventDashboardData | null>(null);

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<Record<string, boolean>>({});

  const dashboardRequestIdRef = useRef(0);

  const selectedEvent = useMemo(
    () => activeEvents.find((event) => event.id === selectedEventId) ?? activeEvents[0] ?? null,
    [activeEvents, selectedEventId],
  );

  const loadDashboardForEvent = useCallback(
    async (eventId: string, mode: 'initial' | 'refresh' = 'initial') => {
      const requestId = ++dashboardRequestIdRef.current;
      if (mode === 'initial') setLoadingDashboard(true);
      setError(null);

      try {
        const data = await getEventDashboard(eventId);
        if (requestId !== dashboardRequestIdRef.current) return;
        setDashboard(data);
      } catch (err) {
        if (requestId !== dashboardRequestIdRef.current) return;
        setDashboard(null);
        setError(getDashboardErrorMessage(err));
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
      if (mode === 'initial') setLoadingEvents(true);
      else setRefreshing(true);
      setError(null);

      try {
        const allEvents = await listMyEvents();
        const active = getActiveEvents(allEvents);
        setActiveEvents(active);

        const target = selectDefaultActiveEvent(active, preferredId);
        if (!target) {
          setSelectedEventId(null);
          setDashboard(null);
          return;
        }

        setSelectedEventId(target.id);
        await loadDashboardForEvent(target.id, mode);
      } catch (err) {
        setError(getDashboardErrorMessage(err));
      } finally {
        if (mode === 'initial') setLoadingEvents(false);
        else setRefreshing(false);
      }
    },
    [loadDashboardForEvent],
  );

  useEffect(() => {
    void loadAll('initial', initialEventId);
  }, [initialEventId, loadAll]);

  function handleSelectEvent(event: EventSummary) {
    if (event.id === selectedEvent?.id) return;
    setSelectedEventId(event.id);
    setDashboard(null);
    void loadDashboardForEvent(event.id, 'initial');
  }

  function openGate() {
    if (!selectedEvent) return;
    router.push({
      pathname: '/portaria/scanner',
      params: { eventId: selectedEvent.id, title: selectedEvent.title },
    });
  }

  const metrics = useMemo(() => {
    if (!selectedEvent || !dashboard) return null;
    return computeDashboardMetrics(selectedEvent, dashboard);
  }, [dashboard, selectedEvent]);

  const sectorNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const sector of selectedEvent?.sectors ?? []) {
      map.set(sector.id, sector.name);
    }
    return map;
  }, [selectedEvent]);

  const recentActivity = useMemo(
    () => (dashboard?.recentActivity ?? []).slice(0, MAX_ACTIVITY_ITEMS),
    [dashboard],
  );

  // Notificações derivadas exclusivamente dos dados reais de listMyEvents e getEventDashboard
  const notifications = useMemo<DashboardNotification[]>(() => {
    const items: DashboardNotification[] = [];

    if (selectedEvent && metrics) {
      for (const sector of metrics.sectors) {
        if (sector.percent >= 80) {
          const id = `sector-${selectedEvent.id}-${sector.id}`;
          items.push({
            id,
            title: `${sector.name} atingiu ${sector.percent}% de lotação`,
            description: `${formatCount(sector.present)} de ${formatCount(sector.sold)} participantes já realizaram check-in em ${selectedEvent.title}.`,
            time: 'Agora',
            read: Boolean(readNotificationIds[id]),
          });
        }
      }

      if (metrics.totalCapacity > 0 && metrics.totalSold >= metrics.totalCapacity) {
        const id = `soldout-${selectedEvent.id}`;
        items.push({
          id,
          title: `Ingressos esgotados em ${selectedEvent.title}`,
          description: `Todos os ${formatCount(metrics.totalCapacity)} ingressos disponíveis foram vendidos.`,
          time: 'Hoje',
          read: Boolean(readNotificationIds[id]),
        });
      }
    }

    for (const activity of recentActivity.slice(0, 2)) {
      const id = `activity-${activity.id}`;
      const sectorLabel = sectorNameMap.get(activity.sectorId) ?? 'Setor';
      items.push({
        id,
        title: `Check-in liberado: ${activity.attendeeName}`,
        description: activity.operatorName
          ? `${sectorLabel} — validado por ${activity.operatorName}.`
          : `${sectorLabel} — entrada confirmada na portaria.`,
        time: formatRelativeActivityTime(activity.usedAt),
        read: Boolean(readNotificationIds[id]),
        actionLabel: 'Abrir portaria',
        actionRoute: '/portaria',
      });
    }

    return items;
  }, [metrics, readNotificationIds, recentActivity, sectorNameMap, selectedEvent]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  function handleMarkAllAsRead() {
    const updated: Record<string, boolean> = { ...readNotificationIds };
    for (const item of notifications) {
      updated[item.id] = true;
    }
    setReadNotificationIds(updated);
  }

  function handleNotificationPress(item: DashboardNotification) {
    setReadNotificationIds((prev) => ({ ...prev, [item.id]: true }));
    if (item.actionRoute) {
      setNotificationsOpen(false);
      router.push(item.actionRoute as any);
    }
  }

  const scheduleMeta = selectedEvent ? formatEventScheduleMeta(selectedEvent) : '';
  const statusBadge = selectedEvent ? getEventStatusBadge(selectedEvent) : '';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadAll('refresh', selectedEvent?.id)}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.topBar}>
          <Logo size="small" />

          <View style={styles.topActions}>
            <Pressable
              onPress={() => setNotificationsOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Notificações"
              style={styles.iconPillButton}
            >
              <Ionicons name="notifications-outline" size={18} color={colors.primary} />
              {unreadCount > 0 ? <View style={styles.notificationDot} /> : null}
            </Pressable>

            <Pressable
              onPress={() => router.push('/minha-conta')}
              accessibilityRole="button"
              accessibilityLabel={user ? `Perfil de ${user.name}` : 'Meu Perfil'}
              style={styles.profilePill}
            >
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{getUserInitial(user?.name)}</Text>
              </View>
              <Text style={styles.profileName} numberOfLines={1}>
                {(user?.name ?? 'Organizador').trim().split(' ')[0]}
              </Text>
            </Pressable>
          </View>
        </View>

        {loadingEvents ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : activeEvents.length === 0 && error ? (
          <View style={styles.stateBox}>
            <Alert variant="error">{error}</Alert>
            <Button
              label="Tentar novamente"
              variant="outline"
              onPress={() => void loadAll('initial', initialEventId)}
            />
          </View>
        ) : !selectedEvent ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-clear-outline" size={38} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Nenhum evento ativo no momento</Text>
            <Text style={styles.emptySubtitle}>
              Eventos que já passaram não aparecem no dashboard. Assim que você publicar um próximo
              evento, os indicadores aparecerão aqui.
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
              accessibilityLabel={`Selecionar evento ativo: ${selectedEvent.title}`}
            >
              <Ionicons name="calendar-outline" size={16} color={colors.primary} />
              <Text style={styles.eventSelectorText} numberOfLines={1}>
                {selectedEvent.title}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} />
            </Pressable>

            {error ? (
              <View style={styles.stateBox}>
                <Alert variant="error">{error}</Alert>
                <Button
                  label="Tentar novamente"
                  variant="outline"
                  onPress={() => void loadDashboardForEvent(selectedEvent.id, 'initial')}
                />
              </View>
            ) : loadingDashboard || !metrics ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : (
              <>
                <View style={styles.heroCard}>
                  <View style={styles.heroMetaRow}>
                    <Text style={styles.heroMetaText} numberOfLines={1}>
                      {scheduleMeta}
                    </Text>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusBadgeText}>{statusBadge}</Text>
                    </View>
                  </View>

                  <View style={styles.attendanceBlock}>
                    <Text style={styles.attendanceLabel}>Público no Local (Check-ins)</Text>
                    <View style={styles.attendanceValueRow}>
                      <Text style={styles.attendanceBigValue}>
                        {`${formatCount(metrics.checkedIn)} / ${formatCount(metrics.issued)}`}
                      </Text>
                      <Text style={styles.attendancePercent}>
                        {`${metrics.occupancyPercent}% presentes`}
                      </Text>
                    </View>
                    <View style={styles.heroProgressTrack}>
                      <View
                        style={[
                          styles.heroProgressFill,
                          { width: `${metrics.occupancyPercent}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.subCardsRow}>
                    <View style={styles.subCard}>
                      <Text style={styles.subCardLabel}>INGRESSOS VENDIDOS</Text>
                      <Text style={styles.subCardValue} numberOfLines={1} adjustsFontSizeToFit>
                        {metrics.totalCapacity > 0
                          ? `${formatCount(metrics.totalSold)} / ${formatCount(metrics.totalCapacity)}`
                          : formatCount(metrics.totalSold)}
                      </Text>
                      <Text style={styles.subCardSubText}>{metrics.remainingLabel}</Text>
                    </View>

                    <View style={styles.subCard}>
                      <Text style={styles.subCardLabel}>RECEITA LÍQUIDA</Text>
                      <Text style={styles.subCardValue} numberOfLines={1} adjustsFontSizeToFit>
                        {formatCurrency(metrics.netRevenueCents)}
                      </Text>
                      <Text style={styles.subCardSubText}>{metrics.salesStatusLabel}</Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={openGate}
                    style={({ pressed }) => [styles.gateButton, pressed && styles.pressed]}
                    accessibilityRole="button"
                  >
                    <Text style={styles.gateButtonText}>Acessar Portaria</Text>
                  </Pressable>
                </View>

                <View style={styles.whiteCard}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>Lotação por Setor</Text>
                    <Text style={styles.cardHeaderMeta}>Presentes / Vendidos</Text>
                  </View>

                  {metrics.sectors.length === 0 ? (
                    <Text style={styles.mutedText}>
                      Nenhum setor configurado para este evento.
                    </Text>
                  ) : (
                    <View style={styles.sectorList}>
                      {metrics.sectors.map((sector, index) => (
                        <View key={sector.id} style={styles.sectorRow}>
                          <View style={styles.sectorTextRow}>
                            <Text style={styles.sectorName} numberOfLines={1}>
                              {sector.name}
                            </Text>
                            <Text style={styles.sectorCount}>
                              {`${formatCount(sector.present)}/${formatCount(sector.sold)} (${sector.percent}%)`}
                            </Text>
                          </View>
                          <View style={styles.sectorBarTrack}>
                            <View
                              style={[
                                styles.sectorBarFill,
                                {
                                  width: `${sector.percent}%`,
                                  backgroundColor:
                                    index % 2 === 0 ? colors.primary : colors.accent,
                                },
                              ]}
                            />
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                <View style={styles.whiteCard}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>Atividade na Portaria</Text>
                    <Pressable onPress={openGate} accessibilityRole="button" hitSlop={8}>
                      <Text style={styles.cardHeaderLink}>Ver portaria</Text>
                    </Pressable>
                  </View>

                  {recentActivity.length === 0 ? (
                    <Text style={styles.mutedText}>
                      Nenhuma entrada registrada na portaria ainda.
                    </Text>
                  ) : (
                    <View>
                      {recentActivity.map((item, index) => {
                        const sectorLabel =
                          sectorNameMap.get(item.sectorId) ?? `Setor (${item.sectorId})`;
                        return (
                          <View
                            key={item.id}
                            style={[
                              styles.activityRow,
                              index > 0 && styles.activityRowDivider,
                            ]}
                          >
                            <View style={styles.activityLeft}>
                              <Text style={styles.activityName} numberOfLines={1}>
                                {item.attendeeName}
                              </Text>
                              <Text style={styles.activityDetail} numberOfLines={1}>
                                {item.operatorName ? (
                                  <>
                                    {`${sectorLabel} - Liberado por `}
                                    <Text style={styles.activityOperator}>{item.operatorName}</Text>
                                  </>
                                ) : (
                                  `${sectorLabel} - Entrada liberada`
                                )}
                              </Text>
                            </View>

                            <View style={styles.activityRight}>
                              <View style={styles.allowedStatusRow}>
                                <View style={styles.allowedDot} />
                                <Text style={styles.allowedLabel}>Liberado</Text>
                              </View>
                              <Text style={styles.activityTime}>
                                {formatRelativeActivityTime(item.usedAt)}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>

      <EventSelectorSheet
        visible={selectorOpen}
        events={activeEvents}
        selectedEventId={selectedEvent?.id ?? null}
        onSelect={handleSelectEvent}
        onClose={() => setSelectorOpen(false)}
      />

      {/* Bottom Sheet de Notificações */}
      <Modal
        visible={notificationsOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setNotificationsOpen(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setNotificationsOpen(false)}
        >
          <Pressable style={styles.sheetContainer} onPress={() => {}}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Notificações</Text>
              {unreadCount > 0 ? (
                <Pressable onPress={handleMarkAllAsRead} hitSlop={8}>
                  <Text style={styles.markAllReadLink}>Marcar todas como lidas</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.notificationsCard}>
              {notifications.length === 0 ? (
                <View style={styles.emptyNotificationsBox}>
                  <Text style={styles.mutedText}>Nenhuma notificação no momento.</Text>
                </View>
              ) : (
                notifications.map((item, index) => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleNotificationPress(item)}
                    style={[
                      styles.notificationRow,
                      index > 0 && styles.notificationRowDivider,
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        item.read ? styles.statusDotRead : styles.statusDotUnread,
                      ]}
                    />

                    <View style={styles.notificationBody}>
                      <View style={styles.notificationTopRow}>
                        <Text style={styles.notificationTitle}>{item.title}</Text>
                        <Text style={styles.notificationTime}>{item.time}</Text>
                      </View>

                      <Text style={styles.notificationDescription}>{item.description}</Text>

                      {item.actionLabel ? (
                        <View style={styles.notificationActionRow}>
                          <Text style={styles.notificationActionText}>{item.actionLabel}</Text>
                          <Ionicons name="arrow-forward" size={14} color={colors.primary} />
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flexShrink: 1,
  },
  iconPillButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: 5,
    paddingLeft: 6,
    paddingRight: spacing.md,
    maxWidth: 138,
    flexShrink: 1,
    minWidth: 0,
  },
  avatarCircle: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  profileName: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
    minWidth: 0,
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
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroMetaText: {
    color: colors.darkText,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  statusBadge: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  statusBadgeText: {
    color: colors.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  attendanceBlock: {
    gap: 6,
  },
  attendanceLabel: {
    color: 'rgba(248, 250, 252, 0.75)',
    fontSize: 13,
    fontWeight: '500',
  },
  attendanceValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  attendanceBigValue: {
    color: colors.primaryText,
    fontSize: 28,
    fontWeight: '800',
  },
  attendancePercent: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  heroProgressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    overflow: 'hidden',
    marginTop: 2,
  },
  heroProgressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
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
    fontSize: 16,
    fontWeight: '800',
  },
  subCardSubText: {
    color: colors.accentSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  gateButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  gateButtonText: {
    color: colors.accentText,
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.88,
  },
  whiteCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  cardHeaderMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  cardHeaderLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  sectorList: {
    gap: 14,
  },
  sectorRow: {
    gap: 6,
  },
  sectorTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectorName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  sectorCount: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
  },
  sectorBarTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  sectorBarFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: 10,
  },
  activityRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  activityLeft: {
    flex: 1,
    gap: 2,
  },
  activityName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  activityDetail: {
    fontSize: 12,
    color: colors.textMuted,
  },
  activityOperator: {
    fontWeight: '700',
    color: colors.primary,
  },
  activityRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  allowedStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  allowedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  allowedLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.success,
  },
  activityTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  mutedText: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
  },
  centerBox: {
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBox: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xs,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 20, 45, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#002E62',
  },
  markAllReadLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#002E62',
    textDecorationLine: 'underline',
  },
  notificationsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    overflow: 'hidden',
  },
  emptyNotificationsBox: {
    padding: 20,
    alignItems: 'center',
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    gap: 12,
  },
  notificationRowDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E3E9F0',
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    marginTop: 5,
  },
  statusDotUnread: {
    backgroundColor: '#A5C63A',
  },
  statusDotRead: {
    backgroundColor: '#CBD5E1',
  },
  notificationBody: {
    flex: 1,
    gap: 4,
  },
  notificationTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#002E62',
    lineHeight: 20,
  },
  notificationTime: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  notificationDescription: {
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 19,
  },
  notificationActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  notificationActionText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#002E62',
  },
});