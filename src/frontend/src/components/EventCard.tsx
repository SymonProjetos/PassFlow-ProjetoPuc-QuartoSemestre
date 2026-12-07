'use client';

import { useRouter } from 'next/navigation';
import type { Event } from '@/utils/types/event.type';
import styles from './EventCard.module.css';

type EventCardEvent = Event & {
  id?: string;
  _id?: string;
  slug?: string;
  name?: string;
  date?: string | Date;
  location?: string;
  price?: number;
  minPrice?: number;
};

export interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const router = useRouter();
  const cardEvent = event as EventCardEvent;
  const eventId = cardEvent.id ?? cardEvent._id ?? cardEvent.slug;

  const eventName = cardEvent.name || event.title || 'Evento sem título';
  const eventDate = cardEvent.date ? new Date(cardEvent.date) : new Date();
  const eventLocation = cardEvent.location || event.city || 'Local a definir';

  const rawPrice = cardEvent.price ?? cardEvent.minPrice ?? 0;
  const priceInReais = rawPrice > 1000 && rawPrice % 1 === 0 ? rawPrice / 100 : rawPrice;
  const formattedPrice = priceInReais.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formattedDate = eventDate.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleOpenEvent = () => {
    if (!eventId) return;
    router.push(`/events/${encodeURIComponent(String(eventId))}`);
  };

  return (
    <article
      className={styles.card}
      onClick={handleOpenEvent}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpenEvent();
        }
      }}
    >
      <div className={styles.imagePlaceholder}>
        {event.imageUrl ? (
          <img src={event.imageUrl} alt={eventName} className={styles.image} />
        ) : (
          <i className="bi bi-image" aria-hidden="true" />
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.badges}>
          <span className={styles.badgePista}>PISTA</span>
        </div>

        <h3 className={styles.title}>{eventName}</h3>

        <div className={styles.infoRow}>
          <i className="bi bi-calendar-event" aria-hidden="true" />
          <span>{formattedDate}</span>
        </div>

        <div className={styles.infoRow}>
          <i className="bi bi-geo-alt" aria-hidden="true" />
          <span>{eventLocation}</span>
        </div>

        <p className={styles.price}>
          A partir de <strong>R$ {formattedPrice}</strong>
        </p>
      </div>
    </article>
  );
}

export default EventCard;