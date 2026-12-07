import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCurrency, formatShortDate } from '@/features/commerce/format';
import { resolveEventImageUrl, type EventSummary } from '@/services/events';
import { colors, radius, spacing } from '@/theme';
import { formatEventLocation, getEventModeLabel, getStartingPriceCents } from './catalog.helpers';

interface EventCardProps {
  event: EventSummary;
  variant?: 'featured' | 'list';
  highlightUrgency?: boolean;
  onPress: (event: EventSummary) => void;
}

/** Card de evento exibido na vitrine pública (Home / RF-107). */
export function EventCard({
  event,
  variant = 'list',
  highlightUrgency = false,
  onPress,
}: EventCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = resolveEventImageUrl(event.imageUrl);
  const showImage = Boolean(imageUri) && !imageFailed;

  const startingPrice = getStartingPriceCents(event);
  const modeLabel = getEventModeLabel(event).toUpperCase();
  const isFeatured = variant === 'featured';

  return (
    <Pressable
      onPress={() => onPress(event)}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${formatShortDate(event.startsAt)}, ${formatEventLocation(event.venue)}`}
      style={({ pressed }) => [
        styles.card,
        isFeatured ? styles.featuredCard : styles.listCard,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.cover, isFeatured ? styles.featuredCover : styles.listCover]}>
        {showImage ? (
          <Image
            source={{ uri: imageUri! }}
            style={styles.coverImage}
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Ionicons name="image-outline" size={isFeatured ? 32 : 42} color={colors.placeholder} />
        )}

        {highlightUrgency ? (
          <View style={styles.urgencyBadge}>
            <Ionicons name="flame" size={12} color={colors.primaryText} />
            <Text style={styles.urgencyText}>Esgotando</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.badgesRow}>
          <View style={styles.modePill}>
            <Text style={styles.modeText}>{modeLabel}</Text>
          </View>
        </View>

        <Text
          style={[styles.title, isFeatured ? styles.featuredTitle : styles.listTitle]}
          numberOfLines={2}
        >
          {event.title}
        </Text>

        <View style={styles.metaGroup}>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {formatShortDate(event.startsAt)}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {formatEventLocation(event.venue)}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.footer}>
          {startingPrice === 0 ? (
            <>
              <Text style={styles.priceCaption}>Entrada</Text>
              <Text style={[styles.priceValue, !isFeatured && styles.listPriceValue]}>Gratuito</Text>
            </>
          ) : startingPrice !== null ? (
            <>
              <Text style={styles.priceCaption}>A partir de</Text>
              <Text style={[styles.priceValue, !isFeatured && styles.listPriceValue]}>
                {formatCurrency(startingPrice)}
              </Text>
            </>
          ) : (
            <Text style={styles.priceCaption}>Consulte ingressos</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
    gap: spacing.sm,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  featuredCard: {
    width: 215,
  },
  listCard: {
    width: '100%',
  },
  pressed: {
    opacity: 0.9,
  },
  cover: {
    width: '100%',
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  featuredCover: {
    height: 100,
  },
  listCover: {
    height: 144,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  urgencyBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.urgency,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  urgencyText: {
    color: colors.primaryText,
    fontSize: 11,
    fontWeight: '800',
  },
  body: {
    gap: 6,
    paddingHorizontal: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  modePill: {
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  modeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  title: {
    color: colors.primary,
    fontWeight: '800',
  },
  featuredTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  listTitle: {
    fontSize: 18,
    lineHeight: 24,
  },
  metaGroup: {
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 13,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  priceCaption: {
    color: colors.textMuted,
    fontSize: 13,
  },
  priceValue: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  listPriceValue: {
    fontSize: 16,
  },
});
