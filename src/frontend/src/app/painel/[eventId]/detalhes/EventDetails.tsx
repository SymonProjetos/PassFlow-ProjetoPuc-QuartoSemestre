'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { listMyEventsApi } from '@/api/event/list-my-events.api';
import { getEventApi } from '@/api/event/get-event.api';
import { api } from '@/lib/axios';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { UserRole } from '@/utils/enums/user-role.enum';
import { EventStatus, EVENT_STATUS_LABEL, type EventVenue } from '@/utils/types/event.type';
import { formatDate } from '@/utils/helpers/format-date.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import styles from './EventDetails.module.css';
import dashboardStyles from '../EventDashboard.module.css';

type Detail = {
  id: string; title: string; description?: string; startsAt: string; endsAt?: string;
  status: EventStatus; kind: 'seated' | 'sectored'; venue: EventVenue;
  salesEnabled?: boolean; checkinEnabled?: boolean;
  sectors: { id: string; name: string; capacity: number; priceCents: number; ticketBatches?: { name: string; totalQty: number; variations: { name: string; priceCents: number; maxQty?: number }[] }[] }[];
};

const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

export function EventDetails({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const [event, setEvent] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [hasStarted, setHasStarted] = useState(false);
  const [controls, setControls] = useState<{ salesEnabled: boolean; checkinEnabled: boolean } | null>(null);
  const [controlMessage, setControlMessage] = useState('');
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [sectorsOpen, setSectorsOpen] = useState(false);
  const sectorsDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = sectorsDialog.current;
    if (!sectorsOpen || !dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => { if (dialog.open && typeof dialog.close === 'function') dialog.close(); };
  }, [sectorsOpen]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const events = await listMyEventsApi();
        if (!events.some(item => item.id === eventId)) throw new Error('Evento não vinculado à sua organização.');
        const detail = await getEventApi<Detail>(eventId);
        if (active) {
          setEvent(detail);
          setControls({ salesEnabled: detail.salesEnabled !== false, checkinEnabled: detail.checkinEnabled !== false });
        }
      } catch (cause) { if (active) setError(getRequestErrorMessage(cause, 'Não foi possível carregar o evento.')); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [eventId]);

  useEffect(() => {
    const start = Date.parse(event?.startsAt ?? '');
    let timer: ReturnType<typeof setTimeout> | undefined;
    function update() {
      const remaining = start - Date.now();
      setHasStarted(Number.isFinite(start) && remaining <= 0);
      if (Number.isFinite(start) && remaining > 0) timer = setTimeout(update, Math.min(remaining, 2_147_483_647));
    }
    update();
    return () => { if (timer) clearTimeout(timer); };
  }, [event?.startsAt]);

  const controlsChanged = Boolean(event && controls && (controls.salesEnabled !== (event.salesEnabled !== false) || controls.checkinEnabled !== (event.checkinEnabled !== false)));

  async function saveControls() {
    if (!event || !controls || saving || !controlsChanged) return;
    const changes: { salesEnabled?: boolean; checkinEnabled?: boolean } = {};
    if (controls.salesEnabled !== (event.salesEnabled !== false)) changes.salesEnabled = controls.salesEnabled;
    if (controls.checkinEnabled !== (event.checkinEnabled !== false)) changes.checkinEnabled = controls.checkinEnabled;
    setSaving(true); setError(''); setControlMessage('');
    try {
      const { data } = await api.patch<Detail>(`/events/${encodeURIComponent(event.id)}/operations`, changes);
      setEvent(current => current ? { ...current, salesEnabled: data.salesEnabled, checkinEnabled: data.checkinEnabled } : current);
      setControls({ salesEnabled: data.salesEnabled !== false, checkinEnabled: data.checkinEnabled !== false });
      setControlMessage('Alterações salvas.');
    } catch (cause) { setError(getRequestErrorMessage(cause, 'Não foi possível salvar os controles.')); }
    finally { setSaving(false); }
  }

  function discardControls() {
    if (!event) return;
    setControls({ salesEnabled: event.salesEnabled !== false, checkinEnabled: event.checkinEnabled !== false });
    setError(''); setControlMessage('');
  }

  const closeFinishDialog = useCallback(() => {
    setFinishOpen(false);
    setFinishError('');
  }, []);

  async function finishEvent() {
    if (!event || user?.role !== UserRole.ORGANIZER || event.status !== EventStatus.PUBLISHED || !hasStarted || saving || finishing) return;
    setFinishing(true); setFinishError(''); setError(''); setControlMessage('');
    try {
      const { data } = await api.post<Detail>(`/events/${encodeURIComponent(event.id)}/finish`);
      setEvent(data);
      setControls({ salesEnabled: data.salesEnabled !== false, checkinEnabled: data.checkinEnabled !== false });
      setControlMessage('Evento encerrado.');
      setFinishOpen(false);
    } catch (cause) { setFinishError(getRequestErrorMessage(cause, 'Não foi possível encerrar o evento.')); }
    finally { setFinishing(false); }
  }

  const publicLink = event?.status === EventStatus.PUBLISHED && typeof window !== 'undefined' ? `${window.location.origin}/events/${encodeURIComponent(event.id)}` : '';
  const totalCapacity = event?.sectors.reduce((total, sector) => total + sector.capacity, 0) ?? 0;
  const prices = event?.sectors.flatMap(sector => {
    const variations = sector.ticketBatches?.flatMap(batch => batch.variations.map(variation => variation.priceCents)) ?? [];
    return variations.length ? variations : [sector.priceCents];
  }).filter(price => Number.isFinite(price) && price >= 0) ?? [];
  const priceSummary = prices.length ? Math.min(...prices) === Math.max(...prices) ? money(prices[0]) : `${money(Math.min(...prices))} a ${money(Math.max(...prices))}` : 'Preços indisponíveis';
  async function copyLink() {
    try { await navigator.clipboard.writeText(publicLink); setCopyStatus('Link copiado!'); }
    catch { setCopyStatus('Não foi possível copiar. Selecione o link e copie manualmente.'); }
  }

  return <main className={styles.page}>
    <nav className={dashboardStyles.breadcrumb} aria-label="Navegação">
      <Link href={AppRoutes.PANEL_EVENTS} className={dashboardStyles.backLink}>
        <i className="bi bi-arrow-left" aria-hidden="true" />
        Voltar aos eventos
      </Link>
    </nav>
    {loading ? <p>Carregando detalhes do evento...</p> : !event ? <p role="alert">{error || 'Evento não encontrado.'}</p> : <>
      <header className={styles.header}>
        <div><h1>{event.title}</h1></div>
        <div className={styles.links}>{event.status === EventStatus.DRAFT && <Link href={`${AppRoutes.PANEL}/${encodeURIComponent(event.id)}/editar`}>Editar evento</Link>}<Link href={`${AppRoutes.PANEL}/${encodeURIComponent(event.id)}`}>Ver indicadores</Link></div>
      </header>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.grid}>
        <div className={styles.column}>
          <section className={styles.card}>
            <h2>Informações do evento</h2>
            <div className={styles.badges}><span>{EVENT_STATUS_LABEL[event.status] ?? 'Status indisponível'}</span><span>{event.kind === 'seated' ? 'Lugar marcado' : event.sectors.length > 1 ? 'Múltiplos setores' : 'Setor único'}</span></div>
            <dl className={styles.eventInfo}>
              <div><dt>Data e horário</dt><dd className={styles.infoRow}><span className={styles.infoIcon} aria-hidden="true"><i className="bi bi-calendar-event" /></span><span>{formatDate(event.startsAt)}{event.endsAt ? ` até ${formatDate(event.endsAt)}` : ''}</span></dd></div>
              <div><dt>Local</dt><dd className={styles.infoRow}><span className={styles.infoIcon} aria-hidden="true"><i className="bi bi-geo-alt" /></span><span>{[event.venue.name, event.venue.address, event.venue.number, event.venue.complement, event.venue.city, event.venue.state].filter(Boolean).join(' · ')}</span></dd></div>
              {event.description && <div className={styles.description}><dt>Descrição</dt><dd>{event.description}</dd></div>}
            </dl>
            <div className={styles.salesLink}><h3>Link da página de vendas</h3>{publicLink ? <><input className={styles.linkField} aria-label="Link do evento" readOnly value={publicLink} onFocus={e => e.currentTarget.select()} /><button className={styles.copy} type="button" onClick={() => void copyLink()}>Copiar link</button>{copyStatus && <p role="status" className={styles.hint}>{copyStatus}</p>}</> : <p className={styles.hint}>O link está disponível apenas para eventos publicados.</p>}</div>
          </section>
          {user?.role === UserRole.ORGANIZER && event.status === EventStatus.PUBLISHED && hasStarted && <button className={styles.finish} type="button" disabled={saving || finishing} onClick={() => { setFinishError(''); setFinishOpen(true); }}>Encerrar evento</button>}
        </div>
        <section className={styles.card}><h2>Controles de operação</h2><label className={styles.control}><span><strong>Vendas online</strong><small>Permitir novas reservas</small></span><input type="checkbox" role="switch" checked={controls?.salesEnabled ?? true} disabled={saving || finishing || event.status === EventStatus.FINISHED || event.status === EventStatus.CANCELLED} onChange={e => { const checked = e.target.checked; setControls(current => current ? { ...current, salesEnabled: checked } : current); setControlMessage(''); }} /></label><label className={styles.control}><span><strong>Check-in na portaria</strong><small>Permitir a validação de ingressos</small></span><input type="checkbox" role="switch" checked={controls?.checkinEnabled ?? true} disabled={saving || finishing || event.status === EventStatus.FINISHED || event.status === EventStatus.CANCELLED} onChange={e => { const checked = e.target.checked; setControls(current => current ? { ...current, checkinEnabled: checked } : current); setControlMessage(''); }} /></label>{controlsChanged && <div className={styles.controlActions}><p className={styles.hint}>Alterações ainda não salvas.</p><div><button type="button" className={styles.discard} disabled={saving || finishing} onClick={discardControls}>Descartar</button><button type="button" className={styles.copy} disabled={saving || finishing} onClick={() => void saveControls()}>{saving ? 'Salvando...' : 'Salvar alterações'}</button></div></div>}{controlMessage && <p role="status" className={styles.hint}>{controlMessage}</p>}<button className={styles.sectorsTrigger} type="button" onClick={() => setSectorsOpen(true)}><span><strong>Setores e lotes</strong><small>{event.sectors.length} {event.sectors.length === 1 ? 'setor' : 'setores'} · {priceSummary}</small></span><span aria-hidden="true">›</span></button><p className={styles.hint}>Reservas já realizadas podem concluir o pagamento enquanto as vendas estiverem pausadas, desde que o evento continue publicado.</p></section>
      </div>
      <ConfirmDialog
        open={finishOpen}
        title="Encerrar evento?"
        description={<>
          <p>Novas reservas, pedidos e check-ins serão bloqueados. Esta ação não pode ser desfeita.</p>
          <p>Links de pagamento já emitidos podem continuar válidos.</p>
          {controlsChanged && <p>As alterações não salvas nos controles serão descartadas.</p>}
        </>}
        confirmLabel="Encerrar evento"
        loadingLabel="Encerrando..."
        cancelLabel="Voltar"
        loading={finishing}
        error={finishError}
        onConfirm={() => void finishEvent()}
        onClose={closeFinishDialog}
      />
      {sectorsOpen && <dialog ref={sectorsDialog} className={styles.sectorsDialog} aria-labelledby="sectors-title" onCancel={e => { e.preventDefault(); setSectorsOpen(false); }}>
        <div className={styles.dialogHeader}><div><h2 id="sectors-title">Setores e lotes</h2><p>{totalCapacity.toLocaleString('pt-BR')} vagas no total</p></div><button type="button" className={styles.closeDialog} onClick={() => setSectorsOpen(false)} aria-label="Fechar setores e lotes">×</button></div>
        <div className={styles.sectorList}>{event.sectors.length === 0 ? <p className={styles.hint}>Nenhum setor cadastrado.</p> : event.sectors.map((sector, sectorIndex) => <div className={styles.sector} key={sector.id || sectorIndex}><strong>{sector.name} · {sector.capacity.toLocaleString('pt-BR')} vagas</strong>{sector.ticketBatches?.length ? sector.ticketBatches.map((batch, index) => <div key={index}><p><strong>{batch.name}</strong> · {batch.totalQty.toLocaleString('pt-BR')} ingressos</p>{batch.variations.map((variation, i) => <p key={i}>{variation.name}: {money(variation.priceCents)}{variation.maxQty ? ` · limite ${variation.maxQty}` : ''}</p>)}</div>) : <p>Preço: {money(sector.priceCents)}</p>}</div>)}</div>
      </dialog>}
    </>}
  </main>;
}
