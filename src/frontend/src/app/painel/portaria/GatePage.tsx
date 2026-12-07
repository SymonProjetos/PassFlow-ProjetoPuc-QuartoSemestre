'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { validateTicketApi, type ValidationResult } from '@/api/tickets/validate-ticket.api';
import { useAuth } from '@/providers/auth.provider';
import { ORGANIZER_ROLES, UserRole } from '@/utils/enums/user-role.enum';
import { listGateEventsApi, type GateEvent } from './gate-events.api';
import { GateManagement } from './GateManagement';
import { QrCamera } from './QrCamera';
import styles from './GatePage.module.css';

const reasons = {
  already_used: ['Ingresso já utilizado', 'A entrada deste ingresso já foi registrada. Não libere um novo acesso.'],
  not_found: ['Ingresso não encontrado', 'Confira o código e confirme se o ingresso pertence ao PassFlow.'],
  cancelled: ['Ingresso cancelado', 'Este ingresso foi cancelado e não permite a entrada.'],
  wrong_event: ['Ingresso de outro evento', 'Este ingresso não pertence ao evento selecionado.'],
} as const;
type RecordEntry = { at: string; code: string; result: ValidationResult };
const time = (date: string) => new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function GatePage() {
  const { user } = useAuth();
  const authorized = user?.role === UserRole.GATE_OPERATOR;
  const [events, setEvents] = useState<GateEvent[]>([]);
  const [eventId, setEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<RecordEntry[]>([]);
  const locked = useRef(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const selected = events.find(event => event.id === eventId);

  useEffect(() => { if (result || error) resultHeading.current?.focus(); }, [result, error]);
  useEffect(() => { if (manual) input.current?.focus(); }, [manual]);

  async function loadEvents(signal?: AbortSignal) {
    setLoading(true); setLoadError('');
    try {
      const available = await listGateEventsApi(signal);
      if (!signal?.aborted) setEvents(available);
    }
    catch { if (!signal?.aborted) setLoadError('Não foi possível carregar os eventos. Verifique sua conexão e tente novamente.'); }
    finally { if (!signal?.aborted) setLoading(false); }
  }
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    void loadEvents(controller.signal);
    return () => controller.abort();
  }, [authorized]);

  async function validate(value: string) {
    const normalized = value.trim();
    if (locked.current || !eventId) return;
    if (normalized.length < 16 || normalized.length > 64) { setError('Informe um código de ingresso com 16 a 64 caracteres.'); return; }
    locked.current = true; setBusy(true); setError('');
    try {
      const response = await validateTicketApi(normalized, eventId);
      setResult(response);
      setHistory(previous => [{ at: new Date().toISOString(), code: normalized, result: response }, ...previous].slice(0, 50));
    } catch {
      setError('Não foi possível confirmar a entrada. A resposta pode ter se perdido. Confira o ingresso antes de tentar novamente.');
    } finally { setBusy(false); }
  }

  function next() { setResult(null); setError(''); setCode(''); locked.current = false; if (manual) input.current?.focus(); }
  const allowed = history.filter(item => item.result.allowed).length;
  const denied = history.length - allowed;
  const duplicates = history.filter(item => !item.result.allowed && item.result.reason === 'already_used').length;

  if (user && ORGANIZER_ROLES.includes(user.role)) return <GateManagement />;

  if (!authorized) return <div className={styles.restricted}><i className="bi bi-shield-lock" aria-hidden="true" /><h1>Acesso da portaria</h1><p>Entre com uma conta de operador de portaria para ler e validar os ingressos.</p><p>Seu perfil atual não possui essa permissão.</p><Link href="/minha-conta">Voltar para minha conta</Link></div>;

  return <div className={styles.main} id="validacao">
      <div className={styles.heading}><div><span className={styles.eyebrow}>PORTARIA</span><h1>Gestão de Portaria e Acessos</h1><p>Valide ingressos e acompanhe as entradas desta sessão.</p></div><span className={styles.profile}><span />Operador autenticado</span></div>
      <section className={styles.metrics} aria-label="Validações nesta sessão">
        {[['Entradas liberadas', allowed, 'bi-check2-circle'], ['Acessos bloqueados', denied, 'bi-shield-exclamation'], ['Leituras duplicadas', duplicates, 'bi-copy'], ['Total de validações', history.length, 'bi-ticket-perforated']].map(([label, count, icon]) => <article className={styles.metric} key={label}><span>{label}<i className={`bi ${icon}`} aria-hidden="true" /></span><strong>{count}</strong><small>Nesta sessão · até 50 leituras</small></article>)}
      </section>
      <section className={styles.eventBar} aria-label="Evento da portaria"><div><strong>Evento em operação</strong><p>Selecione o evento antes de validar um ingresso.</p></div><div className={styles.eventControl}><label className="sr-only" htmlFor="gate-event">Evento</label><select id="gate-event" value={eventId} disabled={loading || busy} onChange={e => { setEventId(e.target.value); setHistory([]); setCamera(false); next(); }}><option value="">{loading ? 'Carregando eventos…' : 'Selecione um evento'}</option>{events.map(event => <option value={event.id} key={event.id}>{event.title}</option>)}</select>{loadError && <p role="alert">{loadError} <button onClick={() => void loadEvents()}>Tentar novamente</button></p>}{!loading && !loadError && !events.length && <p>Nenhum evento publicado disponível.</p>}</div></section>
      <div className={styles.workspace}>
        <section className={styles.panel} aria-labelledby="scanner-heading"><div className={styles.panelHeading}><div><h2 id="scanner-heading">Validação de ingresso</h2><p>{selected?.title || 'Escolha um evento para começar'}</p></div><i className="bi bi-qr-code-scan" aria-hidden="true" /></div>
          <div className={styles.tabs} role="group" aria-label="Forma de leitura"><button aria-pressed={!manual} onClick={() => setManual(false)}><i className="bi bi-camera" aria-hidden="true" />Ler QR Code</button><button aria-pressed={manual} onClick={() => { setCamera(false); setManual(true); }}><i className="bi bi-keyboard" aria-hidden="true" />Digitar código</button></div>
          {manual ? <form className={styles.manual} onSubmit={e => { e.preventDefault(); void validate(code); }}><i className="bi bi-ticket-perforated" aria-hidden="true" /><h3>Busca e validação manual</h3><p>Digite o código que aparece no ingresso.</p><label htmlFor="ticket-code">Código do ingresso</label><input ref={input} id="ticket-code" value={code} onChange={e => setCode(e.target.value)} placeholder="Informe o código completo" autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={16} maxLength={64} required disabled={!eventId || busy || !!result || locked.current} /><button className={styles.primary} disabled={!eventId || busy || !!result || locked.current}>{busy ? 'Validando…' : 'Validar ingresso'}</button></form> : <><QrCamera active={camera && !!eventId} paused={busy || !!result || !!error} onCode={value => void validate(value)} /><div className={styles.cameraActions}><button className={styles.primary} disabled={!eventId || busy} onClick={() => setCamera(value => !value)}><i className={`bi ${camera ? 'bi-camera-video-off' : 'bi-camera-video'}`} aria-hidden="true" />{camera ? 'Desativar câmera' : 'Ativar câmera'}</button><p>A leitura registra a entrada automaticamente.</p></div></>}
          {busy && <p className={styles.progress} role="status">Conferindo o ingresso e registrando a entrada…</p>}
          {(result || error) && <div className={`${styles.result} ${result?.allowed ? styles.success : styles.denied}`} role="status"><i className={`bi ${result?.allowed ? 'bi-check-circle-fill' : 'bi-exclamation-circle-fill'}`} aria-hidden="true" /><h3 ref={resultHeading} tabIndex={-1}>{error ? 'Entrada não confirmada' : result?.allowed ? 'Entrada liberada' : result && reasons[result.reason][0]}</h3><p>{error || (result?.allowed ? `Ingresso validado. ${selected?.sectors.find(s => s.id === result.ticket.sectorId)?.name || 'Entrada registrada'}${result.ticket.seatId ? ` · Assento ${result.ticket.seatId}` : ''}.` : result && reasons[result.reason][1])}</p>{result && !result.allowed && result.usedAt && <p>Utilizado às {time(result.usedAt)}</p>}<button className={styles.primary} onClick={next}>Próxima leitura</button></div>}
        </section>
        <section className={styles.panel} id="historico" aria-labelledby="history-heading"><div className={styles.panelHeading}><div><h2 id="history-heading">Acessos recentes</h2><p>Últimas validações neste dispositivo</p></div><span className={styles.count}>{history.length}</span></div>
          {!history.length ? <div className={styles.empty}><i className="bi bi-clock-history" aria-hidden="true" /><h3>Aguardando a primeira leitura</h3><p>Os resultados das validações aparecerão aqui.</p></div> : <ul className={styles.history}>{history.map((item, index) => <li key={`${item.at}-${index}`}><span className={`${styles.historyIcon} ${item.result.allowed ? styles.green : styles.red}`}><i className={`bi ${item.result.allowed ? 'bi-check2' : 'bi-x'}`} aria-hidden="true" /></span><div><strong>{item.result.allowed ? 'Entrada liberada' : reasons[item.result.reason][0]}</strong><small>Ingresso …{item.code.slice(-8)}</small></div><time dateTime={item.at}>{time(item.at)}</time></li>)}</ul>}
          <p className={styles.historyNote}><i className="bi bi-info-circle" aria-hidden="true" />O histórico local é limpo ao trocar de evento ou recarregar a página. As entradas confirmadas ficam registradas no sistema.</p>
        </section>
      </div>
    </div>;
}
