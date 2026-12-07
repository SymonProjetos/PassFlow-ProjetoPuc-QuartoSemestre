import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { paymentMethodLabel, type SalesStatusFilter } from './sales.helpers';

export interface SalesFiltersValue {
  status: SalesStatusFilter;
  paymentMethod: string;
}

const STATUS_OPTIONS: { value: SalesStatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'paid', label: 'Pago' },
  { value: 'pending_payment', label: 'Aguardando' },
  { value: 'cancelled', label: 'Cancelado' },
  { value: 'refunded', label: 'Reembolsado' },
];

interface SalesFiltersModalProps {
  visible: boolean;
  value: SalesFiltersValue;
  paymentMethods: string[];
  onClose: () => void;
  onApply: (next: SalesFiltersValue) => void;
  onClear: () => void;
}

/** Bottom sheet de filtros de pedidos da tela de vendas. */
export function SalesFiltersModal({
  visible,
  value,
  paymentMethods,
  onClose,
  onApply,
  onClear,
}: SalesFiltersModalProps) {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<SalesStatusFilter>(value.status);
  const [paymentMethod, setPaymentMethod] = useState<string>(value.paymentMethod);

  useEffect(() => {
    if (visible) {
      setStatus(value.status);
      setPaymentMethod(value.paymentMethod);
    }
  }, [visible, value]);

  function handleClear() {
    setStatus('all');
    setPaymentMethod('all');
    onClear();
  }

  function handleApply() {
    onApply({ status, paymentMethod });
  }

  const paymentOptions = [
    { value: 'all', label: 'Todos' },
    ...paymentMethods.map((method) => ({
      value: method,
      label: paymentMethodLabel(method),
    })),
  ];

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={visible}
      statusBarTranslucent
    >
      <Pressable onPress={onClose} style={styles.backdrop} accessibilityLabel="Fechar filtros">
        <Pressable
          onPress={() => {}}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
        >
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Filtros</Text>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Fechar filtros"
              hitSlop={8}
            >
              <Ionicons name="close" size={20} color={colors.primary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>STATUS</Text>
              <View style={styles.grid}>
                {STATUS_OPTIONS.map((option) => {
                  const selected = status === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setStatus(option.value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.gridButton,
                        selected ? styles.gridButtonSelected : styles.gridButtonUnselected,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.gridButtonText,
                          selected
                            ? styles.gridButtonTextSelected
                            : styles.gridButtonTextUnselected,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>FORMA DE PAGAMENTO</Text>
              <View style={styles.grid}>
                {paymentOptions.map((option) => {
                  const selected = paymentMethod === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setPaymentMethod(option.value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.gridButton,
                        selected ? styles.gridButtonSelected : styles.gridButtonUnselected,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.gridButtonText,
                          selected
                            ? styles.gridButtonTextSelected
                            : styles.gridButtonTextUnselected,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.buttonsRow}>
              <Pressable accessibilityRole="button" onPress={handleClear} style={styles.clearButton}>
                <Text style={styles.clearButtonText}>Limpar</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={handleApply} style={styles.applyButton}>
                <Text style={styles.applyButtonText}>Aplicar</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 20, 45, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '85%',
  },
  handleWrap: {
    width: '100%',
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: '#002E62',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 20,
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    color: 'rgba(0, 46, 98, 0.70)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    lineHeight: 16.5,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridButton: {
    width: '48.5%',
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  gridButtonSelected: {
    backgroundColor: '#002E62',
  },
  gridButtonUnselected: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  gridButtonText: {
    fontSize: 13,
    lineHeight: 19,
  },
  gridButtonTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  gridButtonTextUnselected: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontWeight: '500',
  },
  buttonsRow: {
    paddingTop: 4,
    flexDirection: 'row',
    gap: 12,
  },
  clearButton: {
    flex: 1,
    height: 45,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '700',
  },
  applyButton: {
    flex: 1,
    height: 45,
    backgroundColor: '#A5C63A',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    color: '#002E62',
    fontSize: 14,
    fontWeight: '700',
  },
});
