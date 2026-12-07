import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/features/commerce/format';
import { getEventDashboard } from '@/services/dashboard';
import { listMyEvents, resolveEventImageUrl, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { eventStatusLabel, eventTypeLabel } from './eventLabels';

type Filter = 'Todos' | 'Ativos' | 'Encerrados';
export default function OrganizerEventsScreen() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [filter, setFilter] = useState<Filter>('Todos');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sales, setSales] = useState<Record<string, number | null>>({});
  const requestRef = useRef(0);
  const supported = user?.role === 'organizer' || user?.role === 'org_admin' || user?.role === 'gate_operator';
  const canViewSales = user?.role === 'organizer' || user?.role === 'org_admin';
  const load = useCallback(async () => {
    if (!supported) { setLoading(false); return; }
    const requestId = ++requestRef.current;
    setLoading(true); setError('');
    try {
      const result = await listMyEvents();
      if (requestId !== requestRef.current) return;
      setEvents(result);
      setSales({});
      if (!canViewSales) {
        setSales(Object.fromEntries(result.map(event => [event.id, null])));
      }
      for (let i = 0; canViewSales && i < result.length; i += 5) {
        const batch = result.slice(i, i + 5);
        const totals = await Promise.all(batch.map(async event => {
          try {
            const dashboard = await getEventDashboard(event.id);
            if (!Array.isArray(dashboard.sales)) return null;
            return dashboard.sales.reduce((sum, sector) => sum + sector.sold, 0);
          } catch { return null; }
        }));
        if (requestId !== requestRef.current) return;
        setSales(current => ({ ...current, ...Object.fromEntries(batch.map((event, index) => [event.id, totals[index]])) }));
      }
    }
    catch { setError('Não foi possível carregar seus eventos. Tente novamente.'); }
    finally { if (requestId === requestRef.current) setLoading(false); }
  }, [supported, canViewSales]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => events.filter(event => {
    const match = event.title.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR'));
    return match && (filter === 'Todos' || (filter === 'Ativos' ? event.status === 'published' : event.status === 'finished' || event.status === 'cancelled'));
  }), [events, filter, query]);
  return <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
    <ScrollView contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} />}>
      <View style={s.header}><Text style={s.title}>Eventos</Text></View>
      {!supported ? <Text style={s.muted}>A lista de eventos vinculados ao operador ainda não está disponível.</Text> : <>
        <TextInput style={s.search} value={query} onChangeText={setQuery} placeholder="Buscar evento" placeholderTextColor={colors.placeholder} accessibilityLabel="Buscar evento" />
        <View style={s.row}>{(['Todos', 'Ativos', 'Encerrados'] as Filter[]).map(item => <Pressable key={item} onPress={() => setFilter(item)} accessibilityRole="button" accessibilityState={{ selected: filter === item }} style={[s.chip, filter === item && s.chipSelected]}><Text style={filter === item ? s.chipSelectedText : s.chipText}>{item}</Text></Pressable>)}</View>
        {loading && events.length === 0 ? <ActivityIndicator color={colors.primary} /> : error ? <><Text style={s.muted}>{error}</Text><Button label="Tentar novamente" variant="outline" onPress={() => void load()} /></> : filtered.length === 0 ? <Text style={s.muted}>Nenhum evento encontrado.</Text> : filtered.map(event => {
          const image = resolveEventImageUrl(event.imageUrl);
          const sold = sales[event.id];
          return <View key={event.id} style={s.card}>
            <View style={s.image}>{image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Ionicons name="image" size={34} color="#94a3b8" />}</View>
            <View style={s.body}><View style={s.badgeRow}><Text style={s.badge}>{eventStatusLabel(event)}</Text><Text style={s.typeBadge}>{eventTypeLabel(event)}</Text></View><Text style={s.name}>{event.title}</Text><Text style={s.muted}>{formatDate(event.startsAt)}</Text><Text style={s.muted}>{[event.venue.city, event.venue.state].filter(Boolean).join(', ')}</Text>
              <View style={s.sales}><Text style={s.muted}>{sold === undefined ? 'Carregando vendas...' : sold === null ? 'Vendas indisponíveis' : `Ingressos vendidos: ${sold.toLocaleString('pt-BR')} / ${event.sectors.reduce((total, sector) => total + sector.capacity, 0).toLocaleString('pt-BR')}`}</Text></View>
              <View style={s.row}><Button label="Ver detalhes" variant="outline" style={s.action} onPress={() => router.push(`/gestao-eventos/${encodeURIComponent(event.id)}` as Href)} />{event.status === 'published' && <Button label="Acessar portaria" variant="accent" style={s.action} onPress={() => router.push({ pathname: '/portaria/scanner', params: { eventId: event.id, title: event.title } })} />}</View>
            </View></View>;
        })}
      </>}
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.md, gap: spacing.md }, header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md }, title: { fontSize: 24, fontWeight: '800', color: colors.primary }, search: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, color: colors.text }, row: { flexDirection: 'row', gap: spacing.sm }, chip: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 10, alignItems: 'center' }, chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary }, chipText: { color: colors.textMuted }, chipSelectedText: { color: colors.primaryText, fontWeight: '700' }, card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }, image: { height: 140, backgroundColor: colors.surfaceTint, alignItems: 'center', justifyContent: 'center' }, body: { padding: spacing.md, gap: spacing.sm }, badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm }, badge: { color: colors.primary, fontWeight: '700', fontSize: 12 }, typeBadge: { color: colors.primary, backgroundColor: colors.surfaceTint, fontWeight: '700', fontSize: 11, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden' }, sales: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }, name: { color: colors.primary, fontSize: 17, fontWeight: '800' }, muted: { color: colors.textMuted, lineHeight: 20 }, action: { flex: 1, paddingHorizontal: 4 },
});