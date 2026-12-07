import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getOrder, type OrderRecord } from '@/services/commerce';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';

const MAX_SUCCESS_RETRIES = 5;
const SUCCESS_RETRY_DELAY_MS = 2000;

export default function PaymentResultScreen({ kind }: { kind: 'success' | 'cancel' }) {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { loading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const refresh = useCallback(async (isAutoRetry = false) => {
    if (authLoading) return;
    if (!orderId) {
      setError('Não foi possível identificar o pedido.');
      setLoading(false);
      return;
    }

    clearRetryTimer();
    if (!isAutoRetry) {
      retryCountRef.current = 0;
      setError(null);
      setLoading(true);
    }

    try {
      const currentOrder = await getOrder(orderId);
      setOrder(currentOrder);
      setError(null);

      if (
        kind === 'success' &&
        currentOrder.status === 'pending_payment' &&
        retryCountRef.current < MAX_SUCCESS_RETRIES
      ) {
        retryCountRef.current += 1;
        retryTimerRef.current = setTimeout(() => {
          void refresh(true);
        }, SUCCESS_RETRY_DELAY_MS);
      }
    } catch (e) {
      setError(messageFromError(e, 'Não foi possível consultar o status do pedido.'));
    } finally {
      setLoading(false);
    }
  }, [authLoading, clearRetryTimer, kind, orderId]);

  useEffect(() => {
    if (!authLoading) {
      void refresh();
    }
    return clearRetryTimer;
  }, [authLoading, clearRetryTimer, refresh]);

  const paid = order?.status === 'paid';
  const cancelled = order?.status === 'cancelled';
  const heading = paid
    ? 'Pagamento realizado!'
    : cancelled
      ? 'Pagamento não concluído'
      : kind === 'success'
        ? 'Confirmando pagamento'
        : 'Pagamento interrompido ou aguardando';
  const description = paid
    ? 'Seu pagamento foi confirmado com sucesso. Seus ingressos já estão disponíveis na sua carteira digital.'
    : cancelled
      ? 'O pedido foi cancelado e a reserva não está mais ativa. Você pode tentar novamente.'
      : 'O servidor ainda não confirmou o pagamento. Atualize o status; enquanto o pedido estiver pendente, você poderá voltar ao checkout.';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Pressable onPress={() => router.replace('/minha-conta')} accessibilityRole="button">
          <Text style={styles.back}>‹ Minha conta</Text>
        </Pressable>
        {loading || authLoading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            {error ? <Alert variant="error">{error}</Alert> : null}
            <View
              style={[
                styles.badge,
                paid ? styles.successBadge : cancelled ? styles.cancelBadge : styles.pendingBadge,
              ]}
            >
              <Text style={styles.badgeText}>{paid ? '✓' : cancelled ? '!' : '…'}</Text>
            </View>
            <Text style={styles.title}>{heading}</Text>
            <Text style={styles.description}>{description}</Text>

            {paid && order ? (
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Pedido</Text>
                  <Text style={styles.summaryValue}>#{order.id.slice(-8)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Status</Text>
                  <Text style={[styles.summaryValue, styles.summarySuccess]}>Pago / Aprovado</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Ingressos</Text>
                  <Text style={styles.summaryValue}>Disponíveis na carteira com QR Code</Text>
                </View>
              </View>
            ) : order ? (
              <Text style={styles.orderId}>Pedido #{order.id.slice(-8)}</Text>
            ) : null}

            <View style={styles.actions}>
              {(error || (!paid && !cancelled)) ? (
                <Button label="Atualizar status" variant="outline" onPress={() => void refresh()} />
              ) : null}
              {paid ? (
                <>
                  <Button
                    label="Ver ingressos na carteira"
                    variant="accent"
                    onPress={() => router.replace('/carteira')}
                  />
                  <Button
                    label="Voltar aos eventos"
                    variant="outline"
                    onPress={() => router.replace('/eventos')}
                  />
                </>
              ) : order?.status === 'pending_payment' ? (
                <Button
                  label="Voltar ao checkout"
                  variant="accent"
                  onPress={() =>
                    router.replace({ pathname: '/checkout', params: { reservationId: order.reservationId } })
                  }
                />
              ) : !orderId ? (
                <Button
                  label="Ir para minha carteira"
                  variant="accent"
                  onPress={() => router.replace('/carteira')}
                />
              ) : (
                <Button label="Voltar aos eventos" onPress={() => router.replace('/comprar')} />
              )}
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  back: { alignSelf: 'flex-start', color: colors.primary, fontWeight: '700', fontSize: 15 },
  badge: { width: 64, height: 64, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  successBadge: { backgroundColor: colors.accent },
  cancelBadge: { backgroundColor: colors.dangerSoft },
  pendingBadge: { backgroundColor: colors.surfaceAlt },
  badgeText: { color: colors.primary, fontSize: 32, fontWeight: '800' },
  title: { color: colors.primary, fontSize: 25, fontWeight: '800', textAlign: 'center' },
  description: { color: colors.textMuted, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  orderId: { color: colors.textMuted, fontSize: 13 },
  summaryCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  summaryLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  summaryValue: { color: colors.primary, fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  summarySuccess: { color: colors.success },
  actions: { width: '100%', gap: spacing.sm },
});
