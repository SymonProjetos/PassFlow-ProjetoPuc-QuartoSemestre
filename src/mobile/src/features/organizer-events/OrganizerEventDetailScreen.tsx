import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, formatDate } from '@/features/commerce/format';
import {
  finishEvent,
  getEvent,
  listMyEvents,
  resolveEventImageUrl,
  updateEventOperations,
  type EventSummary,
} from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { eventPriceRange, eventStatusLabel, eventTypeLabel } from './eventLabels';
import { shareEventLink } from './shareEventLink';

function FigmaSwitch({
  value,
  disabled,
  onValueChange,
  accessibilityLabel,
}: {
  value: boolean;
  disabled?: boolean;
  onValueChange: (nextValue: boolean) => void;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      onPress={() => {
        if (!disabled) onValueChange(!value);
      }}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        s.switchTrack,
        value ? s.switchTrackOn : s.switchTrackOff,
        pressed && !disabled && s.pressed,
        disabled && s.switchDisabled,
      ]}
    >
      <View style={[s.switchThumb, value ? s.switchThumbOn : s.switchThumbOff]} />
    </Pressable>
  );
}

export default function OrganizerEventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [updating, setUpdating] = useState(false);
  const [controls, setControls] = useState<{ salesEnabled: boolean; checkinEnabled: boolean } | null>(null);
  const [controlMessage, setControlMessage] = useState('');
  const [controlError, setControlError] = useState('');
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [finishError, setFinishError] = useState('');
  const canManage = user?.role === 'organizer' || user?.role === 'org_admin';

  useEffect(() => {
    let active = true;
    async function load() {
      if (
        !id ||
        (user?.role !== 'organizer' && user?.role !== 'org_admin' && user?.role !== 'gate_operator')
      ) {
        if (active) {
          setError('Os eventos vinculados a este perfil ainda não estão disponíveis.');
          setLoading(false);
        }
        return;
      }
      try {
        const mine = await listMyEvents();
        if (!mine.some((item) => item.id === id)) throw new Error('Evento não vinculado');
        const data = await getEvent(id);
        if (active) {
          setEvent(data);
          setControls({
            salesEnabled: data.salesEnabled !== false,
            checkinEnabled: data.checkinEnabled !== false,
          });
        }
      } catch {
        if (active) setError('Não foi possível carregar o evento vinculado.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, user?.role]);

  useEffect(() => {
    const start = Date.parse(event?.startsAt ?? '');
    let timer: ReturnType<typeof setTimeout> | undefined;
    function update() {
      const remaining = start - Date.now();
      setHasStarted(Number.isFinite(start) && remaining <= 0);
      if (Number.isFinite(start) && remaining > 0) {
        timer = setTimeout(update, Math.min(remaining, 60_000));
      }
    }
    update();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [event?.startsAt]);

  const image = resolveEventImageUrl(event?.imageUrl);
  const webBase = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/+$/, '');
  const publicLink =
    event?.status === 'published' && webBase && /^https?:\/\//i.test(webBase)
      ? `${webBase}/events/${encodeURIComponent(event.id)}`
      : null;
  const totalCapacity = event?.sectors.reduce((sum, sector) => sum + sector.capacity, 0) ?? 0;
  const priceRange = event ? eventPriceRange(event) : null;
  const priceSummary = priceRange
    ? priceRange[0] === priceRange[1]
      ? formatCurrency(priceRange[0])
      : `${formatCurrency(priceRange[0])} a ${formatCurrency(priceRange[1])}`
    : 'Preços indisponíveis';

  async function handleShare() {
    if (!publicLink) return;
    setShareStatus('idle');
    try {
      setShareStatus((await shareEventLink(publicLink)) === 'copied' ? 'copied' : 'idle');
    } catch {
      setShareStatus('error');
    }
  }

  const controlsChanged = Boolean(
    event &&
      controls &&
      (controls.salesEnabled !== (event.salesEnabled !== false) ||
        controls.checkinEnabled !== (event.checkinEnabled !== false)),
  );

  async function saveControls() {
    if (!event || !controls || updating || !controlsChanged || !canManage) return;
    const changes: { salesEnabled?: boolean; checkinEnabled?: boolean } = {};
    if (controls.salesEnabled !== (event.salesEnabled !== false)) {
      changes.salesEnabled = controls.salesEnabled;
    }
    if (controls.checkinEnabled !== (event.checkinEnabled !== false)) {
      changes.checkinEnabled = controls.checkinEnabled;
    }
    setUpdating(true);
    setControlError('');
    setControlMessage('');
    try {
      const updated = await updateEventOperations(event.id, changes);
      setEvent((current) =>
        current
          ? { ...current, salesEnabled: updated.salesEnabled, checkinEnabled: updated.checkinEnabled }
          : current,
      );
      setControls({
        salesEnabled: updated.salesEnabled !== false,
        checkinEnabled: updated.checkinEnabled !== false,
      });
      setControlMessage('Alterações salvas.');
    } catch {
      setControlError('Não foi possível salvar os controles. Tente novamente.');
    } finally {
      setUpdating(false);
    }
  }

  function discardControls() {
    if (!event) return;
    setControls({
      salesEnabled: event.salesEnabled !== false,
      checkinEnabled: event.checkinEnabled !== false,
    });
    setControlError('');
    setControlMessage('');
  }

  async function handleFinish() {
    if (
      !event ||
      user?.role !== 'organizer' ||
      event.status !== 'published' ||
      !hasStarted ||
      finishing ||
      updating
    ) {
      return;
    }
    setFinishing(true);
    setFinishError('');
    try {
      const updated = await finishEvent(event.id);
      setEvent(updated);
      setControls({
        salesEnabled: updated.salesEnabled !== false,
        checkinEnabled: updated.checkinEnabled !== false,
      });
      setControlMessage('Evento encerrado.');
      setControlError('');
      setFinishOpen(false);
    } catch {
      setFinishError('Não foi possível encerrar o evento. Tente novamente.');
    } finally {
      setFinishing(false);
    }
  }

  const switchesDisabled =
    !canManage ||
    updating ||
    finishing ||
    event?.status === 'finished' ||
    event?.status === 'cancelled';

  const statusText = event ? eventStatusLabel(event) : '';
  const isActiveStatus = statusText.toLowerCase() === 'ativo' || event?.status === 'published';

  return (
    <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.coverWrapper}>
          <View style={s.image}>
            {image ? (
              <Image
                source={{ uri: image }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : (
              <Ionicons name="image" size={40} color="#94A3B8" />
            )}
          </View>

          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={({ pressed }) => [s.backButton, pressed && s.pressed]}
          >
            <Ionicons name="arrow-back" size={20} color="#002E62" />
          </Pressable>
        </View>

        {loading ? (
          <View style={s.centerBox}>
            <ActivityIndicator color="#002E62" />
          </View>
        ) : !event ? (
          <View style={s.sections}>
            <View style={s.card}>
              <Text style={s.muted}>{error}</Text>
            </View>
          </View>
        ) : (
          <View style={s.sections}>
            {/* Card Principal do Evento */}
            <View style={s.card}>
              <View style={s.badgeRow}>
                <View style={[s.statusPill, !isActiveStatus && s.statusPillNeutral]}>
                  <View style={[s.statusDot, !isActiveStatus && s.statusDotNeutral]} />
                  <Text style={[s.statusText, !isActiveStatus && s.statusTextNeutral]}>
                    {statusText}
                  </Text>
                </View>

                <View style={s.typePill}>
                  <Text style={s.typeBadge}>{eventTypeLabel(event).toUpperCase()}</Text>
                </View>
              </View>

              <Text style={s.title}>{event.title}</Text>

              <View style={s.infoRow}>
                <View style={s.iconCircle}>
                  <Ionicons name="calendar-outline" size={18} color="#002E62" />
                </View>
                <View style={s.grow}>
                  <Text style={s.infoLabel}>Data e Horário</Text>
                  <Text style={s.infoValue}>
                    {formatDate(event.startsAt)}
                    {event.endsAt ? ` - ${formatDate(event.endsAt)}` : ''}
                  </Text>
                </View>
              </View>

              <View style={s.infoRow}>
                <View style={s.iconCircle}>
                  <Ionicons name="location-outline" size={18} color="#002E62" />
                </View>
                <View style={s.grow}>
                  <Text style={s.infoLabel}>Local do Evento</Text>
                  <Text style={s.infoValue}>
                    {[
                      event.venue.name,
                      event.venue.address,
                      event.venue.number,
                      event.venue.complement,
                      event.venue.city,
                      event.venue.state,
                    ]
                      .filter(Boolean)
                      .join(' - ')}
                  </Text>
                </View>
              </View>

              {event.description ? (
                <View style={s.descriptionBlock}>
                  <Text style={s.infoLabel}>Descrição</Text>
                  <Text style={s.muted}>{event.description}</Text>
                </View>
              ) : null}
            </View>

            {/* Card Controles de Operação */}
            <View style={s.card}>
              <Text style={s.heading}>Controles de Operação</Text>

              <View style={s.item}>
                <View style={s.grow}>
                  <Text style={s.value}>Vendas Online</Text>
                  <Text style={s.muted}>Disponível na página pública</Text>
                </View>
                <FigmaSwitch
                  accessibilityLabel="Vendas online"
                  value={controls?.salesEnabled ?? true}
                  disabled={switchesDisabled}
                  onValueChange={(value) => {
                    setControls((current) =>
                      current ? { ...current, salesEnabled: value } : current,
                    );
                    setControlMessage('');
                  }}
                />
              </View>

              <View style={s.item}>
                <View style={s.grow}>
                  <Text style={s.value}>Check-in na Portaria</Text>
                  <Text style={s.muted}>Leitura de QR Code pelos operadores</Text>
                </View>
                <FigmaSwitch
                  accessibilityLabel="Check-in na portaria"
                  value={controls?.checkinEnabled ?? true}
                  disabled={switchesDisabled}
                  onValueChange={(value) => {
                    setControls((current) =>
                      current ? { ...current, checkinEnabled: value } : current,
                    );
                    setControlMessage('');
                  }}
                />
              </View>

              {controlError ? (
                <Text accessibilityLiveRegion="polite" style={s.errorText}>
                  {controlError}
                </Text>
              ) : null}

              {controlsChanged && canManage ? (
                <View style={s.pendingBlock}>
                  <Text style={s.muted}>Alterações ainda não salvas.</Text>
                  <View style={s.controlActions}>
                    <Button
                      label="Descartar"
                      variant="outline"
                      disabled={updating}
                      onPress={discardControls}
                      style={s.controlAction}
                    />
                    <Button
                      label="Salvar alterações"
                      loading={updating}
                      onPress={() => void saveControls()}
                      style={s.controlAction}
                    />
                  </View>
                </View>
              ) : null}

              {controlMessage ? (
                <Text accessibilityLiveRegion="polite" style={s.successText}>
                  {controlMessage}
                </Text>
              ) : null}

              <Pressable
                onPress={() => setSheet(true)}
                accessibilityRole="button"
                style={({ pressed }) => [s.navRow, pressed && s.pressed]}
              >
                <View style={s.grow}>
                  <Text style={s.value}>Setores e Lotes</Text>
                  <Text style={s.muted}>
                    {event.sectors.length}{' '}
                    {event.sectors.length === 1 ? 'setor' : 'setores'} · {priceSummary}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="rgba(0, 46, 98, 0.55)" />
              </Pressable>

              {canManage ? (
                <Pressable
                  onPress={() => router.push({ pathname: '/painel', params: { eventId: event.id } })}
                  accessibilityRole="button"
                  style={({ pressed }) => [s.navRow, pressed && s.pressed]}
                >
                  <View style={s.grow}>
                    <Text style={s.value}>Vendas e ocupação</Text>
                    <Text style={s.muted}>Acompanhar no painel</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="rgba(0, 46, 98, 0.55)" />
                </Pressable>
              ) : null}

              {event.status === 'published' ? (
                <Button
                  label="Acessar portaria"
                  variant="accent"
                  onPress={() =>
                    router.push({
                      pathname: '/portaria',
                      params: { eventId: event.id, title: event.title },
                    })
                  }
                />
              ) : null}
            </View>

            {/* Card Link da Página de Vendas */}
            <View style={s.card}>
              <Text style={s.heading}>Link da Página de Vendas</Text>
              {publicLink ? (
                <>
                  <View style={s.linkRow}>
                    <View style={s.linkBox}>
                      <Text selectable numberOfLines={1} style={s.linkText}>
                        {publicLink}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void handleShare()}
                      accessibilityRole="button"
                      style={({ pressed }) => [s.copyButton, pressed && s.pressed]}
                    >
                      <Text style={s.copyButtonText}>
                        {Platform.OS === 'web' ? 'Copiar' : 'Compartilhar'}
                      </Text>
                    </Pressable>
                  </View>
                  {shareStatus === 'copied' ? (
                    <Text accessibilityLiveRegion="polite" style={s.successText}>
                      Link copiado!
                    </Text>
                  ) : null}
                  {shareStatus === 'error' ? (
                    <Text accessibilityLiveRegion="polite" style={s.errorText}>
                      Não foi possível {Platform.OS === 'web' ? 'copiar' : 'compartilhar'} o link.
                      Selecione o endereço acima e copie manualmente.
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text style={s.muted}>
                  {event.status === 'published'
                    ? 'Link de divulgação indisponível.'
                    : 'O link está disponível apenas para eventos publicados.'}
                </Text>
              )}
            </View>

            {user?.role === 'organizer' && event.status === 'published' && hasStarted ? (
              <Pressable
                accessibilityRole="button"
                disabled={updating || finishing}
                onPress={() => {
                  setFinishError('');
                  setFinishOpen(true);
                }}
                style={({ pressed }) => [
                  s.finishButton,
                  pressed && s.pressed,
                  (updating || finishing) && s.disabledOpacity,
                ]}
              >
                <Text style={s.finishButtonText}>Encerrar evento</Text>
              </Pressable>
            ) : null}

            <ConfirmModal
              visible={finishOpen}
              title="Encerrar evento?"
              description={`Novas reservas, pedidos e check-ins serão bloqueados. Links de pagamento já emitidos podem continuar válidos. Esta ação não pode ser desfeita.${
                controlsChanged ? ' As alterações não salvas serão descartadas.' : ''
              }`}
              confirmLabel="Encerrar evento"
              loading={finishing}
              error={finishError}
              onConfirm={() => void handleFinish()}
              onCancel={() => setFinishOpen(false)}
            />

            <BottomSheet visible={sheet} onClose={() => setSheet(false)}>
              <View style={s.sheetHeader}>
                <Text style={s.title}>Setores e lotes</Text>
                <Pressable
                  onPress={() => setSheet(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Fechar setores e lotes"
                  hitSlop={10}
                >
                  <Ionicons name="close" size={24} color="#002E62" />
                </Pressable>
              </View>
              <Text style={s.muted}>{totalCapacity.toLocaleString('pt-BR')} vagas no total</Text>
              {event.sectors.length === 0 ? (
                <Text style={s.muted}>Nenhum setor cadastrado.</Text>
              ) : (
                event.sectors.map((sector, index) => (
                  <View key={sector.id || index} style={s.sector}>
                    <Text style={s.value}>
                      {sector.name} ({sector.capacity.toLocaleString('pt-BR')} vagas)
                    </Text>
                    {sector.ticketBatches?.length ? (
                      sector.ticketBatches.map((batch, batchIndex) => (
                        <View key={batchIndex}>
                          <Text style={s.label}>
                            {batch.name} · {batch.totalQty.toLocaleString('pt-BR')} ingresso(s)
                          </Text>
                          {batch.variations.map((variation, variationIndex) => (
                            <Text style={s.muted} key={variationIndex}>
                              {variation.name}: {formatCurrency(variation.priceCents)}
                              {variation.maxQty ? ` · limite ${variation.maxQty}` : ''}
                            </Text>
                          ))}
                        </View>
                      ))
                    ) : (
                      <Text style={s.muted}>Preço: {formatCurrency(sector.priceCents)}</Text>
                    )}
                  </View>
                ))
              )}
            </BottomSheet>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    paddingBottom: spacing.xl,
    gap: 14,
  },
  coverWrapper: {
    position: 'relative',
    marginTop: 6,
  },
  image: {
    height: 230,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  backButton: {
    position: 'absolute',
    top: 12,
    left: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  centerBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  sections: {
    paddingHorizontal: spacing.md,
    gap: 14,
  },
  card: {
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFCCB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  statusPillNeutral: {
    backgroundColor: '#F1F5F9',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#9AC428',
  },
  statusDotNeutral: {
    backgroundColor: '#64748B',
  },
  statusText: {
    color: '#7EA516',
    fontSize: 12,
    fontWeight: '800',
  },
  statusTextNeutral: {
    color: '#002E62',
  },
  typePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  typeBadge: {
    color: 'rgba(0, 46, 98, 0.75)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#002E62',
    lineHeight: 26.5,
  },
  heading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#002E62',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 2,
  },
  infoValue: {
    color: '#002E62',
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  descriptionBlock: {
    gap: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  label: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 12,
    marginTop: 6,
  },
  value: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '700',
  },
  muted: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 12.5,
    lineHeight: 18,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12.5,
    lineHeight: 18,
  },
  successText: {
    color: '#15803D',
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  grow: {
    flex: 1,
  },
  pendingBlock: {
    gap: 8,
  },
  controlActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  controlAction: {
    flexGrow: 1,
    paddingHorizontal: spacing.sm,
  },
  switchTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: '#9AC428',
  },
  switchTrackOff: {
    backgroundColor: '#CBD5E1',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 1.5,
    elevation: 2,
  },
  switchThumbOn: {
    alignSelf: 'flex-end',
  },
  switchThumbOff: {
    alignSelf: 'flex-start',
  },
  switchDisabled: {
    opacity: 0.5,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  linkBox: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  linkText: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 13,
  },
  copyButton: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#9AC428',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyButtonText: {
    color: '#002E62',
    fontSize: 13.5,
    fontWeight: '800',
  },
  finishButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  finishButtonText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  disabledOpacity: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sector: {
    backgroundColor: colors.surfaceTint,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
});