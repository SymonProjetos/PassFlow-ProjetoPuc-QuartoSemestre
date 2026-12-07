'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { api } from '@/lib/axios';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import { EVENT_FIELD_LIMITS, EventStatus } from '@/utils/types/event.type';
import styles from './EventWizard.module.css';

type Kind = 'sectored' | 'multiple' | 'seated';
type Seat = { code: string; row?: string; number?: number; accessible?: boolean; available?: boolean };
type TicketVariation = { name: string; priceCents: number; priceInput: string; maxQty?: number };
type TicketBatch = { name: string; totalQty: number; variations: TicketVariation[] };
type Sector = { name: string; capacity: number; priceCents: number; seats: Seat[]; ticketBatches: TicketBatch[] };
type EventDraft = { id: string };
type CepResult = { cep: string; address: string; city: string; state: string };
type EditableEvent = {
  id: string;
  status: EventStatus;
  title: string;
  description?: string;
  category: string;
  kind: 'sectored' | 'seated';
  startsAt: string;
  endsAt?: string;
  imageUrl?: string;
  venue: { name: string; address?: string; number?: string; complement?: string; state?: string; cep?: string; city: string };
  sectors: Array<{
    name: string;
    capacity: number;
    priceCents: number;
    seats?: Seat[];
    ticketBatches?: Array<{ name: string; totalQty: number; variations: Array<{ name: string; priceCents: number; maxQty?: number }> }>;
  }>;
};

const EVENT_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const EVENT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface EventWizardProps {
  eventId?: string;
}

function toLocalDateInput(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toLocalTimeInput(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function parseSeatRows(value: string): string[] | null {
  const input = value.trim().toUpperCase();
  const range = /^([A-Z])\s*-\s*([A-Z])$/.exec(input);
  if (range) {
    const first = range[1].charCodeAt(0), last = range[2].charCodeAt(0);
    return first <= last ? Array.from({ length: last - first + 1 }, (_, i) => String.fromCharCode(first + i)) : null;
  }
  const rows = input.split(',').map(row => row.trim());
  return rows.length <= 26 && rows.every(row => /^[A-Z]{1,8}$/.test(row)) && new Set(rows).size === rows.length ? rows : null;
}

function seatRowLabel(seat: Seat): string {
  return seat.row || seat.code.match(/^[A-Za-z]+/)?.[0] || 'Outros';
}

function parsePriceCents(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

function defaultTicketBatch(capacity: number): TicketBatch[] {
  return [{ name: 'Lote 1', totalQty: capacity, variations: [{ name: 'Inteira', priceCents: 0, priceInput: '0.00' }] }];
}

function PublicationSuccessDialog({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const eventUrl = `${window.location.origin}/events/${encodeURIComponent(eventId)}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => { if (typeof dialog.close === 'function' && dialog.open) dialog.close(); };
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(eventUrl);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.publicationDialog} aria-labelledby="publication-title" aria-describedby="publication-description" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className={styles.publicationIcon} aria-hidden="true"><i className="bi bi-check-lg" /></div>
      <h2 id="publication-title">Evento publicado!</h2>
      <p id="publication-description">Seu evento foi publicado com sucesso e está disponível no catálogo.</p>
      <Button type="button" onClick={() => void copyLink()} autoFocus>Copiar o link do evento</Button>
      {copyStatus === 'copied' && <p className={styles.copyStatus} role="status">Link copiado!</p>}
      {copyStatus === 'error' && <p className={styles.copyStatus} role="status">Não foi possível copiar. Selecione e copie o link: <a href={eventUrl}>{eventUrl}</a></p>}
      <Link className={styles.publicationReturn} href={AppRoutes.PANEL_EVENTS}>Voltar ao painel</Link>
    </dialog>
  );
}

export function EventWizard({ eventId }: EventWizardProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [loadingEvent, setLoadingEvent] = useState(Boolean(eventId));
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [publishedEventId, setPublishedEventId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);
  const [category, setCategory] = useState('show');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [kind, setKind] = useState<Kind>('sectored');
  const [cep, setCep] = useState('');
  const [lookingUpCep, setLookingUpCep] = useState(false);
  const [venue, setVenue] = useState({ name: '', address: '', number: '', complement: '', state: '', city: '' });
  const [sectors, setSectors] = useState<Sector[]>([{ name: 'Pista', capacity: 100, priceCents: 0, seats: [], ticketBatches: defaultTicketBatch(100) }]);

  const imagePreview = localImagePreview ?? (imageUrl ? api.getUri({ url: imageUrl }) : null);

  useEffect(() => {
    if (!imageFile) {
      setLocalImagePreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(imageFile);
    setLocalImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    setLoadingEvent(true);
    api.get<EditableEvent>(`${RoutesApi.EVENTS}/${encodeURIComponent(eventId)}`).then(({ data: event }) => {
        if (!active) return;
        if (event.status !== EventStatus.DRAFT) {
          setError('Somente eventos em rascunho podem ser editados por esta tela.');
          return;
        }
        setDraft({ id: event.id });
        setTitle(event.title);
        setDescription(event.description ?? '');
        setImageUrl(event.imageUrl);
        setCategory(event.category);
        setStartDate(toLocalDateInput(event.startsAt));
        setStartTime(toLocalTimeInput(event.startsAt));
        setEndDate(toLocalDateInput(event.endsAt));
        setEndTime(toLocalTimeInput(event.endsAt));
        setKind(event.kind === 'seated' ? 'seated' : event.sectors.length > 1 ? 'multiple' : 'sectored');
        setVenue({
          name: event.venue.name,
          address: event.venue.address ?? '',
          number: event.venue.number ?? '',
          complement: event.venue.complement ?? '',
          state: event.venue.state ?? '',
          city: event.venue.city,
        });
        setCep(event.venue.cep ? event.venue.cep.replace(/^(\d{5})(\d{3})$/, '$1-$2') : '');
        setSectors(event.sectors.map((sector) => ({
          name: sector.name,
          capacity: sector.capacity,
          priceCents: sector.priceCents,
          seats: sector.seats ?? [],
          ticketBatches: sector.ticketBatches?.length
            ? sector.ticketBatches.map((batch) => ({
                name: batch.name,
                totalQty: batch.totalQty,
                variations: batch.variations.map((variation) => ({
                  ...variation,
                  priceInput: (variation.priceCents / 100).toFixed(2),
                })),
              }))
            : defaultTicketBatch(sector.capacity),
        })));
    }).catch((cause: unknown) => {
        if (active) setError(getRequestErrorMessage(cause, 'Não foi possível carregar os dados do evento.'));
      })
      .finally(() => {
        if (active) setLoadingEvent(false);
      });
    return () => { active = false; };
  }, [eventId]);

  const [seatRows, setSeatRows] = useState(10);
  const [seatPrefix, setSeatPrefix] = useState('A');

  function updateSector(index: number, patch: Partial<Sector>) {
    setSectors((current) => current.map((sector, i) => i === index ? { ...sector, ...patch } : sector));
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (!EVENT_IMAGE_TYPES.includes(file.type)) {
      setError('Escolha uma imagem JPEG, PNG ou WebP.');
      event.currentTarget.value = '';
      return;
    }
    if (file.size > EVENT_IMAGE_MAX_BYTES) {
      setError('A imagem deve ter no máximo 2 MB.');
      event.currentTarget.value = '';
      return;
    }
    setError(null);
    setImageFile(file);
  }

  function updateKind(nextKind: Kind) {
    if (kind === nextKind) return;
    setKind(nextKind);
    if (nextKind === 'multiple') {
      setSectors([
        { name: 'Pista VIP', capacity: 500, priceCents: 0, seats: [], ticketBatches: defaultTicketBatch(500) },
        { name: 'Camarote', capacity: 200, priceCents: 0, seats: [], ticketBatches: defaultTicketBatch(200) },
      ]);
      return;
    }
    if (nextKind === 'seated') {
      const defaultCapacity = 0;
      setSectors([
        { name: 'Plateia Principal', capacity: defaultCapacity, priceCents: 0, seats: [], ticketBatches: defaultTicketBatch(defaultCapacity) }
      ]);
      return;
    }
    // sectored (Setor único)
    setSectors([
      { name: 'Pista', capacity: 100, priceCents: 0, seats: [], ticketBatches: defaultTicketBatch(100) }
    ]);
  }

  function addSeatRow(index: number) {
    const rows = parseSeatRows(seatPrefix);
    if (!rows || !Number.isInteger(seatRows) || seatRows < 1 || seatRows > 100) {
      setError('Informe fileiras válidas (ex.: A, B, C ou A-D) e entre 1 e 100 assentos por fileira.'); return;
    }
    const existing = new Set(sectors.flatMap(s => s.seats.map(seat => seat.code.trim().toUpperCase())));
    const additions = rows.flatMap(row => Array.from({ length: seatRows }, (_, i) => ({ code: `${row}${i + 1}`, row, number: i + 1, accessible: false, available: true })));
    if (additions.some(s => existing.has(s.code))) { setError('Já existe um assento com esse código. Escolha outra fileira.'); return; }
    setError(null);
    setSectors(current => current.map((sector, i) => {
      if (i !== index) return sector;
      const seats = [...sector.seats, ...additions];
      return { ...sector, seats, capacity: seats.length, ticketBatches: sector.ticketBatches.map((batch, j) => j === 0 && sector.ticketBatches.length === 1 && batch.totalQty === sector.capacity ? { ...batch, totalQty: seats.length } : batch) };
    }));
  }

  function removeSeatRow(index: number, row: string) {
    if (!window.confirm(`Remover a fileira ${row} e todos os seus assentos?`)) return;
    setSectors(current => current.map((sector, i) => {
      if (i !== index) return sector;
      const seats = sector.seats.filter(seat => seatRowLabel(seat) !== row);
      return { ...sector, seats, capacity: seats.length, ticketBatches: sector.ticketBatches.map((batch, j) => j === 0 && sector.ticketBatches.length === 1 && batch.totalQty === sector.capacity ? { ...batch, totalQty: seats.length } : batch) };
    }));
  }

  function removeSeat(index: number, code: string) {
    setSectors(current => current.map((sector, i) => {
      if (i !== index) return sector;
      const seats = sector.seats.filter(s => s.code !== code);
      return { ...sector, seats, capacity: seats.length, ticketBatches: sector.ticketBatches.map((batch, j) => j === 0 && sector.ticketBatches.length === 1 && batch.totalQty === sector.capacity ? { ...batch, totalQty: seats.length } : batch) };
    }));
  }

  function updateSeatMap(index: number, text: string) {
    const seats = text.split('\n').map((code) => code.trim().slice(0, EVENT_FIELD_LIMITS.seatCode)).filter(Boolean).map((code) => ({ code }));
    setSectors((current) => current.map((sector, i) => i === index ? {
      ...sector,
      seats,
      capacity: Math.max(1, seats.length),
      ticketBatches: sector.ticketBatches.length ? sector.ticketBatches : defaultTicketBatch(Math.max(1, seats.length)),
    } : sector));
  }

  function updateCapacity(index: number, capacity: number) {
    setSectors((current) => current.map((sector, i) => {
      if (i !== index) return sector;
      const normalizedCapacity = Math.max(1, capacity || 1);
      if (kind !== 'seated') return {
        ...sector,
        capacity: normalizedCapacity,
        ticketBatches: sector.ticketBatches.length ? sector.ticketBatches : defaultTicketBatch(normalizedCapacity),
      };
      const seats = sector.seats.slice(0, normalizedCapacity);
      while (seats.length < normalizedCapacity) seats.push({ code: `A${seats.length + 1}` });
      const ticketBatches = sector.ticketBatches.length ? sector.ticketBatches : defaultTicketBatch(normalizedCapacity);
      return { ...sector, capacity: normalizedCapacity, seats, ticketBatches };
    }));
  }

  function updateBatch(sectorIndex: number, batchIndex: number, patch: Partial<TicketBatch>) {
    setSectors((current) => current.map((sector, i) => i === sectorIndex ? {
      ...sector,
      ticketBatches: sector.ticketBatches.map((batch, j) => j === batchIndex ? { ...batch, ...patch } : batch),
    } : sector));
  }

  function updateVariation(sectorIndex: number, batchIndex: number, variationIndex: number, patch: Partial<TicketVariation>) {
    setSectors((current) => current.map((sector, i) => i === sectorIndex ? {
      ...sector,
      ticketBatches: sector.ticketBatches.map((batch, j) => j === batchIndex ? {
        ...batch,
        variations: batch.variations.map((variation, k) => k === variationIndex ? { ...variation, ...patch } : variation),
      } : batch),
    } : sector));
  }

  function addBatch(sectorIndex: number) {
    const sector = sectors[sectorIndex];
    const remaining = sector.capacity - sector.ticketBatches.reduce((total, batch) => total + batch.totalQty, 0);
    if (remaining < 1) {
      setError('Os lotes já ocupam toda a capacidade do setor. Aumente a capacidade ou reduza a quantidade de um lote.');
      return;
    }
    setSectors((current) => current.map((sector, i) => i === sectorIndex ? {
      ...sector,
      ticketBatches: [...sector.ticketBatches, {
        ...defaultTicketBatch(remaining)[0],
        name: `Lote ${sector.ticketBatches.length + 1}`,
      }],
    } : sector));
  }

  function removeBatch(sectorIndex: number, batchIndex: number) {
    setSectors((current) => current.map((sector, i) => i === sectorIndex ? {
      ...sector,
      ticketBatches: sector.ticketBatches.filter((_, j) => j !== batchIndex),
    } : sector));
  }

  function removeVariation(sectorIndex: number, batchIndex: number, variationIndex: number) {
    setSectors((current) => current.map((sector, i) => i === sectorIndex ? {
      ...sector,
      ticketBatches: sector.ticketBatches.map((batch, j) => j === batchIndex ? {
        ...batch,
        variations: batch.variations.filter((_, k) => k !== variationIndex),
      } : batch),
    } : sector));
  }

  async function lookupCep() {
    setError(null);
    const normalizedCep = cep.replace(/\D/g, '');
    if (normalizedCep.length !== 8) {
      setError('Informe um CEP válido com oito números.');
      return;
    }
    setLookingUpCep(true);
    try {
      const { data } = await api.get<CepResult>(`${RoutesApi.CEP_LOOKUP}/${normalizedCep}`);
      setVenue((current) => ({ ...current, address: data.address || current.address, city: data.city || current.city, state: data.state || current.state }));
      setCep(data.cep.replace(/^(\d{5})(\d{3})$/, '$1-$2'));
    } catch (cause) {
      setError(getRequestErrorMessage(cause, 'Não foi possível consultar o CEP.'));
    } finally {
      setLookingUpCep(false);
    }
  }

  function validateEvent(): boolean {
    if (!title.trim() || !startDate || !startTime || !venue.name.trim() || !venue.city.trim()) return false;
    if (endDate !== '' && endTime === '' || endDate === '' && endTime !== '') return false;
    if (endDate && endTime && new Date(`${endDate}T${endTime}`) <= new Date(`${startDate}T${startTime}`)) return false;
    const seatCodes = sectors.flatMap(sector => sector.seats.map(seat => seat.code.trim().toUpperCase()));
    if (kind === 'seated' && new Set(seatCodes).size !== seatCodes.length) return false;
    if (sectors.some((sector) => !sector.name.trim() || sector.capacity < 1 || sector.priceCents < 0 || (kind === 'seated' && (sector.seats.length !== sector.capacity || new Set(sector.seats.map(({ code }) => code.trim().toLocaleUpperCase())).size !== sector.seats.length)) || sector.ticketBatches.some((batch) => !batch.name.trim() || batch.totalQty < 1 || !batch.variations.length || batch.variations.some((variation) => !variation.name.trim() || parsePriceCents(variation.priceInput) === null || (variation.maxQty !== undefined && (!Number.isInteger(variation.maxQty) || variation.maxQty < 1))) || batch.variations.reduce((total, variation) => total + (variation.maxQty ?? 0), 0) > batch.totalQty))) return false;
    if (sectors.some((sector) => sector.ticketBatches.reduce((total, batch) => total + batch.totalQty, 0) > sector.capacity)) return false;
    return true;
  }

  function dateError(): string | null {
    if (!!endDate !== !!endTime) return 'Informe a data e a hora de término ou deixe ambas em branco.';
    if (startDate && startTime && endDate && endTime && new Date(`${endDate}T${endTime}`) <= new Date(`${startDate}T${startTime}`)) return 'A data e hora de término devem ser posteriores ao início do evento.';
    return null;
  }

  async function saveDraft() {
    const startsAt = new Date(`${startDate}T${startTime}`).toISOString();
    const endsAt = endDate && endTime ? new Date(`${endDate}T${endTime}`).toISOString() : undefined;
    const eventDetails = {
      title: title.trim(), description: description.trim() || undefined,
      venue: {
        name: venue.name.trim(),
        address: venue.address.trim() || undefined,
        number: venue.number.trim() || undefined,
        complement: venue.complement.trim() || undefined,
        state: venue.state || undefined,
        cep: cep.replace(/\D/g, '') || undefined,
        city: venue.city.trim(),
      },
      category: category || 'evento',
      startsAt,
      endsAt,
      kind: kind === 'multiple' ? 'sectored' : kind,
    };
    const sectorDetails = sectors.map(({ name, capacity, priceCents, seats, ticketBatches }) => {
      const persistedBatches = ticketBatches.map((batch) => ({
        name: batch.name,
        totalQty: batch.totalQty,
        variations: batch.variations.map(({ name: variationName, priceCents: storedPrice, priceInput, maxQty }) => ({
          name: variationName,
          priceCents: parsePriceCents(priceInput) ?? storedPrice,
          ...(maxQty !== undefined ? { maxQty } : {}),
        })),
      }));
      return {
        name,
        capacity: Number(capacity),
        priceCents: persistedBatches[0]?.variations[0]?.priceCents ?? Number(priceCents),
        ...(kind === 'seated' ? { seats } : {}),
        ticketBatches: persistedBatches,
      };
    });
    const payload = { ...eventDetails, sectors: sectorDetails };
    let saved: EventDraft;
    if (draft) {
      await api.patch(`${RoutesApi.EVENTS}/${draft.id}`, payload);
      saved = draft;
    } else {
      const { data } = await api.post<EventDraft>(RoutesApi.EVENTS, payload);
      saved = data;
      setDraft(data);
    }

    if (imageFile) {
      const imageForm = new FormData();
      imageForm.append('image', imageFile);
      const { data } = await api.put<{ imageUrl: string }>(`${RoutesApi.EVENTS}/${saved.id}/image`, imageForm);
      setImageUrl(data.imageUrl);
      setImageFile(null);
    }
    return saved;
  }

  async function handleSaveDraft(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!validateEvent()) { setError(dateError() ?? 'Revise os campos obrigatórios, datas, capacidades e quantidades dos lotes. Cada lugar marcado precisa ter um código único.'); return; }
    setSaving(true);
    try {
      await saveDraft();
      setSuccess(eventId ? 'Alterações do evento atualizadas.' : 'Rascunho do evento salvo.');
    }
    catch (cause) { setError(getRequestErrorMessage(cause, 'Não foi possível salvar o rascunho.')); }
    finally { setSaving(false); }
  }

  async function handlePublish() {
    setError(null);
    setSuccess(null);
    if (!validateEvent()) { setError(dateError() ?? 'Revise os campos obrigatórios, datas, capacidades e quantidades dos lotes antes de publicar.'); return; }
    setSaving(true);
    try { const saved = await saveDraft(); await api.post(`${RoutesApi.EVENTS}/${saved.id}/publish`); setPublishedEventId(saved.id); }
    catch (cause) { setError(getRequestErrorMessage(cause, 'Não foi possível publicar o evento.')); }
    finally { setSaving(false); }
  }

  const totalCapacity = sectors.reduce((acc, s) => acc + s.capacity, 0);
  const reviewDate = startDate ? new Date(`${startDate}T12:00:00`) : null;
  const formattedDate = reviewDate && !Number.isNaN(reviewDate.getTime())
    ? reviewDate.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Data não informada';
  const reviewAddress = [
    [venue.address, venue.number].filter(Boolean).join(', '),
    venue.complement,
    [venue.city, venue.state].filter(Boolean).join(' - '),
  ].filter(Boolean).join(' · ');

  if (loadingEvent) {
    return <main className={styles.page}><p className={styles.hint}>Carregando dados do evento...</p></main>;
  }

  if (eventId && !draft) {
    return (
      <main className={styles.page}>
        <Alert variant="error">{error ?? 'Não foi possível editar este evento.'}</Alert>
        <Link href={`${AppRoutes.PANEL}/${eventId}`} className={styles.back}>Voltar aos indicadores</Link>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><h1>{eventId ? 'Atualizar evento' : 'Criar Novo Evento'}</h1><p>{eventId ? 'Altere os dados do rascunho ou publique quando estiver pronto.' : 'Configure as informações principais e a estrutura do seu evento.'}</p></div>
      </header>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}
      <form noValidate onSubmit={handleSaveDraft}>
        
        {/* Bloco 1: Informações básicas */}
        <details className={styles.card} open>
          <summary className={styles.sectionSummary}><h2><span>1</span> Informações básicas</h2><span className={styles.chevron} aria-hidden="true">⌄</span></summary>
          <Field label="Nome do Evento" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={EVENT_FIELD_LIMITS.title} placeholder="Ex.: Festival de Verão 2027" />
          <div className={styles.counter}>{title.length}/{EVENT_FIELD_LIMITS.title}</div>
          <div className={styles.dateGrid}>
            <div className={styles.dateTimeGroup}>
              <label className={styles.label}>Data e Hora de Início</label>
              <div className={`${styles.dateTimeInputs} ${!startDate ? styles.emptyDateTime : ''} ${!startTime ? styles.emptyTime : ''}`}>
                <Field aria-label="Data de início" label="" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required/>
                <Field aria-label="Hora de início" label="" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required/>
              </div>
            </div>
            <div className={styles.dateTimeGroup}>
              <label className={styles.label}>Data e Hora de Fim</label>
              <div className={`${styles.dateTimeInputs} ${!endDate ? styles.emptyDateTime : ''} ${!endTime ? styles.emptyTime : ''}`}>
                <Field aria-label="Data de fim" label="" type="date" min={startDate || undefined} value={endDate} onChange={(e) => setEndDate(e.target.value)}/>
                <Field aria-label="Hora de fim" label="" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}/>
              </div>
            </div>
          </div>
          <div className={styles.description}>
            <label className={styles.label} htmlFor="description">Descrição</label>
            <textarea id="description" maxLength={EVENT_FIELD_LIMITS.description} value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Descreva brevemente o seu evento para os participantes..." />
            <div className={styles.counter}>{description.length.toLocaleString('pt-BR')}/{EVENT_FIELD_LIMITS.description.toLocaleString('pt-BR')}</div>
          </div>
          <div className={styles.imageField}>
            <label className={styles.label} htmlFor="eventImage">Imagem do evento</label>
            <div className={styles.imagePicker}>
              <input
                id="eventImage"
                className={styles.imageInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                aria-describedby="eventImageHint"
              />
              <label className={styles.imagePickerButton} htmlFor="eventImage">Escolher imagem</label>
              <span className={styles.imageFileName}>
                {imageFile?.name ?? (imageUrl ? 'Imagem atual salva' : 'Nenhum arquivo selecionado')}
              </span>
            </div>
            <p id="eventImageHint" className={styles.hint}>JPEG, PNG ou WebP, até 2 MB.</p>
            {imagePreview ? <img className={styles.imagePreview} src={imagePreview} alt="Prévia da imagem do evento" /> : null}
          </div>
        </details>

        {/* Bloco 2: Localização e endereço */}
        <details className={styles.card} open>
          <summary className={styles.sectionSummary}><h2><span>2</span> Localização e endereço</h2><span className={styles.chevron} aria-hidden="true">⌄</span></summary>
          <Field label="Nome do Espaço" value={venue.name} onChange={(e) => setVenue({ ...venue, name: e.target.value })} required maxLength={EVENT_FIELD_LIMITS.venueName} placeholder="Ex.: Teatro Municipal, Parque da Cidade..."/>
          <div className={styles.addressRow}>
            <div className={styles.cepField}>
              <Field label="CEP" value={cep} maxLength={EVENT_FIELD_LIMITS.venueCep} onChange={(e) => setCep(e.target.value.replace(/[^\d-]/g, '').slice(0, 9))} placeholder="00000-000" inputMode="numeric"/>
              <button className={styles.cepButton} type="button" onClick={() => void lookupCep()} disabled={lookingUpCep}>{lookingUpCep ? 'BUSCANDO' : 'BUSCAR'}</button>
            </div>
            <Field label="Endereço" value={venue.address} maxLength={EVENT_FIELD_LIMITS.address} onChange={(e) => setVenue({ ...venue, address: e.target.value })} placeholder="Ex.: Avenida Paulista"/>
            <Field label="Número" value={venue.number} maxLength={EVENT_FIELD_LIMITS.venueNumber} onChange={(e) => setVenue({ ...venue, number: e.target.value })} placeholder="Ex.: 1000"/>
          </div>
          <div className={styles.locationGrid}>
            <Field label="Complemento" value={venue.complement} maxLength={EVENT_FIELD_LIMITS.venueComplement} onChange={(e) => setVenue({ ...venue, complement: e.target.value })} placeholder="Ex.: Bloco B, Piso 2"/>
            <Field label="Estado" type="select" value={venue.state} onChange={(e: ChangeEvent<HTMLSelectElement>) => setVenue({ ...venue, state: e.target.value })}>
              <option value="">Selecione</option>
              {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map((uf) => <option key={uf} value={uf}>{uf}</option>)}
            </Field>
            <Field label="Cidade" value={venue.city} maxLength={EVENT_FIELD_LIMITS.city} onChange={(e) => setVenue({ ...venue, city: e.target.value })} required placeholder="Selecione"/>
          </div>
        </details>

        {/* Bloco 3: Estrutura do espaço e setores */}
        <details className={styles.card} open>
          <summary className={styles.sectionSummary}><h2><span>3</span> Estrutura do espaço e setores</h2><span className={styles.chevron} aria-hidden="true">⌄</span></summary>
          
          <div className={styles.kindCardsGrid} role="radiogroup" aria-label="Estrutura do evento">
            <button type="button" role="radio" aria-checked={kind === 'sectored'}
              className={`${styles.kindCard} ${kind === 'sectored' ? styles.kindCardSelected : ''}`}
              onClick={() => updateKind('sectored')}>
              <span className={styles.kindCardHeader}><strong>Setor Único</strong><span className={styles.radioMark} aria-hidden="true" /></span>
              <span>Admissão geral, sem divisões físicas.<br/>Ex: Pista Geral.</span>
            </button>
            <button type="button" role="radio" aria-checked={kind === 'multiple'}
              className={`${styles.kindCard} ${kind === 'multiple' ? styles.kindCardSelected : ''}`}
              onClick={() => updateKind('multiple')}>
              <span className={styles.kindCardHeader}><strong>Múltiplos Setores</strong><span className={styles.radioMark} aria-hidden="true" /></span>
              <span>Áreas com capacidades distintas.<br/>Ex: Pista, VIP, Camarote.</span>
            </button>
            <button type="button" role="radio" aria-checked={kind === 'seated'}
              className={`${styles.kindCard} ${kind === 'seated' ? styles.kindCardSelected : ''}`}
              onClick={() => updateKind('seated')}>
              <span className={styles.kindCardHeader}><strong>Lugar Marcado</strong><span className={styles.radioMark} aria-hidden="true" /></span>
              <span>Configure assentos por fileira.</span>
            </button>
          </div>
          {kind === 'seated' ? (
            <div className={styles.mappingStudioContainer}>
              <div className={styles.mappingStudioHeader}>
                <span>Estúdio de Mapeamento</span>
                <span className={styles.totalAssentosBadge}>Total de Assentos: <strong>{totalCapacity}</strong></span>
              </div>
              <p className={styles.mappingDescription}>Os assentos são criados disponíveis. Desmarque os lugares pré-ocupados e identifique os assentos acessíveis.</p>
              {sectors.map((sector, index) => (
                <div className={styles.mappingSector} key={index}>
                  <Field label={`Nome do setor ${index + 1}`} value={sector.name} maxLength={EVENT_FIELD_LIMITS.sectorName} onChange={e => updateSector(index, { name: e.target.value })} required />
                  <div className={styles.rowBuilder}>
                    <Field label={`Nome da fileira do setor ${index + 1}`} hint="Ex.: A, B, C ou A-D" value={seatPrefix} maxLength={260} onChange={e => setSeatPrefix(e.target.value)} />
                    <Field label={`Quantidade de assentos da fileira do setor ${index + 1}`} type="number" min={1} max={100} value={seatRows} onChange={e => setSeatRows(Number(e.target.value))} />
                    <Button type="button" variant="primary" onClick={() => addSeatRow(index)}>Adicionar fileiras</Button>
                  </div>
                  <div className={styles.seatMapHeader}><strong>Mapa de assentos</strong><span>{sector.seats.filter(seat => seat.available !== false).length} disponível(is) de {sector.seats.length}</span></div>
                  <div className={styles.stageLabel}>PALCO</div>
                  <div className={styles.seatEditor}>
                    {sector.seats.length === 0 ? <p className={styles.hint}>Adicione uma fileira para começar.</p> :
                      Array.from(new Set(sector.seats.map(seatRowLabel))).map(row => (
                        <div className={styles.seatRow} key={row}>
                          <div className={styles.seatRowHeader}><span className={styles.seatRowName}>Fileira {row}</span><button type="button" className={styles.removeRow} onClick={() => removeSeatRow(index, row)}>Remover fileira {row}</button></div>
                          <div className={styles.seatRowItems}>
                            {sector.seats.filter(seat => seatRowLabel(seat) === row).map(seat => (
                              <div className={`${styles.seatEditorItem} ${seat.accessible ? styles.seatAccessible : ''} ${seat.available === false ? styles.seatUnavailable : ''}`} key={seat.code}>
                                <button className={styles.removeSeat} type="button" onClick={() => removeSeat(index, seat.code)} aria-label={`Remover assento ${seat.code}`}>×</button>
                                <strong>{seat.code}</strong>
                                <label><input type="checkbox" aria-label={`Assento ${seat.code} disponível`} checked={seat.available !== false} onChange={e => updateSector(index, { seats: sector.seats.map(s => s.code === seat.code ? { ...s, available: e.target.checked } : s) })} /> Disponível</label>
                                <label><input type="checkbox" checked={!!seat.accessible} onChange={e => updateSector(index, { seats: sector.seats.map(s => s.code === seat.code ? { ...s, accessible: e.target.checked } : s) })} /> Acessível</label>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p className={styles.hint}>{kind === 'multiple' ? 'Configure as áreas e capacidades de cada setor.' : 'Evento de admissão geral com um setor.'}</p>
              {sectors.map((sector, index) => (
                <div className={styles.sector} key={index}>
                  <Field label="Nome do setor" value={sector.name} maxLength={EVENT_FIELD_LIMITS.sectorName} onChange={(e) => updateSector(index, { name: e.target.value })} required/>
                  <Field label="Capacidade" type="number" min={1} value={sector.capacity} onChange={(e) => updateCapacity(index, Number(e.target.value))} required/>
                  {kind === 'multiple' && sectors.length > 1 ? <Button type="button" variant="outline" onClick={() => setSectors((current) => current.filter((_, i) => i !== index))}>Remover setor</Button> : null}
                </div>
              ))}
              {kind === 'multiple' ? <Button type="button" variant="secondary" onClick={() => setSectors((current) => [...current, { name: '', capacity: 1, priceCents: 0, seats: [], ticketBatches: defaultTicketBatch(1) }])}>Adicionar setor</Button> : null}
            </div>
          )}
        </details>

        {/* Bloco 4: Bilheteria e preços */}
        <details className={styles.card} open>
          <summary className={styles.sectionSummary}><h2><span>4</span> Bilheteria e preços</h2><span className={styles.chevron} aria-hidden="true">⌄</span></summary>
          {sectors.map((sector, index) => (
            <div className={styles.sector} key={index}>
              <h3>{sector.name}</h3>
              {sector.ticketBatches.map((batch, batchIndex) => (
                <div className={styles.batchCard} key={batchIndex}>
                  <Field label="Nome do lote" value={batch.name} maxLength={100} onChange={(e) => updateBatch(index, batchIndex, { name: e.target.value })} required/>
                  <Field label="Quantidade total do lote" type="number" min={1} max={sector.capacity} value={batch.totalQty} onChange={(e) => updateBatch(index, batchIndex, { totalQty: Math.max(1, Number(e.target.value) || 1) })} required/>
                  <div className={styles.variationsSection}>
                    <strong>Variações de preço</strong>
                    {batch.variations.map((variation, variationIndex) => (
                      <div className={styles.variationRow} key={variationIndex}>
                        <Field label="Nome" value={variation.name} maxLength={80} onChange={(e) => updateVariation(index, batchIndex, variationIndex, { name: e.target.value })} required/>
                        <Field label="Preço (R$)" type="text" inputMode="decimal" maxLength={15} value={variation.priceInput} error={parsePriceCents(variation.priceInput) === null ? 'Digite um valor numérico válido, com até duas casas decimais.' : undefined} onChange={(e) => {
                          const priceInput = e.target.value;
                          const priceCents = parsePriceCents(priceInput);
                          updateVariation(index, batchIndex, variationIndex, { priceInput, ...(priceCents !== null ? { priceCents } : {}) });
                        }} required/>
                        <Field label="Quantidade máxima (opcional)" type="number" min={1} value={variation.maxQty ?? ''} onChange={(e) => updateVariation(index, batchIndex, variationIndex, { maxQty: e.target.value ? Number(e.target.value) : undefined })}/>
                        
                        {batch.variations.length > 1 ? (
                          <div className={styles.removeBtnGroup}>
                            <label className={styles.label} style={{ visibility: 'hidden' }}>&nbsp;</label>
                            <Button type="button" variant="outline" onClick={() => removeVariation(index, batchIndex, variationIndex)}>Remover</Button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                    <Button type="button" variant="secondary" onClick={() => updateBatch(index, batchIndex, { variations: [...batch.variations, { name: 'Inteira', priceCents: sector.priceCents, priceInput: (sector.priceCents / 100).toFixed(2) }] })}>Adicionar variação</Button>
                  </div>
                  {sector.ticketBatches.length > 1 ? <Button type="button" variant="outline" onClick={() => removeBatch(index, batchIndex)}>Remover lote</Button> : null}
                </div>
              ))}
              <Button type="button" variant="secondary" onClick={() => addBatch(index)}>Adicionar lote</Button>
            </div>
          ))}
        </details>

        {/* Bloco 5: Resumo e publicação */}
        <details className={styles.card} open>
          <summary className={styles.sectionSummary}><h2><span>5</span> Resumo e publicação</h2><span className={styles.chevron} aria-hidden="true">⌄</span></summary>
          <p className={styles.reviewIntro}>Confira a consolidação de todos os dados do evento antes da publicação.</p>
          <div className={styles.reviewCards}>
            <section className={styles.reviewCard} aria-label="Detalhes do evento">
              <div className={styles.reviewCardHeading}><i className="bi bi-info-circle-fill" aria-hidden="true" /> Detalhes do evento</div>
              <strong>{title.trim() || 'Nome do evento não informado'}</strong>
              <p>{formattedDate}{startTime ? ` - ${startTime}` : ''}</p>
              <strong>{venue.name.trim() || 'Local não informado'}</strong>
              {reviewAddress && <p>{reviewAddress}</p>}
            </section>
            <section className={styles.reviewCard} aria-label="Estrutura e lotação">
              <div className={styles.reviewCardHeading}><i className="bi bi-building" aria-hidden="true" /> Estrutura e lotação</div>
              <strong>{kind === 'seated' ? 'Lugar marcado' : kind === 'multiple' ? 'Múltiplos setores' : 'Setor único'}</strong>
              <p>{kind === 'seated' ? 'Assentos organizados por fileira' : kind === 'multiple' ? 'Áreas com capacidades distintas' : 'Admissão geral, sem divisões físicas'}</p>
              <strong>Lotação máxima: {totalCapacity.toLocaleString('pt-BR')}</strong>
            </section>
            <section className={styles.reviewCard} aria-label="Bilheteria e preços">
              <div className={styles.reviewCardHeading}><i className="bi bi-ticket-perforated-fill" aria-hidden="true" /> Bilheteria e preços</div>
              {sectors.map((sector, index) => (
                <div className={styles.reviewSector} key={index}>
                  <strong>{sector.name.trim() || 'Setor sem nome'} ({sector.capacity.toLocaleString('pt-BR')})</strong>
                  {sector.ticketBatches.map((batch, batchIndex) => (
                    <div key={batchIndex}>
                      {sector.ticketBatches.length > 1 && <p className={styles.reviewBatch}>{batch.name.trim() || 'Lote sem nome'}</p>}
                      {batch.variations.map((variation, variationIndex) => {
                        const cents = parsePriceCents(variation.priceInput);
                        return <p key={variationIndex}>{variation.name.trim() || 'Variação sem nome'}: {cents === null ? 'Preço inválido' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)}</p>;
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </section>
          </div>
          <div className={styles.reviewActions}>
            <p><i className="bi bi-info-circle-fill" aria-hidden="true" /> Verifique as informações. Ao publicar, o evento ficará visível no catálogo.</p>
            <Button type="button" loading={saving} onClick={() => void handlePublish()}>{eventId ? 'Atualizar e publicar' : 'Publicar evento'}</Button>
          </div>
        </details>

        <footer className={styles.footer}>
          <Link href={eventId ? `${AppRoutes.PANEL}/${eventId}` : AppRoutes.PANEL_EVENTS} className={styles.back} aria-label={eventId ? 'Voltar aos indicadores' : 'Voltar aos eventos'}>←</Link>
          <div>
            <Button type="submit" variant="secondary" loading={saving}>{eventId ? 'Atualizar evento' : 'Guardar Rascunho'}</Button>
          </div>
        </footer>
      </form>
      {publishedEventId && <PublicationSuccessDialog eventId={publishedEventId} onClose={() => router.push(AppRoutes.PANEL_EVENTS)} />}
    </main>
  );
}
