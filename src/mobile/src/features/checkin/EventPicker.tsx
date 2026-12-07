import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '@/services/api';
import { EventSummary, listPublishedEvents } from '@/services/events';
import { colors, radius, spacing } from '@/theme';

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Antes de ler ingressos, o operador escolhe em qual evento está trabalhando.
 * Assim o backend recusa ingresso de outro evento (motivo `wrong_event`).
 * Lista os eventos publicados de hoje em diante.
 */
export function EventPicker({ onSelect }: { onSelect(event: EventSummary): void }) {
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setEvents(null);
    try {
      setEvents(await listPublishedEvents(startOfToday()));
    } catch (e) {
      setError(
        e instanceof ApiError && e.isNetworkError
          ? 'Sem conexão com o servidor.'
          : 'Não foi possível carregar os eventos.',
      );
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{error}</Text>
        <Pressable onPress={load} style={styles.retry} accessibilityRole="button">
          <Text style={styles.retryText}>Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }

  if (!events) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={events}
      keyExtractor={(event) => event.id}
      contentContainerStyle={styles.list}
      onRefresh={load}
      refreshing={false}
      ListEmptyComponent={
        <Text style={styles.message}>Nenhum evento publicado de hoje em diante.</Text>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onSelect(item)}
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          accessibilityRole="button"
          accessibilityLabel={`Validar entradas de ${item.title}`}
        >
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.cardText}>{formatDate(item.startsAt)}</Text>
          <Text style={styles.cardText}>
            {item.venue.name} · {item.venue.city}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  message: { color: colors.textMuted, fontSize: 16, textAlign: 'center', marginTop: spacing.lg },
  retry: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
  },
  retryText: { color: colors.primaryText, fontWeight: '700' },
  list: { padding: spacing.md, gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 72,
  },
  cardPressed: { opacity: 0.7 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  cardText: { fontSize: 14, color: colors.textMuted },
});
