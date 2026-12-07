import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { searchEvents, type EventListQuery, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { messageFromError } from '@/utils/validation';
import {
  EVENT_CATEGORIES,
  filterEventsClientSide,
  getStartOfTodaySaoPauloIso,
  getUserInitial,
  isCatalogEventActive,
  parseFilterDateToIso,
  type EventCategoryOption,
} from './catalog.helpers';
import { CitySelectorModal } from './CitySelectorModal';
import { EventCard } from './EventCard';
import { EventFiltersModal, type EventFiltersValue } from './EventFiltersModal';
import { NotificationsModal, type NotificationItem } from './NotificationsModal';

const PAGE_SIZE = 20;
const DEBOUNCE_MS = 350;

const INITIAL_FILTERS: EventFiltersValue = {
  city: '',
  fromText: '',
  toText: '',
  mode: 'all',
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: '1',
    title: 'Lote promocional aberto!',
    body: 'Novos ingressos disponíveis para os principais shows da temporada.',
    time: 'Agora mesmo',
    unread: true,
  },
  {
    id: '2',
    title: 'Bem-vindo ao PassFlow',
    body: 'Explore eventos na sua cidade e acompanhe seus ingressos na aba Carteira.',
    time: 'Hoje',
    unread: true,
  },
];

/** Vitrine pública / Home de eventos do comprador e visitante (RF-107). */
export default function EventsCatalogScreen() {
  const { user } = useAuth();

  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<EventCategoryOption>('Todos');
  const [filters, setFilters] = useState<EventFiltersValue>(INITIAL_FILTERS);

  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [rawEvents, setRawEvents] = useState<EventSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications],
  );

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.city.trim()) count += 1;
    if (filters.fromText.trim() || filters.toText.trim()) count += 1;
    if (filters.mode !== 'all') count += 1;
    return count;
  }, [filters]);

  const hasActiveCriteria = useMemo(
    () => Boolean(debouncedSearch.trim()) || category !== 'Todos' || activeFiltersCount > 0,
    [activeFiltersCount, category, debouncedSearch],
  );

  const buildQuery = useCallback(
      (targetPage: number, qOverride?: string): EventListQuery => {
        const qValue = (qOverride ?? debouncedSearch).trim();

        const mapaCategorias: Record<string, string> = {
          Shows: 'show',
          Teatros: 'teatro',
          Festivais: 'festival',
          Cinemas: 'cinema',
        };

        const selectedCategory =
          category !== 'Todos' && category !== 'Gratuitos'
            ? (mapaCategorias[category] ?? category.toLowerCase())
            : undefined;

        const minFrom = getStartOfTodaySaoPauloIso();
        const userFrom = parseFilterDateToIso(filters.fromText, false);
        const effectiveFrom =
          userFrom && new Date(userFrom).getTime() > new Date(minFrom).getTime()
            ? userFrom
            : minFrom;

        return {
          q: qValue || undefined,
          category: selectedCategory,
          city: filters.city.trim() || undefined,
          from: effectiveFrom,
          to: parseFilterDateToIso(filters.toText, true),
          page: targetPage,
          limit: PAGE_SIZE,
        };
      },
      [category, debouncedSearch, filters.city, filters.fromText, filters.toText],
    );

  const fetchCatalog = useCallback(
    async (
      targetPage: number,
      mode: 'initial' | 'refresh' | 'more',
      qOverride?: string,
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const currentRequestId = ++requestIdRef.current;

      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      if (mode !== 'more') setError(null);

      try {
        const result = await searchEvents(buildQuery(targetPage, qOverride), controller.signal);
        if (currentRequestId !== requestIdRef.current) return;

        setTotal(result.total);
        setPage(result.page);
        setRawEvents((prev) =>
          targetPage === 1 ? result.items : [...prev, ...result.items],
        );
      } catch (e) {
        if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;
        setError(messageFromError(e, 'Não foi possível carregar os eventos.'));
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [buildQuery],
  );

  useEffect(() => {
    void fetchCatalog(1, 'initial');
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchCatalog]);

  function handleSearchChange(text: string) {
    setSearchText(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(text.trim());
    }, DEBOUNCE_MS);
  }

  function handleImmediateSearch() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const trimmed = searchText.trim();
    if (trimmed !== debouncedSearch) {
      setDebouncedSearch(trimmed);
    } else {
      void fetchCatalog(1, 'initial', trimmed);
    }
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function clearAllFilters() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setSearchText('');
    setDebouncedSearch('');
    setCategory('Todos');
    setFilters(INITIAL_FILTERS);
    setFiltersOpen(false);
  }

  const visibleEvents = useMemo(
    () =>
      filterEventsClientSide(rawEvents, {
        freeOnly: category === 'Gratuitos',
        mode: filters.mode,
      }),
    [category, filters.mode, rawEvents],
  );

  const featuredEvents = useMemo(() => {
    if (hasActiveCriteria || visibleEvents.length <= 2) return [];
    return visibleEvents.slice(0, 2);
  }, [hasActiveCriteria, visibleEvents]);

  const listEvents = useMemo(() => {
    if (featuredEvents.length === 0) return visibleEvents;
    return visibleEvents.slice(featuredEvents.length);
  }, [featuredEvents.length, visibleEvents]);

  const availableCities = useMemo(() => {
    const cities = rawEvents
      .filter((event) => isCatalogEventActive(event))
      .map((event) => event.venue?.city?.trim())
      .filter((city): city is string => Boolean(city));
    return [...new Set(cities)];
  }, [rawEvents]);

  function openEvent(event: EventSummary) {
    router.push({ pathname: '/eventos/[id]', params: { id: event.id } });
  }

  function loadMore() {
    if (loading || loadingMore || refreshing || rawEvents.length >= total) return;
    void fetchCatalog(page + 1, 'more');
  }

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.topBar}>
        <Logo size="small" />
        <View style={styles.topActions}>
          {user ? (
            <>
              <Pressable
                onPress={() => setNotificationsOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Notificações"
                style={styles.iconPillButton}
              >
                <Ionicons name="notifications-outline" size={18} color={colors.primary} />
                {unreadNotificationsCount > 0 ? <View style={styles.notificationDot} /> : null}
              </Pressable>
              <Pressable
                onPress={() => router.push('/minha-conta')}
                accessibilityRole="button"
                accessibilityLabel={`Perfil de ${user.name}`}
                style={styles.profilePill}
              >
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>{getUserInitial(user.name)}</Text>
                </View>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user.name.trim().split(' ')[0]}
                </Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => router.push('/login')}
              accessibilityRole="button"
              style={styles.loginPill}
            >
              <Ionicons name="person-circle-outline" size={18} color={colors.primary} />
              <Text style={styles.profileName}>Entrar</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.cityRow}>
        <Pressable
          onPress={() => setCityModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Selecionar cidade"
          style={styles.cityPill}
        >
          <Ionicons name="location-outline" size={16} color={colors.primary} />
          <Text style={styles.cityText}>{filters.city.trim() || 'Todas as Cidades'}</Text>
          <Ionicons name="chevron-down" size={15} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.primary} />
          <TextInput
            value={searchText}
            onChangeText={handleSearchChange}
            placeholder="Buscar eventos, shows ou artistas..."
            placeholderTextColor={colors.placeholder}
            returnKeyType="search"
            onSubmitEditing={handleImmediateSearch}
            spellCheck={false}
            autoCorrect={false}
            accessibilityLabel="Buscar eventos"
            style={styles.searchInput}
          />
        {searchText.length > 0 ? (
          <Pressable
            onPress={() => {
              setSearchText('');
              setDebouncedSearch('');
            }}
            hitSlop={8}
            accessibilityLabel="Limpar busca"
          >
            <Ionicons name="close-circle" size={17} color={colors.textMuted} />
          </Pressable>
        ) : null}
        <View style={styles.searchDivider} />
        <Pressable
          onPress={() => setFiltersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Filtros"
          style={styles.filterButton}
        >
          <Ionicons name="options-outline" size={16} color={colors.primary} />
          <Text style={styles.filterText}>
            {activeFiltersCount > 0 ? `Filtros (${activeFiltersCount})` : 'Filtros'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesRow}
      >
        {EVENT_CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <Pressable
              key={item}
              onPress={() => setCategory(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.categoryChip, active && styles.categoryChipActive]}
            >
              <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.errorBox}>
          <Alert variant="error">{error}</Alert>
          <Button
            label="Tentar novamente"
            variant="outline"
            onPress={() => void fetchCatalog(1, 'initial')}
          />
        </View>
      ) : null}

      {featuredEvents.length > 0 ? (
        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Em Destaque</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredCarousel}
          >
            {featuredEvents.map((event, index) => (
              <EventCard
                key={event.id}
                event={event}
                variant="featured"
                highlightUrgency={index === 0}
                onPress={openEvent}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {listEvents.length > 0 ? (
        <Text style={styles.sectionTitle}>
          {hasActiveCriteria ? 'Eventos encontrados' : 'Outros Eventos'}
        </Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        data={listEvents}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.listItemWrap}>
            <EventCard event={item} variant="list" onPress={openEvent} />
          </View>
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : !error ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-clear-outline" size={36} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Nenhum evento encontrado</Text>
              <Text style={styles.emptySubtitle}>
                Tente buscar por outro termo ou remova os filtros aplicados.
              </Text>
              {hasActiveCriteria ? (
                <Button label="Limpar filtros" variant="outline" onPress={clearAllFilters} />
              ) : null}
            </View>
          ) : undefined
        }
        ListFooterComponent={
          rawEvents.length < total && !loading ? (
            <View style={styles.footerWrap}>
              <Button
                label={loadingMore ? 'Carregando...' : 'Carregar mais'}
                variant="outline"
                onPress={loadMore}
                loading={loadingMore}
              />
            </View>
          ) : (
            <View style={styles.bottomSpacer} />
          )
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchCatalog(1, 'refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      <CitySelectorModal
        visible={cityModalOpen}
        selectedCity={filters.city}
        availableCities={availableCities}
        onClose={() => setCityModalOpen(false)}
        onSelectCity={(selected) =>
          setFilters((prev) => ({ ...prev, city: selected }))
        }
      />

      <EventFiltersModal
        visible={filtersOpen}
        value={filters}
        availableCities={availableCities}
        onClose={() => setFiltersOpen(false)}
        onOpenCitySelector={() => setCityModalOpen(true)}
        onApply={(next) => {
          setFilters(next);
          setFiltersOpen(false);
        }}
        onClear={clearAllFilters}
      />

      <NotificationsModal
        visible={notificationsOpen}
        items={notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerBlock: {
    paddingTop: spacing.sm,
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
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
  loginPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: 7,
    paddingHorizontal: spacing.md,
    flexShrink: 0,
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
  cityRow: {
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  cityText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  searchBar: {
    marginHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    gap: spacing.xs + 2,
  },
searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    paddingVertical: 6,
    minWidth: 80,
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      } as any,
    }),
  },
  searchDivider: {
    width: 1,
    height: 18,
    backgroundColor: colors.border,
    marginHorizontal: 2,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 6,
  },
  filterText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  categoriesRow: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  categoryChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: colors.primaryText,
    fontWeight: '700',
  },
  errorBox: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  featuredSection: {
    gap: spacing.sm + 2,
  },
  sectionTitle: {
    paddingHorizontal: spacing.md,
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  featuredCarousel: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm + 4,
    paddingBottom: spacing.xs,
  },
  listItemWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  centerBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyBox: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xs,
  },
  footerWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  bottomSpacer: {
    height: spacing.lg,
  },
});