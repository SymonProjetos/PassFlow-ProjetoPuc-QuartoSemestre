import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/features/commerce/format';
import type { InventoryAvailability } from '@/services/commerce';
import type { EventSeat, EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';

const MAX_SEATS = 4;

interface SeatEntry {
  sectorId: string;
  sectorName: string;
  priceCents: number;
  seat: EventSeat;
  rowLabel: string;
  displayNumber: string;
  taken: boolean;
}

interface SeatMapModalProps {
  visible: boolean;
  event: EventSummary;
  availability: InventoryAvailability | null;
  selectedSeats: Record<string, string[]>;
  onToggleSeat: (sectorId: string, seatCode: string) => void;
  onClose: () => void;
}

/** Modal de seleção no mapa de assentos (RF-108). */
export function SeatMapModal({
  visible,
  event,
  availability,
  selectedSeats,
  onToggleSeat,
  onClose,
}: SeatMapModalProps) {
  const takenSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of availability?.takenSeats ?? []) {
      set.add(`${item.sectorId}::${item.seatCode}`);
    }
    return set;
  }, [availability]);

  const { rows, hasAccessible } = useMemo(() => {
    const rowMap = new Map<string, SeatEntry[]>();
    let foundAccessible = false;

    for (const sector of event.sectors) {
      for (const seat of sector.seats ?? []) {
        if (seat.accessible) foundAccessible = true;
        const rowMatch = /^([A-Za-z]+)/.exec(seat.code);
        const rowLabel = (seat.row ?? rowMatch?.[1] ?? 'S').toUpperCase();
        const numMatch = /(\d+)$/.exec(seat.code);
        const displayNumber = seat.number !== undefined ? String(seat.number) : (numMatch?.[1] ?? seat.code);
        const taken = seat.available === false || takenSet.has(`${sector.id}::${seat.code}`);

        const existing = rowMap.get(rowLabel) ?? [];
        existing.push({
          sectorId: sector.id,
          sectorName: sector.name,
          priceCents: sector.priceCents,
          seat,
          rowLabel,
          displayNumber,
          taken,
        });
        rowMap.set(rowLabel, existing);
      }
    }

    return {
      rows: Array.from(rowMap.entries()),
      hasAccessible: foundAccessible,
    };
  }, [event.sectors, takenSet]);

  const totalSelected = useMemo(
    () => Object.values(selectedSeats).reduce((acc, list) => acc + list.length, 0),
    [selectedSeats],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>Selecione seus assentos</Text>
              <Text style={styles.subtitle}>Máximo de {MAX_SEATS} assentos por pessoa.</Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Fechar mapa de assentos"
              style={styles.closeButton}
            >
              <Ionicons name="close" size={20} color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.priceBanner}>
            {event.sectors.map((sector) => (
              <Text key={sector.id} style={styles.priceInfo}>
                {sector.name}: <Text style={styles.priceBold}>{formatCurrency(sector.priceCents)}</Text>
              </Text>
            ))}
          </View>

          <View style={styles.stageBar}>
            <Text style={styles.stageText}>PALCO</Text>
          </View>

          <ScrollView contentContainerStyle={styles.gridWrap} showsVerticalScrollIndicator={false}>
            {rows.length === 0 ? (
              <Text style={styles.emptyText}>Nenhum assento cadastrado para este evento.</Text>
            ) : (
              rows.map(([rowLabel, entries]) => {
                const splitIndex = entries.length > 5 ? Math.ceil(entries.length / 2) : entries.length;
                const leftSeats = entries.slice(0, splitIndex);
                const rightSeats = entries.slice(splitIndex);

                return (
                  <View key={rowLabel} style={styles.seatRow}>
                    <Text style={styles.rowLabel}>{rowLabel}</Text>
                    <View style={styles.rowGroups}>
                      <View style={styles.seatGroup}>
                        {leftSeats.map((entry) => {
                          const isSelected = (selectedSeats[entry.sectorId] ?? []).includes(
                            entry.seat.code,
                          );
                          return (
                            <SeatButton
                              key={`${entry.sectorId}-${entry.seat.code}`}
                              entry={entry}
                              selected={isSelected}
                              disabled={entry.taken || (!isSelected && totalSelected >= MAX_SEATS)}
                              onPress={() => onToggleSeat(entry.sectorId, entry.seat.code)}
                            />
                          );
                        })}
                      </View>
                      {rightSeats.length > 0 ? (
                        <View style={styles.seatGroup}>
                          {rightSeats.map((entry) => {
                            const isSelected = (selectedSeats[entry.sectorId] ?? []).includes(
                              entry.seat.code,
                            );
                            return (
                              <SeatButton
                                key={`${entry.sectorId}-${entry.seat.code}`}
                                entry={entry}
                                selected={isSelected}
                                disabled={entry.taken || (!isSelected && totalSelected >= MAX_SEATS)}
                                onPress={() => onToggleSeat(entry.sectorId, entry.seat.code)}
                              />
                            );
                          })}
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.rowLabel}>{rowLabel}</Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendFree]} />
              <Text style={styles.legendText}>Livre</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendTaken]} />
              <Text style={styles.legendText}>Indisponível</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendSelected]} />
              <Text style={styles.legendText}>Selecionado</Text>
            </View>
            {hasAccessible ? (
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.legendAccessible]} />
                <Text style={styles.legendText}>Acessível (PcD)</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.footer}>
            <Text style={styles.selectedCount}>
              {totalSelected} / {MAX_SEATS} Selecionados
            </Text>
            <View style={styles.confirmWrap}>
              <Button label="Confirmar" variant="accent" onPress={onClose} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function SeatButton({
  entry,
  selected,
  disabled,
  onPress,
}: {
  entry: SeatEntry;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const accessible = Boolean(entry.seat.accessible);
  const label = `Assento ${entry.seat.code}${accessible ? ', acessível PcD' : ''}${
    entry.taken ? ', indisponível' : selected ? ', selecionado' : ''
  }`;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: selected && !entry.taken }}
      style={[
        styles.seat,
        accessible && !entry.taken && styles.seatAccessible,
        entry.taken && styles.seatTaken,
        selected && !entry.taken && styles.seatSelected,
      ]}
    >
      <Text
        style={[
          styles.seatText,
          entry.taken && styles.seatTakenText,
          selected && !entry.taken && styles.seatSelectedText,
        ]}
      >
        {entry.displayNumber}
      </Text>
      {accessible ? (
        <View style={styles.pcdTag}>
          <Text style={styles.pcdText}>PcD</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm + 4,
    paddingBottom: spacing.lg,
    maxHeight: '85%',
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
  },
  priceInfo: {
    color: colors.primary,
    fontSize: 12,
  },
  priceBold: {
    fontWeight: '800',
  },
  stageBar: {
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  stageText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  gridWrap: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textMuted,
    paddingVertical: spacing.lg,
  },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  rowLabel: {
    width: 16,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  rowGroups: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  seatGroup: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  seat: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatAccessible: {
    borderColor: colors.primaryStrong,
    borderStyle: 'dashed',
  },
  seatTaken: {
    backgroundColor: '#e5e7eb',
    borderColor: '#d1d5db',
  },
  seatSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentStrong,
    borderStyle: 'solid',
  },
  seatText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  seatTakenText: {
    color: '#6b7280',
  },
  seatSelectedText: {
    color: colors.primary,
    fontWeight: '800',
  },
  pcdTag: {
    position: 'absolute',
    bottom: -4,
    right: -3,
    backgroundColor: colors.primary,
    borderRadius: 4,
    paddingHorizontal: 2,
  },
  pcdText: {
    color: colors.primaryText,
    fontSize: 7,
    fontWeight: '800',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  legendFree: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  legendTaken: {
    backgroundColor: '#e5e7eb',
    borderColor: '#d1d5db',
  },
  legendSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentStrong,
  },
  legendAccessible: {
    backgroundColor: colors.surface,
    borderColor: colors.primaryStrong,
    borderStyle: 'dashed',
  },
  legendText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  selectedCount: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  confirmWrap: {
    minWidth: 150,
  },
});
