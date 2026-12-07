const TIME_ZONE = 'America/Sao_Paulo';

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});

const hourFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});

/** Formata data ISO UTC ou Date para "dd/mm/aaaa, hh:mm" no fuso America/Sao_Paulo. */
export function formatDate(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '-';
  return dateTimeFormatter.format(date);
}

/** Formata horário UTC da série temporal para "hh:mm" no fuso America/Sao_Paulo. */
export function formatHour(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return hourFormatter.format(date);
}

