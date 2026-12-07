import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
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
import { useAuth } from '@/contexts/AuthContext';
import { FeedbackOverlay } from '@/features/checkin/FeedbackOverlay';
import { feedbackFromError, feedbackFromResult, type Feedback } from '@/features/checkin/feedback';
import { validateTicket } from '@/services/checkin';
import { getEventDashboard, type EventDashboardData } from '@/services/dashboard';
import { listMyEvents, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';

type PortariaTab = 'scanner' | 'participantes';

export default function PortariaScreen() {
  const { user } = useAuth();
  const canSeeTeamReport = user?.role === 'organizer' || user?.role === 'org_admin';
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [validating, setValidating] = useState(false);
  const validationInFlight = useRef(false);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<EventDashboardData | null>(null);

  const [activeTab, setActiveTab] = useState<PortariaTab>('scanner');
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [eventSearch, setEventSearch] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [selectedOperator, setSelectedOperator] = useState<string>('Todos');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? events[0] ?? null,
    [events, selectedEventId],
  );

  const filteredEvents = useMemo(() => {
    const query = eventSearch.trim().toLowerCase();
    if (!query) return events;
    return events.filter((ev) => ev.title.toLowerCase().includes(query));
  }, [events, eventSearch]);

  const loadDashboard = useCallback(async (eventId: string) => {
    const reqId = ++requestIdRef.current;
    if (!canSeeTeamReport) return;
    try {
      const data = await getEventDashboard(eventId);
      if (reqId !== requestIdRef.current) return;
      setDashboard(data);
    } catch {
      if (reqId !== requestIdRef.current) return;
      setDashboard(null);
    }
  }, [canSeeTeamReport]);

  const loadEvents = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const all = await listMyEvents();
        const published = all.filter((e) => e.status === 'published');
        setEvents(published);

        setSelectedEventId((current) =>
          published.find((event) => event.id === current)?.id ?? published[0]?.id ?? null,
        );
      } catch {
        setError('Não foi possível carregar os eventos da portaria.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadEvents('initial');
  }, [loadEvents]);

  useFocusEffect(
    useCallback(() => {
      if (selectedEventId) void loadDashboard(selectedEventId);
      return () => { requestIdRef.current += 1; };
    }, [loadDashboard, selectedEventId]),
  );

  function openEventSelector() {
    setEventSearch('');
    setSelectorOpen(true);
  }

  function closeEventSelector() {
    setSelectorOpen(false);
    setEventSearch('');
  }

  function handleSelectEvent(event: EventSummary) {
    closeEventSelector();
    if (event.id === selectedEvent?.id) return;
    setSelectedEventId(event.id);
    setSelectedOperator('Todos');
    setManualCode('');
    setDashboard(null);
  }

  function handleOpenCamera() {
    if (!selectedEvent) return;
    router.push({
      pathname: '/portaria/scanner',
      params: { eventId: selectedEvent.id, title: selectedEvent.title, camera: 'on' },
    });
  }

  async function handleValidateCode() {
    const code = manualCode.replace(/\s+/g, '').toLowerCase();
    if (!selectedEvent || !code || validationInFlight.current) return;

    validationInFlight.current = true;
    setValidating(true);
    Keyboard.dismiss();
    try {
      const result = await validateTicket(code, selectedEvent.id);
      setFeedback(feedbackFromResult(result, (id) => selectedEvent.sectors.find((sector) => sector.id === id)?.name));
      setManualCode('');
      if (result.allowed) void loadDashboard(selectedEvent.id);
    } catch (error) {
      setFeedback(feedbackFromError(error));
    } finally {
      validationInFlight.current = false;
      setValidating(false);
    }
  }

  const attendance = dashboard?.eventId === selectedEvent?.id ? dashboard?.attendance : undefined;
  const progressPercent = attendance?.occupancyRate ?? 0;

  const sectorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const sector of selectedEvent?.sectors ?? []) {
      map.set(sector.id, sector.name);
    }
    return map;
  }, [selectedEvent]);

  const recentActivity = useMemo(() => dashboard?.eventId === selectedEvent?.id ? dashboard?.recentActivity ?? [] : [], [dashboard, selectedEvent?.id]);

  const operators = useMemo(() => {
    const names = recentActivity
      .map((item) => item.operatorName?.trim())
      .filter((name): name is string => Boolean(name));
    return ['Todos', ...Array.from(new Set(names))];
  }, [recentActivity]);

  const filteredActivity = useMemo(() => {
    if (selectedOperator === 'Todos') return recentActivity;
    return recentActivity.filter((item) => item.operatorName === selectedOperator);
  }, [recentActivity, selectedOperator]);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void loadEvents('refresh');
              if (selectedEventId) void loadDashboard(selectedEventId);
            }}
            tintColor="#002E62"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Portaria</Text>

          {selectedEvent ? (
            <Pressable
              onPress={openEventSelector}
              disabled={validating}
              style={({ pressed }) => [styles.eventSelectorPill, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Evento selecionado: ${selectedEvent.title}`}
            >
              <Ionicons name="calendar" size={13} color="#002E62" />
              <Text style={styles.eventSelectorText} numberOfLines={1}>
                {selectedEvent.title}
              </Text>
              <Ionicons name="chevron-down" size={14} color="#002E62" />
            </Pressable>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#002E62" />
          </View>
        ) : error ? (
          <Alert variant="error">{error}</Alert>
        ) : !selectedEvent ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-clear-outline" size={36} color="rgba(0, 46, 98, 0.55)" />
            <Text style={styles.emptyTitle}>Nenhum evento ativo na portaria</Text>
            <Text style={styles.emptySubtitle}>
              Publique um evento ou aguarde o início para validar ingressos aqui.
            </Text>
          </View>
        ) : (
          <>
            {/* Segmented Control: Scanner | Participantes */}
            <View style={styles.segmentedContainer}>
              <Pressable
                onPress={() => setActiveTab('scanner')}
                style={[
                  styles.segmentedTab,
                  activeTab === 'scanner' && styles.segmentedTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentedTabText,
                    activeTab === 'scanner' && styles.segmentedTabTextActive,
                  ]}
                >
                  Scanner
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveTab('participantes')}
                style={[
                  styles.segmentedTab,
                  activeTab === 'participantes' && styles.segmentedTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentedTabText,
                    activeTab === 'participantes' && styles.segmentedTabTextActive,
                  ]}
                >
                  Participantes
                </Text>
              </Pressable>
            </View>

            {activeTab === 'scanner' ? (
              <>
                {/* Card 1: Entradas liberadas */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardSectionTitle}>Entradas liberadas</Text>
                    <Text style={styles.cardMetaText}>Equipe ao vivo</Text>
                  </View>

                  {!attendance && <Text style={styles.mutedText}>Relatório geral indisponível para este acesso.</Text>}
                  <View style={styles.bigCountRow}>
                    <Text style={styles.bigCountValue}>
                      {attendance?.checkedIn.toLocaleString('pt-BR') ?? '—'}
                    </Text>
                    <Text style={styles.bigCountTotal}>
                      {attendance ? ` / ${attendance.issued.toLocaleString('pt-BR')}` : ''}
                    </Text>
                  </View>

                  <View style={styles.progressTrack}>
                    <View
                      style={[styles.progressFill, { width: `${progressPercent}%` }]}
                    />
                  </View>

                  <View style={styles.miniMetricsRow}>
                    <View style={styles.miniMetricItem}>
                      <Text style={styles.miniMetricLabel}>Bloqueados</Text>
                      <Text style={styles.miniMetricValue}>
                        —
                      </Text>
                    </View>

                    <View style={styles.miniMetricDivider} />

                    <View style={styles.miniMetricItem}>
                      <Text style={styles.miniMetricLabel}>Duplicados</Text>
                      <Text style={styles.miniMetricValue}>
                        —
                      </Text>
                    </View>

                    <View style={styles.miniMetricDivider} />

                    <View style={styles.miniMetricItem}>
                      <Text style={styles.miniMetricLabel}>Total lido</Text>
                      <Text style={styles.miniMetricValue}>
                        —
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Card 2: Leitor de QR Code */}
                <View style={[styles.card, styles.qrCard]}>
                  <Ionicons name="qr-code-outline" size={44} color="#002E62" />
                  <Text style={styles.qrTitle}>Leitor de QR Code</Text>
                  <Text style={styles.qrSubtitle}>
                    Ative a câmera para validar os ingressos na fila
                  </Text>

                  <Pressable
                    onPress={handleOpenCamera}
                    disabled={validating}
                    style={({ pressed }) => [styles.cameraButton, pressed && styles.pressed]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="camera-outline" size={18} color={colors.accentText} />
                    <Text style={styles.cameraButtonText}>Ativar Câmera</Text>
                  </Pressable>
                </View>

                {/* Card 3: Validar por código */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Validar por código</Text>
                  <Text style={styles.cardSubtitle}>
                    Digite o código impresso no ingresso
                  </Text>

                  <View style={styles.codeInputRow}>
                    <TextInput
                      value={manualCode}
                      editable={!validating}
                      returnKeyType="go"
                      onSubmitEditing={() => void handleValidateCode()}
                      onChangeText={setManualCode}
                      placeholder="Ex: PF-2026-0001"
                      placeholderTextColor="rgba(0, 46, 98, 0.50)"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      style={styles.codeInput}
                    />
                    <Pressable
                      onPress={() => void handleValidateCode()}
                      disabled={validating || !manualCode.trim()}
                      style={({ pressed }) => [
                        styles.validateButton,
                        (validating || !manualCode.trim()) && styles.pressed,
                        pressed && styles.pressed,
                      ]}
                      accessibilityRole="button"
                    >
                      <Text style={styles.validateButtonText}>{validating ? 'Validando…' : 'Validar'}</Text>
                    </Pressable>
                  </View>
                </View>

                {/* Card 4: Liberações da equipe */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>Liberações da equipe</Text>
                    <Text style={styles.cardMetaText}>
                      {`${filteredActivity.length} ${
                        filteredActivity.length === 1 ? 'registro' : 'registros'
                      }`}
                    </Text>
                  </View>

                  {operators.length > 1 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.operatorTabsRow}
                    >
                      {operators.map((op) => {
                        const active = op === selectedOperator;
                        return (
                          <Pressable
                            key={op}
                            onPress={() => setSelectedOperator(op)}
                            style={[
                              styles.operatorTab,
                              active && styles.operatorTabActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.operatorTabText,
                                active && styles.operatorTabTextActive,
                              ]}
                            >
                              {op}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : null}

                  {filteredActivity.length === 0 ? (
                    <Text style={styles.mutedText}>
                      {attendance ? 'Nenhuma liberação registrada na portaria ainda.' : 'Histórico da equipe indisponível.'}
                    </Text>
                  ) : (
                    <View>
                      {filteredActivity.map((item, idx) => {
                        const sectorName = sectorMap.get(item.sectorId) ?? item.sectorId;
                        const timeLabel = item.usedAt
                          ? new Date(item.usedAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '';

                        return (
                          <View
                            key={item.id}
                            style={[
                              styles.activityRow,
                              idx > 0 && styles.activityDivider,
                            ]}
                          >
                            <View style={styles.activityLeft}>
                              <View style={styles.activityTitleRow}>
                                <View style={styles.greenDot} />
                                <Text style={styles.activityName} numberOfLines={1}>
                                  {item.attendeeName}
                                  {sectorName ? (
                                    <Text style={styles.activitySector}>{` - ${sectorName}`}</Text>
                                  ) : null}
                                </Text>
                              </View>
                              {item.operatorName ? (
                                <Text style={styles.activitySub}>
                                  {`Liberado por ${item.operatorName}`}
                                </Text>
                              ) : null}
                            </View>

                            <View style={styles.activityRight}>
                              <Text style={styles.activityTime}>{timeLabel}</Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </>
            ) : (
              /* Aba Participantes */
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Participantes liberados</Text>
                {recentActivity.length === 0 ? (
                  <Text style={styles.mutedText}>
                    {attendance ? 'Nenhum participante realizou check-in neste evento ainda.' : 'Lista de participantes liberados indisponível.'}
                  </Text>
                ) : (
                  recentActivity.map((item, idx) => (
                    <View
                      key={item.id}
                      style={[styles.activityRow, idx > 0 && styles.activityDivider]}
                    >
                      <View style={styles.activityLeft}>
                        <Text style={styles.activityName}>{item.attendeeName}</Text>
                        <Text style={styles.activitySub}>
                          {sectorMap.get(item.sectorId) ?? 'Setor'}
                        </Text>
                      </View>
                      <Text style={styles.statusPresent}>Presente</Text>
                    </View>
                  ))
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Bottom Sheet de seleção de evento */}
      <Modal
        visible={selectorOpen}
        transparent
        animationType="fade"
        onRequestClose={closeEventSelector}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={styles.sheetDismissArea} onPress={closeEventSelector} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />

            <Text style={styles.sheetTitle}>Selecionar Evento</Text>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={17} color="rgba(0, 46, 98, 0.55)" />
              <TextInput
                value={eventSearch}
                onChangeText={setEventSearch}
                placeholder="Buscar por evento ativo"
                placeholderTextColor="rgba(0, 46, 98, 0.55)"
                autoCorrect={false}
                style={styles.searchInput}
              />
              {eventSearch.length > 0 ? (
                <Pressable onPress={() => setEventSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color="rgba(0, 46, 98, 0.45)" />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetList}
            >
              {filteredEvents.length === 0 ? (
                <Text style={styles.mutedText}>Nenhum evento encontrado.</Text>
              ) : (
                filteredEvents.map((ev) => {
                  const isSelected = ev.id === selectedEvent?.id;
                  return (
                    <Pressable
                      key={ev.id}
                      onPress={() => handleSelectEvent(ev)}
                      style={({ pressed }) => [
                        styles.sheetItem,
                        isSelected && styles.sheetItemSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.sheetItemText,
                          isSelected && styles.sheetItemTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {ev.title}
                      </Text>
                      {isSelected ? (
                        <View style={styles.sheetCheckCircle}>
                          <Ionicons name="checkmark" size={14} color="#002E62" />
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {feedback && <FeedbackOverlay feedback={feedback} onDismiss={() => setFeedback(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: 15,
  },
  header: {
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 27.5,
    color: '#002E62',
  },
  eventSelectorPill: {
    alignSelf: 'flex-start',
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    maxWidth: '100%',
  },
  eventSelectorText: {
    color: '#002E62',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    letterSpacing: 0.05,
    flexShrink: 1,
  },
  segmentedContainer: {
    height: 50,
    flexDirection: 'row',
    backgroundColor: '#F2F6FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3E9F0',
    padding: 4,
    gap: 4,
    alignItems: 'center',
  },
  segmentedTab: {
    flex: 1,
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedTabActive: {
    backgroundColor: '#002E62',
  },
  segmentedTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(0, 46, 98, 0.65)',
  },
  segmentedTabTextActive: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.md,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#002E62',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#002E62',
  },
  cardSubtitle: {
    fontSize: 13,
    color: 'rgba(0, 46, 98, 0.70)',
    marginTop: -4,
  },
  cardMetaText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(0, 46, 98, 0.65)',
  },
  bigCountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  bigCountValue: {
    fontSize: 30,
    fontWeight: '800',
    color: '#002E62',
  },
  bigCountTotal: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(0, 46, 98, 0.65)',
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: '#F2F6FA',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
  },
  miniMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
  },
  miniMetricItem: {
    flex: 1,
    gap: 2,
  },
  miniMetricDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 10,
  },
  miniMetricLabel: {
    fontSize: 12,
    color: 'rgba(0, 46, 98, 0.65)',
  },
  miniMetricValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#002E62',
  },
  qrCard: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: 8,
  },
  qrTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#002E62',
    marginTop: 4,
  },
  qrSubtitle: {
    fontSize: 13,
    color: 'rgba(0, 46, 98, 0.70)',
    textAlign: 'center',
    marginBottom: 6,
  },
  cameraButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
  },
  cameraButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.accentText,
  },
  codeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  codeInput: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#002E62',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  validateButton: {
    height: 46,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  validateButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.accentText,
  },
  operatorTabsRow: {
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  operatorTab: {
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  operatorTabActive: {
    borderBottomColor: '#002E62',
  },
  operatorTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(0, 46, 98, 0.65)',
  },
  operatorTabTextActive: {
    color: '#002E62',
    fontWeight: '800',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: spacing.sm,
  },
  activityDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  activityLeft: {
    flex: 1,
    gap: 2,
  },
  activityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  activityName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#002E62',
    flexShrink: 1,
  },
  activitySector: {
    fontWeight: '500',
    color: 'rgba(0, 46, 98, 0.65)',
  },
  activitySub: {
    fontSize: 12,
    color: 'rgba(0, 46, 98, 0.65)',
    paddingLeft: 14,
  },
  activityRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  activityTime: {
    fontSize: 12,
    color: 'rgba(0, 46, 98, 0.65)',
  },
  statusPresent: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.success,
  },
  mutedText: {
    fontSize: 13.5,
    color: 'rgba(0, 46, 98, 0.65)',
  },
  centerBox: {
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#002E62',
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: 'rgba(0, 46, 98, 0.70)',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.85,
  },

  /* Bottom Sheet de seleção de evento conforme referência */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 20, 45, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetDismissArea: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: spacing.xl,
    maxHeight: '72%',
    gap: 14,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 2,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#002E62',
  },
  searchBox: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#002E62',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  sheetList: {
    gap: 8,
    paddingBottom: 6,
  },
  sheetItem: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 12,
  },
  sheetItemSelected: {
    backgroundColor: '#EEFCBE',
    borderWidth: 1,
    borderColor: '#C5EB5B',
  },
  sheetItemText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#002E62',
  },
  sheetItemTextSelected: {
    fontWeight: '700',
    color: '#002E62',
  },
  sheetCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#9AC428',
    alignItems: 'center',
    justifyContent: 'center',
  },
});