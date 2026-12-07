import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { validateTicket } from '@/services/checkin';
import { getEvent } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { Feedback, feedbackFromError, feedbackFromResult, FeedbackTone } from './feedback';
import { FeedbackOverlay } from './FeedbackOverlay';
import { createScanGuard } from './scan-guard';

/** Quanto tempo o resultado fica na tela antes de voltar a ler. */
const DISMISS_AFTER_MS: Record<FeedbackTone, number> = {
  success: 2000,
  danger: 3500,
  warning: 3500,
};

const HAPTIC: Record<FeedbackTone, Haptics.NotificationFeedbackType> = {
  success: Haptics.NotificationFeedbackType.Success,
  danger: Haptics.NotificationFeedbackType.Error,
  warning: Haptics.NotificationFeedbackType.Warning,
};

type Phase = 'scanning' | 'validating' | 'result';

interface Props {
  eventId: string;
  eventTitle: string;
  onChangeEvent(): void;
  /** false quando a tela sai de foco: desliga a câmera para poupar bateria */
  active?: boolean;
  startCameraOnOpen?: boolean;
}

/**
 * Tela de Validação de Entrada (RF-117 / RF-118).
 * RF-117: lê o QR do ingresso pela câmera do celular.
 * RF-118: envia ao backend, que valida e registra a entrada de forma atômica,
 *         bloqueando a segunda leitura do mesmo ingresso.
 */
export function CheckinScanner({ eventId, eventTitle, onChangeEvent, active = true, startCameraOnOpen = false }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('scanning');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [stats, setStats] = useState({ allowed: 0, denied: 0 });
  const [torch, setTorch] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [manualFocused, setManualFocused] = useState(false);
  const [activity, setActivity] = useState<Feedback[]>([]);
  const normalizedCode = manualCode.replace(/\s+/g, '').toLowerCase();
  const [sectorNames, setSectorNames] = useState<Record<string, string>>({});

  const guard = useMemo(() => createScanGuard(), []);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Nome dos setores, para mostrar "Setor Pista" no lugar do id. Falhar aqui não impede validar.
  useEffect(() => {
    getEvent(eventId)
      .then((event) =>
        setSectorNames(Object.fromEntries(event.sectors.map((sector) => [sector.id, sector.name]))),
      )
      .catch(() => undefined);
  }, [eventId]);

  useEffect(() => {
    if (!active || !cameraEnabled) {
      setTorch(false);
    }
  }, [active, cameraEnabled]);

  useEffect(
    () => () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    },
    [],
  );

  const dismiss = useCallback(() => {
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    dismissTimer.current = null;
    setFeedback(null);
    setPhase('scanning');
    guard.release();
  }, [guard]);

  const validate = useCallback(
    async (code: string, manual = false) => {
      if (!guard.tryAcquire(code, { manual })) return;
      if (manual) {
        setManualCode('');
        Keyboard.dismiss();
      }
      setPhase('validating');

      let result: Feedback;
      try {
        const response = await validateTicket(code, eventId);
        result = feedbackFromResult(response, (id) => sectorNames[id]);
      } catch (error) {
        result = feedbackFromError(error);
      }

      if (result.outcome !== 'not_counted') {
        const outcome = result.outcome;
        setStats((s) => ({ ...s, [outcome]: s[outcome] + 1 }));
        setActivity((entries) => [result, ...entries].slice(0, 5));
      }
      Haptics.notificationAsync(HAPTIC[result.tone]).catch(() => undefined);
      setFeedback(result);
      setPhase('result');
      dismissTimer.current = setTimeout(dismiss, DISMISS_AFTER_MS[result.tone]);
    },
    [dismiss, eventId, guard, sectorNames],
  );

  const onBarcodeScanned = useCallback(
    ({ data }: BarcodeScanningResult) => {
      const code = data.trim();
      if (code) void validate(code);
    },
    [validate],
  );

  const activateCamera = useCallback(async () => {
    setCameraNotice(null);
    try {
      if (!permission) {
        const res = await requestPermission();
        if (res.granted) {
          setCameraEnabled(true);
        } else {
          setCameraNotice('Permissão da câmera não concedida neste dispositivo.');
        }
        return;
      }

      if (permission.granted) {
        setCameraEnabled(true);
        return;
      }

      if (permission.canAskAgain) {
        const updated = await requestPermission();
        if (updated.granted) {
          setCameraEnabled(true);
        } else {
          setCameraNotice('A permissão da câmera foi negada.');
        }
      } else if (Platform.OS !== 'web') {
        await Linking.openSettings();
      } else {
        setCameraNotice(
          'A câmera está bloqueada no navegador. Permite o acesso à câmara nas definições do site.',
        );
      }
    } catch {
      setCameraNotice('Não foi possível iniciar a câmera neste ambiente.');
    }
  }, [permission, requestPermission]);

  const initialActivation = useRef(false);
  useEffect(() => {
    if (!startCameraOnOpen || !active || !permission || initialActivation.current) return;
    initialActivation.current = true;
    void activateCamera();
  }, [activateCamera, active, permission, startCameraOnOpen]);

  function submitManualCode() {
    if (normalizedCode && phase === 'scanning') void validate(normalizedCode, true);
  }

  const isCameraActive = Boolean(cameraEnabled && permission?.granted && active);
  const totalRead = stats.allowed + stats.denied;
  const progressPercent =
    totalRead > 0 ? Math.min(100, Math.round((stats.allowed / totalRead) * 100)) : 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title} accessibilityRole="header">
          Portaria
        </Text>

        <Pressable
          onPress={onChangeEvent}
          style={({ pressed }) => [styles.eventPill, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityHint="Trocar evento"
        >
          <Ionicons name="calendar-outline" size={14} color="#002E62" />
          <Text style={styles.eventPillText} numberOfLines={1} testID="event-title">
            {eventTitle}
          </Text>
          <Ionicons name="chevron-down" size={14} color="#002E62" />
        </Pressable>

        {/* Card de métricas */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionTitle}>Entradas liberadas</Text>
            <Text style={styles.cardMetaText}>Sessão ativa</Text>
          </View>

          <View style={styles.bigCountRow}>
            <Text style={styles.bigCountValue} testID="stat-allowed">
              {stats.allowed.toLocaleString('pt-BR')}
            </Text>
            <Text style={styles.bigCountTotal}>
              {` / ${totalRead.toLocaleString('pt-BR')} lidos`}
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>

          <View style={styles.divider} />

          <View style={styles.miniMetricsRow}>
            <View style={styles.miniMetricItem}>
              <Text style={styles.miniMetricLabel}>Liberados</Text>
              <Text style={[styles.miniMetricValue, { color: colors.success }]}>
                {stats.allowed.toLocaleString('pt-BR')}
              </Text>
            </View>

            <View style={styles.miniMetricDivider} />

            <View style={styles.miniMetricItem}>
              <Text style={styles.miniMetricLabel}>Bloqueados</Text>
              <Text
                style={[styles.miniMetricValue, { color: colors.danger }]}
                testID="stat-denied"
              >
                {stats.denied.toLocaleString('pt-BR')}
              </Text>
            </View>

            <View style={styles.miniMetricDivider} />

            <View style={styles.miniMetricItem}>
              <Text style={styles.miniMetricLabel}>Total lido</Text>
              <Text style={styles.miniMetricValue}>{totalRead.toLocaleString('pt-BR')}</Text>
            </View>
          </View>
        </View>

        {/* Card Scanner / Leitor de QR Code */}
        <View style={styles.card}>
          {isCameraActive ? (
            <>
              <View style={styles.viewfinder}>
                <CameraView
                  style={styles.cameraFeed}
                  facing="back"
                  enableTorch={torch}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={
                    phase === 'scanning' && !manualFocused ? onBarcodeScanned : undefined
                  }
                />

                <View style={styles.liveBadge} pointerEvents="none">
                  <View style={styles.liveDot} />
                  <Text style={styles.liveBadgeText}>
                    {phase === 'validating' ? 'A validar…' : 'Câmera ativa'}
                  </Text>
                </View>

                <View style={[styles.corner, styles.cornerTopLeft]} pointerEvents="none" />
                <View style={[styles.corner, styles.cornerTopRight]} pointerEvents="none" />
                <View style={[styles.corner, styles.cornerBottomLeft]} pointerEvents="none" />
                <View style={[styles.corner, styles.cornerBottomRight]} pointerEvents="none" />
              </View>

              <Text style={styles.instruction}>
                {phase === 'validating'
                  ? 'Validando ingresso…'
                  : 'Aponte a câmera para o QR Code do ingresso'}
              </Text>

              <View style={styles.cameraActionsRow}>
                <Pressable
                  onPress={() => setTorch((enabled) => !enabled)}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: torch }}
                  style={({ pressed }) => [
                    styles.secondaryActionButton,
                    torch && styles.torchActiveButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={torch ? 'flash' : 'flash-outline'}
                    size={16}
                    color="#002E62"
                  />
                  <Text style={styles.secondaryActionText}>
                    {torch ? 'Lanterna ligada' : 'Lanterna'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setCameraEnabled(false);
                    setTorch(false);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.secondaryActionButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="videocam-off-outline" size={16} color="#002E62" />
                  <Text style={styles.secondaryActionText}>Desativar câmera</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.inactiveQrBox}>
              <MaterialCommunityIcons name="qrcode-scan" size={44} color="#002E62" />
              <Text style={styles.qrTitle}>Leitor de QR Code</Text>
              <Text style={styles.qrSubtitle}>
                {permission && !permission.granted && !permission.canAskAgain
                  ? 'Autorize a câmera nas configurações ou digite o código abaixo.'
                  : 'Ative a câmera para ler o QR Code do ingresso.'}
              </Text>
              {cameraNotice ? <Text style={styles.noticeText}>{cameraNotice}</Text> : null}
              <Pressable
                onPress={() => void activateCamera()}
                style={({ pressed }) => [styles.activateButton, pressed && styles.pressed]}
                accessibilityRole="button"
                testID="activate-camera"
              >
                <Ionicons name="camera-outline" size={18} color="#002E62" />
                <Text style={styles.activateButtonText}>
                  {permission && !permission.granted && !permission.canAskAgain
                    ? 'Abrir configurações'
                    : 'Ativar câmera'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Card Validar por código */}
        <View style={styles.card}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            Validar por código
          </Text>
          <Text style={styles.cardSubtitle}>Digite o código impresso no ingresso</Text>

          <View style={styles.codeRow}>
            <TextInput
              testID="manual-code-input"
              accessibilityLabel="Código do ingresso"
              value={manualCode}
              onChangeText={setManualCode}
              onFocus={() => setManualFocused(true)}
              onBlur={() => setManualFocused(false)}
              placeholder="Ex: PF-2027-8841"
              placeholderTextColor="rgba(0, 46, 98, 0.50)"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={submitManualCode}
              style={styles.codeInput}
            />
            <Pressable
              testID="manual-code-submit"
              accessibilityRole="button"
              onPress={submitManualCode}
              disabled={!normalizedCode || phase !== 'scanning'}
              style={({ pressed }) => [
                styles.validateButton,
                (!normalizedCode || phase !== 'scanning') && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.validateButtonText}>
                {phase === 'validating' ? 'Validando…' : 'Validar'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Card Atividade recente */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              Atividade recente
            </Text>
            <Text style={styles.cardMetaText}>
              {`${activity.length} ${activity.length === 1 ? 'registro' : 'registros'}`}
            </Text>
          </View>

          {activity.length ? (
            <View>
              {activity.map((entry, index) => (
                <View
                  key={index}
                  style={[styles.activityItem, index > 0 && styles.activityDivider]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      entry.tone === 'success' ? styles.dotSuccess : styles.dotDanger,
                    ]}
                  />
                  <Text
                    style={[
                      styles.activityText,
                      entry.tone === 'success' ? styles.allowed : styles.denied,
                    ]}
                  >
                    {entry.title}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.caption}>Nenhuma validação nesta sessão.</Text>
          )}
        </View>
      </ScrollView>

      {feedback ? <FeedbackOverlay feedback={feedback} onDismiss={dismiss} /> : null}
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
  title: {
    color: '#002E62',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 27.5,
  },
  eventPill: {
    alignSelf: 'flex-start',
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxWidth: '100%',
  },
  eventPillText: {
    color: '#002E62',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    letterSpacing: 0.05,
    flexShrink: 1,
  },
  card: {
    padding: 16,
    gap: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardSectionTitle: {
    color: '#002E62',
    fontSize: 13.5,
    fontWeight: '700',
  },
  cardTitle: {
    color: '#002E62',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22.5,
  },
  cardSubtitle: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 12,
    lineHeight: 18,
    marginTop: -6,
  },
  cardMetaText: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 12,
    fontWeight: '600',
  },
  bigCountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  bigCountValue: {
    color: '#002E62',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 34,
  },
  bigCountTotal: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 15,
    fontWeight: '500',
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: '#A5C63A',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  miniMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniMetricItem: {
    flex: 1,
    gap: 3,
  },
  miniMetricDivider: {
    width: 1,
    height: 34,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 10,
  },
  miniMetricLabel: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 12,
  },
  miniMetricValue: {
    color: '#002E62',
    fontSize: 17,
    fontWeight: '800',
  },
  viewfinder: {
    width: '100%',
    height: 260,
    backgroundColor: '#0B131E',
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  cameraFeed: {
    ...StyleSheet.absoluteFill,
  },
  liveBadge: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(11, 19, 30, 0.72)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#A5C63A',
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderColor: '#A5C63A',
  },
  cornerTopLeft: {
    top: 22,
    left: 22,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 2,
  },
  cornerTopRight: {
    top: 22,
    right: 22,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 2,
  },
  cornerBottomLeft: {
    bottom: 22,
    left: 22,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 2,
  },
  cornerBottomRight: {
    bottom: 22,
    right: 22,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 2,
  },
  instruction: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
  },
  cameraActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryActionButton: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#002E62',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  torchActiveButton: {
    backgroundColor: '#ECFCCB',
    borderColor: '#9AC428',
  },
  secondaryActionText: {
    color: '#002E62',
    fontSize: 13,
    fontWeight: '700',
  },
  inactiveQrBox: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  qrTitle: {
    color: '#002E62',
    fontSize: 17,
    fontWeight: '800',
  },
  qrSubtitle: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 4,
  },
  noticeText: {
    color: colors.danger,
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  activateButton: {
    width: '100%',
    height: 46,
    borderRadius: 10,
    backgroundColor: '#A5C63A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
  },
  activateButtonText: {
    color: '#002E62',
    fontSize: 14.5,
    fontWeight: '800',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  codeInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    color: '#002E62',
    fontSize: 13.5,
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  validateButton: {
    height: 44,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#A5C63A',
  },
  validateButtonText: {
    color: '#002E62',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.05,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  activityDivider: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotSuccess: {
    backgroundColor: '#16A34A',
  },
  dotDanger: {
    backgroundColor: colors.danger,
  },
  activityText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  caption: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 13,
  },
  allowed: {
    color: colors.success,
  },
  denied: {
    color: colors.danger,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});