import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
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

interface CityOption {
  name: string;
  state: string;
}

const DEFAULT_CITIES: CityOption[] = [
  { name: 'Belo Horizonte', state: 'Minas Gerais' },
  { name: 'Rio de Janeiro', state: 'Rio de Janeiro' },
  { name: 'São Paulo', state: 'São Paulo' },
  { name: 'Curitiba', state: 'Paraná' },
  { name: 'Porto Alegre', state: 'Rio Grande do Sul' },
  { name: 'Salvador', state: 'Bahia' },
  { name: 'Brasília', state: 'Distrito Federal' },
  { name: 'Recife', state: 'Pernambuco' },
];

const STATE_BY_CITY: Record<string, string> = {
  'belo horizonte': 'Minas Gerais',
  'rio de janeiro': 'Rio de Janeiro',
  'são paulo': 'São Paulo',
  curitiba: 'Paraná',
  'porto alegre': 'Rio Grande do Sul',
  salvador: 'Bahia',
  brasília: 'Distrito Federal',
  recife: 'Pernambuco',
  florianópolis: 'Santa Catarina',
};

interface CitySelectorModalProps {
  visible: boolean;
  selectedCity: string;
  availableCities: string[];
  onClose: () => void;
  onSelectCity: (city: string) => void;
}

/** Bottom sheet "Card Onde" fiel ao protótipo (RF-107). */
export function CitySelectorModal({
  visible,
  selectedCity,
  availableCities,
  onClose,
  onSelectCity,
}: CitySelectorModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  const citiesList = useMemo(() => {
    const map = new Map<string, CityOption>();

    for (const raw of availableCities) {
      const clean = raw.split(',')[0].trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: clean,
          state: STATE_BY_CITY[key] ?? 'Brasil',
        });
      }
    }

    for (const item of DEFAULT_CITIES) {
      const key = item.name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, item);
      }
    }

    const all = Array.from(map.values());
    const term = query.trim().toLowerCase();
    if (!term) return all;

    return all.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        item.state.toLowerCase().includes(term),
    );
  }, [availableCities, query]);

  function handleSelect(cityValue: string) {
    onSelectCity(cityValue);
    onClose();
  }

  const isAllSelected = !selectedCity.trim();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          {/* Handle superior (#CBD5E1) */}
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          {/* Título centralizado "Onde?" */}
          <View style={styles.header}>
            <Text style={styles.title}>Onde?</Text>
          </View>

          {/* Input de busca */}
          <View style={styles.searchWrapper}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color="#002E62" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar cidade ou estado"
                placeholderTextColor="rgba(0, 46, 98, 0.65)"
                style={styles.searchInput}
                returnKeyType="search"
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color="rgba(0, 46, 98, 0.5)" />
                </Pressable>
              ) : null}
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Bloco Superior: Localização atual + Divisor + Todas as Cidades */}
            <View style={styles.topGroup}>
              <Pressable
                onPress={() => handleSelect('Belo Horizonte')}
                accessibilityRole="button"
                style={styles.locationRow}
              >
                <View style={styles.locationIconCircle}>
                  <Ionicons name="navigate" size={17} color="#002E62" />
                </View>
                <View style={styles.rowTexts}>
                  <Text style={styles.primaryRowTitle}>Usar minha localização atual</Text>
                  <Text style={styles.secondaryRowSubtitle}>
                    Encontre experiências perto de você
                  </Text>
                </View>
              </Pressable>

              <View style={styles.horizontalDivider} />

              <Pressable
                onPress={() => handleSelect('')}
                accessibilityRole="button"
                style={isAllSelected ? styles.selectedHighlightCard : styles.unselectedRow}
              >
                <View style={styles.rowLeft}>
                  <View
                    style={
                      isAllSelected ? styles.selectedIconCircle : styles.unselectedIconCircle
                    }
                  >
                    <Ionicons
                      name={isAllSelected ? 'earth' : 'earth-outline'}
                      size={18}
                      color={isAllSelected ? '#A5C63A' : 'rgba(0, 46, 98, 0.7)'}
                    />
                  </View>
                  <View style={styles.rowTexts}>
                    <Text style={styles.primaryRowTitle}>Todas as Cidades</Text>
                    <Text style={styles.secondaryRowSubtitle}>
                      Exibir eventos em todo o Brasil
                    </Text>
                  </View>
                </View>

                {isAllSelected ? (
                  <View style={styles.checkBadge}>
                    <Ionicons name="checkmark" size={13} color="#002E62" />
                  </View>
                ) : null}
              </Pressable>
            </View>

            {/* Lista de cidades */}
            <View style={styles.citiesGroup}>
              {citiesList.map((cityItem) => {
                const isSelected =
                  selectedCity.trim().toLowerCase() === cityItem.name.toLowerCase();

                return (
                  <Pressable
                    key={cityItem.name}
                    onPress={() => handleSelect(cityItem.name)}
                    accessibilityRole="button"
                    style={isSelected ? styles.selectedHighlightCard : styles.unselectedRow}
                  >
                    <View style={styles.rowLeft}>
                      <View
                        style={
                          isSelected ? styles.selectedIconCircle : styles.unselectedIconCircle
                        }
                      >
                        <Ionicons
                          name={isSelected ? 'location' : 'location-outline'}
                          size={18}
                          color={isSelected ? '#A5C63A' : 'rgba(0, 46, 98, 0.7)'}
                        />
                      </View>
                      <View style={styles.rowTexts}>
                        <Text style={styles.primaryRowTitle}>{cityItem.name}</Text>
                        <Text style={styles.secondaryRowSubtitle}>{cityItem.state}</Text>
                      </View>
                    </View>

                    {isSelected ? (
                      <View style={styles.checkBadge}>
                        <Ionicons name="checkmark" size={13} color="#002E62" />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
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
    paddingBottom: 28,
    maxHeight: '86%',
  },
  handleWrap: {
    width: '100%',
    paddingTop: 10,
    paddingBottom: 8,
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
  },
  title: {
    color: '#002E62',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  searchBox: {
    height: 43,
    paddingHorizontal: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#002E62',
    paddingVertical: 4,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  scrollContent: {
    padding: 20,
    gap: 12,
  },
  topGroup: {
    gap: 14,
  },
  locationRow: {
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  locationIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#A5C63A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTexts: {
    flex: 1,
  },
  primaryRowTitle: {
    color: '#002E62',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  secondaryRowSubtitle: {
    color: 'rgba(0, 46, 98, 0.65)',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 17,
  },
  horizontalDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    width: '100%',
  },
  selectedHighlightCard: {
    padding: 11,
    backgroundColor: '#ECFCCB',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#D9F99D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unselectedRow: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  selectedIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#002E62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unselectedIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#65A30D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  citiesGroup: {
    gap: 12,
  },
});