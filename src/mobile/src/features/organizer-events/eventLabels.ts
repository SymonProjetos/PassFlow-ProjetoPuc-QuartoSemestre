import type { EventSummary } from '@/services/events';

export function eventTypeLabel(event: EventSummary): string {
  if (event.kind === 'seated') return 'Lugar marcado';
  return event.sectors.length > 1 ? 'Múltiplos setores' : 'Setor único';
}

export function eventStatusLabel(event: EventSummary): string {
  switch (event.status) {
    case 'draft': return 'Rascunho';
    case 'published': return 'Publicado';
    case 'finished': return 'Encerrado';
    case 'cancelled': return 'Cancelado';
    default: return 'Status indisponível';
  }
}

export function eventPriceRange(event: EventSummary): [number, number] | null {
  const prices = event.sectors.flatMap(sector => {
    const variations = sector.ticketBatches?.flatMap(batch => batch.variations.map(variation => variation.priceCents)) ?? [];
    return variations.length ? variations : [sector.priceCents];
  }).filter(price => Number.isFinite(price) && price >= 0);
  return prices.length ? [Math.min(...prices), Math.max(...prices)] : null;
}
