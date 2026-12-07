import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import type { ElementRef } from 'react';
import { InlineCalendar } from './InlineCalendar';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { EventModeFilter } from './catalog.helpers';

export interface EventFiltersValue {
  city: string;
  fromText: string;
  toText: string;
  mode: EventModeFilter;
}

const MODE_OPTIONS: {
  value: EventModeFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Todos' },
  { value: 'sectored', label: 'Múltiplos Setores' },
  { value: 'seated', label: 'Lugar Marcado' },
  { value: 'single', label: 'Setor Único' },
];

function applyDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function brDateToIsoInput(brDate: string): string {
  const parts = brDate.split('/');
  if (parts.length !== 3 || parts[2].length !== 4) return '';
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function isoInputToBrDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return '';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

interface EventFiltersModalProps {
  visible: boolean;
  value: EventFiltersValue;
  availableCities: string[];
  onClose: () => void;
  onOpenCitySelector: () => void;
  onApply: (next: EventFiltersValue) => void;
  onClear: () => void;
}

/** Bottom sheet "Card Filtros" com suporte a calendário Web e digitação nativa. */
export function EventFiltersModal({
  visible,
  value,
  onClose,
  onOpenCitySelector,
  onApply,
  onClear,
}: EventFiltersModalProps) {
  const [city, setCity] = useState(value.city);
  const [dateText, setDateText] = useState(value.fromText);
  const [mode, setMode] = useState<EventModeFilter>(value.mode);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const textInputRef = useRef<ElementRef<typeof TextInput>>(null);
  const webDateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (visible) {
      setCity(value.city);
      setDateText(value.fromText);
      setMode(value.mode);
    }
  }, [visible, value]);

  function handleClear() {
    setCity('');
    setDateText('');
    setMode('all');
    onClear();
  }

  function handleApply() {
    onApply({
      city: city.trim(),
      fromText: dateText.trim(),
      toText: dateText.trim(),
      mode,
    });
  }

  function handleDateContainerPress() {
    if (Platform.OS === 'web' && webDateInputRef.current) {
      if (typeof webDateInputRef.current.showPicker === 'function') {
        try {
          webDateInputRef.current.showPicker();
          return;
        } catch {
          // fallback para focus
        }
      }
      webDateInputRef.current.focus();
      webDateInputRef.current.click?.();
      return;
    }
    textInputRef.current?.focus();
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <Pressable onPress={onClose} style={styles.backdrop}>
        <Pressable onPress={() => {}} style={styles.sheet}>
          {/* Barra / Handle superior (#CBD5E1) */}
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          {/* Título alinhado à esquerda */}
          <View style={styles.header}>
            <Text style={styles.title}>Filtros</Text>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
                {/* CIDADE */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>CIDADE</Text>
                  <Pressable
                    onPress={() => {
                      onClose();
                      setTimeout(onOpenCitySelector, 150);
                    }}
                    accessibilityRole="button"
                    style={styles.inputContainer}
                  >
                    <Ionicons color="rgba(0, 46, 98, 0.7)" name="location-outline" size={18} />
                    
                    <View style={styles.valueWrapper}>
                      <Text
                        numberOfLines={1}
                        style={[styles.selectorText, city.trim() ? styles.selectorTextFilled : null]}
                      >
                        {city.trim() || 'Selecione uma cidade'}
                      </Text>
                    </View>

                    <Ionicons color="#94A3B8" name="chevron-down" size={14} />
                  </Pressable>
                </View>

              {/* DATA */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>DATA</Text>
                <Pressable
                  onPress={() => setCalendarOpen((prev) => !prev)}
                  accessibilityRole="button"
                  style={styles.inputContainer}
                >
                  <Ionicons color="rgba(0, 46, 98, 0.7)" name="calendar-outline" size={18} />

                  <View style={styles.valueWrapper}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.selectorText,
                        dateText.trim() ? styles.selectorTextFilled : null,
                      ]}
                    >
                      {dateText.trim() || 'dd/mm/aaaa'}
                    </Text>
                  </View>

                  {dateText.length > 0 ? (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        setDateText('');
                      }}
                      hitSlop={8}
                    >
                      <Ionicons color="#94A3B8" name="close-circle" size={16} />
                    </Pressable>
                  ) : (
                    <Ionicons
                      color="#94A3B8"
                      name={calendarOpen ? 'chevron-up' : 'chevron-down'}
                      size={14}
                    />
                  )}
                </Pressable>

                {calendarOpen && (
                  <InlineCalendar
                    value={dateText}
                    onChange={(selected) => {
                      setDateText(selected);
                      setCalendarOpen(false);
                    }}
                  />
                )}
              </View>

            {/* TIPO DE SETOR */}
            <View style={styles.sectorSection}>
              <Text style={styles.sectorLabel}>TIPO DE SETOR</Text>
              <View style={styles.grid}>
                {MODE_OPTIONS.map((option) => {
                  const selected = mode === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setMode(option.value)}
                      accessibilityRole="button"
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

            {/* Botões Limpar e Aplicar */}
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
    paddingBottom: 24,
    maxHeight: '85%',
  },
  handleWrap: {
    width: '100%',
    paddingTop: 10,
    paddingBottom: 10,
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
    paddingTop: 10,
    paddingBottom: 15,
    justifyContent: 'center',
  },
  title: {
    color: '#002E62',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
    letterSpacing: 0.09,
  },
  body: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 20,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 15,
    letterSpacing: 0.5,
  },
  inputContainer: {
    height: 52,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    position: 'relative',
  },
  webDateWrapper: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    position: 'relative',
  },
valueWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  selectorText: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  selectorTextFilled: {
    color: '#002E62',
    fontWeight: '600',
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#002E62',
    paddingVertical: 4,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  sectorSection: {
    paddingTop: 4,
    gap: 10,
  },
  sectorLabel: {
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
    letterSpacing: 0.2,
  },
  gridButtonTextUnselected: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontWeight: '500',
  },
  buttonsRow: {
    paddingTop: 8,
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
    lineHeight: 20.5,
    letterSpacing: 0.15,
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
    lineHeight: 20.5,
    letterSpacing: 0.15,
  },
});