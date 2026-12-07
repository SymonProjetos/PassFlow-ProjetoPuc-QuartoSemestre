import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { formatCurrency, formatDate } from '@/features/commerce/format';
import type { SaleOrderRecord } from '@/services/dashboard';
import { colors, radius, spacing } from '@/theme';
import { getMobileOrderStatusMeta, paymentMethodLabel } from './sales.helpers';

interface OrderDetailsSheetProps {
  order: SaleOrderRecord | null;
  onClose: () => void;
}

/** Bottom sheet com os detalhes do pedido selecionado na lista de vendas. */
export function OrderDetailsSheet({ order, onClose }: OrderDetailsSheetProps) {
  if (!order) return null;

  const statusMeta = getMobileOrderStatusMeta(order.status);

  return (
    <BottomSheet visible={Boolean(order)} onClose={onClose}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{`Pedido #${order.orderNumber}`}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusMeta.dotColor }]} />
            <Text style={styles.statusText}>{statusMeta.label}</Text>
          </View>
        </View>
        <Pressable
          onPress={onClose}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel="Fechar detalhes do pedido"
          hitSlop={8}
        >
          <Ionicons name="close" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <View style={styles.infoCard}>
        <DetailRow label="Cliente" value={order.customer.name} />
        <DetailRow label="E-mail" value={order.customer.email || '—'} />
        <DetailRow label="Evento" value={order.event.title} />
        <DetailRow label="Data da compra" value={formatDate(order.createdAt)} />
        <DetailRow label="Pagamento" value={paymentMethodLabel(order.paymentMethod)} />
        <DetailRow label="Referência" value={order.paymentReference ?? '—'} isLast />
      </View>

      <View style={styles.itemsSection}>
        <Text style={styles.sectionHeading}>Itens do pedido</Text>
        <View style={styles.itemsCard}>
          {order.items.map((item, idx) => (
            <View
              key={`${item.sectorId}-${item.seatId ?? 'ga'}-${idx}`}
              style={[styles.itemRow, idx > 0 && styles.rowDivider]}
            >
              <Text style={styles.itemLabel}>
                {`${item.sectorName}${item.seatId ? ` · Assento ${item.seatId}` : ''} · ${item.quantity}x`}
              </Text>
              <Text style={styles.itemPrice}>
                {formatCurrency(item.unitPriceCents * item.quantity)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.totalBar}>
        <Text style={styles.totalLabel}>Valor total</Text>
        <Text style={styles.totalValue}>{formatCurrency(order.totalCents)}</Text>
      </View>
    </BottomSheet>
  );
}

function DetailRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !isLast && styles.rowDivider]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.primary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  detailRow: {
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemsSection: {
    gap: spacing.sm,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  itemsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  itemRow: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  itemLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  itemPrice: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '700',
  },
  totalBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.dark,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  totalLabel: {
    color: 'rgba(248, 250, 252, 0.8)',
    fontSize: 14,
    fontWeight: '600',
  },
  totalValue: {
    color: colors.primaryText,
    fontSize: 18,
    fontWeight: '800',
  },
});
