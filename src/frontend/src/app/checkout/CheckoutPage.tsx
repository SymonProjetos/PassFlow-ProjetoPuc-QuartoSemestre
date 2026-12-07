// @ts-nocheck
'use client';

import {
  useEffect,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/providers/auth.provider';
import { cancelReservationApi } from '@/api/reservations/cancel-reservation.api';
import { createReservationApi } from '@/api/reservations/create-reservation.api';
import { getReservationApi } from '@/api/reservations/get-reservation.api';
import { createOrderApi } from '@/api/orders/create-order.api';
import { getEventApi } from '@/api/event/get-event.api';
import { listEventsApi } from '@/api/event/list-events.api';
import { Alert } from '@/components/Alert';
import { Field } from '@/components/Field';
import { formatCurrency } from '@/utils/helpers/format-currency.helper';
import { formatDate } from '@/utils/helpers/format-date.helper';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { Event, EventSector } from '@/utils/types/event.type';
import type { Reservation } from '@/utils/types/reservation.type';
import styles from './CheckoutPage.module.css';

function extractEvents(response: unknown): Event[] {
  if (Array.isArray(response)) {
    return response as Event[];
  }

  if (response && typeof response === 'object') {
    const data = response as {
      data?: unknown;
      events?: unknown;
      items?: unknown;
    };

    if (Array.isArray(data.data)) return data.data as Event[];
    if (Array.isArray(data.events)) return data.events as Event[];
    if (Array.isArray(data.items)) return data.items as Event[];
  }

  return [];
}

export function CheckoutPage() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const urlEventId = searchParams.get('eventId');
  const urlReservationId = searchParams.get('reservationId');
  const urlSectorId = searchParams.get('sectorId');
  const urlSeatId = searchParams.get('seatId');
  const urlQuantity = searchParams.get('quantity');
  const [mapSeats] = useState<{ sectorId: string; seatId: string; quantity: number }[]>(() => {
    try {
      return searchParams.getAll('seat').map(value => JSON.parse(value)).filter(item => typeof item.sectorId === 'string' && typeof item.seatId === 'string').map(item => ({ ...item, quantity: 1 }));
    } catch { return []; }
  });

  const [availableEvents, setAvailableEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedSectorId, setSelectedSectorId] = useState<string>('');
  const [selectedSeatId, setSelectedSeatId] = useState<string>('');
  
  const [quantity, setQuantity] = useState<number>(urlQuantity ? Number(urlQuantity) : 1);

  const [holderName, setHolderName] = useState<string>('Mariana Lopes');
  const [holderEmail, setHolderEmail] = useState<string>('marianalopes@email.com');
  const [holderCpf, setHolderCpf] = useState<string>('111.444.777-55');
  const [holderPhone, setHolderPhone] = useState<string>('(11) 99999-9999');

  useEffect(() => {
    if (user) {
      if (user.name) setHolderName(user.name);
      if (user.email) setHolderEmail(user.email);
      if ((user as any).cpf) setHolderCpf((user as any).cpf);
      if ((user as any).phone || (user as any).telephone) {
        setHolderPhone((user as any).phone || (user as any).telephone);
      }
    }
  }, [user]);

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadInitialData() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        if (urlReservationId) {
          const res = await getReservationApi(urlReservationId);
          setReservation(res);

          const ev = await getEventApi(res.eventId);
          setSelectedEvent(ev);

          if (res.items && res.items.length > 0) {
            setSelectedSectorId(res.items[0].sectorId);
            if (res.items[0].seatId) {
              setSelectedSeatId(res.items[0].seatId);
            }
          }
        } else {
          let targetEventId = urlEventId;
          if (!targetEventId && typeof window !== 'undefined') {
            targetEventId = sessionStorage.getItem('passflow_last_event_id');
          }

          if (targetEventId) {
            if (['1', '2', '3'].includes(targetEventId)) {
              targetEventId = `mock-${targetEventId}`;
            }

            let ev;
            try {
              ev = await getEventApi(targetEventId);
            } catch {
              const response = await listEventsApi();
              const eventsArray = extractEvents(response);
              setAvailableEvents(eventsArray);
              if (eventsArray.length > 0) {
                ev = eventsArray.find((e: Event) => e.id === targetEventId || (e as any)._id === targetEventId) || eventsArray[0];
              }
            }

            if (ev) {
              setSelectedEvent(ev);
              const initialSector = mapSeats[0]?.sectorId || urlSectorId || (ev.sectors && ev.sectors.length > 0 ? (ev.sectors[0].id || (ev.sectors[0] as any)._id) : '');
              setSelectedSectorId(initialSector);

              if (urlSeatId || mapSeats.length) {
                setSelectedSeatId(mapSeats.map(item => item.seatId).join(', ') || urlSeatId || '');
                setQuantity(1);
              }
            }
          } else {
            const response = await listEventsApi();
            const eventsArray = extractEvents(response);
            setAvailableEvents(eventsArray);

            if (eventsArray.length > 0) {
              setSelectedEvent(eventsArray[0]);
              if (eventsArray[0].sectors && eventsArray[0].sectors.length > 0) {
                setSelectedSectorId(eventsArray[0].sectors[0].id || (eventsArray[0].sectors[0] as any)._id);
              }
            }
          }
        }
      } catch (err) {
        setErrorMessage(
          getRequestErrorMessage(err, 'Erro ao carregar dados do evento ou reserva'),
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialData();
  }, [urlEventId, urlReservationId, urlSectorId, urlSeatId]);

  useEffect(() => {
    if (!reservation?.expiresAt || reservation.status !== 'pending') {
      setSecondsRemaining(null);
      return;
    }

    function calculateRemaining() {
      const remaining = Math.max(
        0,
        Math.floor((new Date(reservation!.expiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsRemaining(remaining);
      return remaining;
    }

    calculateRemaining();

    const interval = setInterval(() => {
      const rem = calculateRemaining();
      if (rem <= 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [reservation]);

  async function handleCreateReservation(e: FormEvent) {
    e.preventDefault();
    if (!selectedEvent || !selectedSectorId) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(async () => {
      try {
        const itemPayload = selectedSeatId
          ? { sectorId: selectedSectorId, seatId: selectedSeatId, quantity: 1 }
          : { sectorId: selectedSectorId, quantity };

        const newReservation = await createReservationApi({
          eventId: selectedEvent.id,
          items: mapSeats.length ? mapSeats : [itemPayload],
        });

        setReservation(newReservation);
        setSuccessMessage('Vagas reservadas com sucesso! Conclua o pagamento antes do prazo expirar.');
      } catch (err) {
        setErrorMessage(
          getRequestErrorMessage(err, 'Não foi possível reservar os ingressos. Vagas esgotadas ou indisponíveis.'),
        );
      }
    });
  }

  async function handleCancelReservation() {
    if (!reservation) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(async () => {
      try {
        await cancelReservationApi(reservation.id);
        setReservation(null);
        setSuccessMessage('Reserva cancelada com sucesso. As vagas foram liberadas.');
      } catch (err) {
        setErrorMessage(getRequestErrorMessage(err, 'Erro ao cancelar a reserva'));
      }
    });
  }

  async function handleProceedToPayment() {
    if (!reservation || !selectedEvent) return;

    setErrorMessage(null);

    if (typeof window !== 'undefined' && selectedEvent.id) {
      sessionStorage.setItem('passflow_last_event_id', selectedEvent.id);
    }

    startTransition(async () => {
      try {
        const order = await createOrderApi({
          reservationId: reservation.id,
        });

        if (order.paymentUrl) {
          window.location.href = order.paymentUrl;
        } else {
          setErrorMessage('O gateway de pagamento não retornou uma URL válida para cobrança.');
        }
      } catch (err) {
        setErrorMessage(getRequestErrorMessage(err, 'Falha ao iniciar pagamento'));
      }
    });
  }

  const targetSectorId = reservation ? reservation.items[0]?.sectorId : selectedSectorId;

  const selectedSector: EventSector | undefined =
    selectedEvent?.sectors?.find(
      (s: any) =>
        s.id === targetSectorId ||
        s._id === targetSectorId ||
        s.name === targetSectorId
    ) || selectedEvent?.sectors?.[0];

  const activeItems = reservation?.items ?? (mapSeats.length ? mapSeats : null);
  const activeSeatId = activeItems ? activeItems.map(item => item.seatId).filter(Boolean).join(', ') : selectedSeatId;
  const activeQuantity = activeItems ? activeItems.reduce((sum, item) => sum + item.quantity, 0) : activeSeatId ? 1 : quantity;

  const sectorPriceCents =
    (selectedSector?.priceCents && selectedSector.priceCents > 0)
      ? selectedSector.priceCents
      : (selectedSector as any)?.ticketBatches?.[0]?.variations?.[0]?.priceCents ??
        (typeof (selectedSector as any)?.price === 'number'
          ? (selectedSector as any).price * 100
          : 0);

  const totalCents = activeItems ? activeItems.reduce((sum, item) => {
    const sector = selectedEvent?.sectors?.find(s => s.id === item.sectorId || (s as any)._id === item.sectorId);
    return sum + (sector?.priceCents ?? 0) * item.quantity;
  }, 0) : sectorPriceCents * (activeQuantity ?? 1);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isExpired = secondsRemaining !== null && secondsRemaining <= 0;

  const renderVenueName = (venue: any) => {
    if (!venue) return '';
    return typeof venue === 'object' ? venue.name : venue;
  };

  if (isLoading) {
    return (
      <main className={styles.page}>
        <div className={styles.pageHeader}>
          <span className={styles.eyebrow}>PASSFLOW · CHECKOUT</span>
          <h1 className={styles.heading}>Checkout de Ingressos</h1>
          <p className={styles.lead}>Carregando informações do pedido...</p>
        </div>
      </main>
    );
  }

  const isStep2 = Boolean(reservation && !isExpired);

  return (
    <div className={styles.pageContainer}>
      {isStep2 && secondsRemaining !== null && (
        <div className={styles.topYellowBanner}>
          <i className="bi bi-clock-history" />
          <span>
            Tempo restante da sua reserva temporária: {formatTimer(secondsRemaining)}
          </span>
        </div>
      )}

      <main className={styles.page}>
        {!isStep2 && (
          <header className={styles.pageHeader}>
            <h1 className={styles.heading}>Checkout de Ingressos</h1>
            <p className={styles.lead}>
              Reserve suas vagas com garantia e realize o pagamento seguro via Stripe.
            </p>

            <ol className={styles.steps} aria-label="Etapas da compra">
              <li className={`${styles.step} ${styles.stepActive}`}>
                <span className={styles.stepNumber}>1</span>
                <span>Seleção e Reserva</span>
              </li>

              <li className={styles.step}>
                <span className={styles.stepNumber}>2</span>
                <span>Pagamento Seguro</span>
              </li>
            </ol>
          </header>
        )}

        {errorMessage && (
          <div style={{ marginBottom: 24 }}>
            <Alert variant="error">{errorMessage}</Alert>
          </div>
        )}

        {successMessage && (
          <div style={{ marginBottom: 24 }}>
            <Alert variant="success">{successMessage}</Alert>
          </div>
        )}

        {!isStep2 ? (
          <div className={styles.layoutGrid}>
            <div>
              <section className={styles.card} aria-label="Seleção e Reserva">
                <h2 className={styles.cardTitle}>Escolha o Setor e Quantidade</h2>
                <p className={styles.cardText}>
                  Ao clicar em reservar, seus ingressos ficarão garantidos temporariamente por tempo limitado, impedindo que outros compradores adquiram o mesmo lugar.
                </p>

                <form onSubmit={handleCreateReservation}>
                  {availableEvents.length > 1 && (
                    <Field
                      label="Evento"
                      name="eventSelect"
                      type="select"
                      value={selectedEvent?.id ?? ''}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                        const ev = availableEvents.find((item) => item.id === e.target.value);
                        if (ev) {
                          setSelectedEvent(ev);
                          if (ev.sectors && ev.sectors.length > 0) {
                            setSelectedSectorId(ev.sectors[0].id || (ev.sectors[0] as any)._id);
                          }
                        }
                      }}
                    >
                      {availableEvents.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title} ({ev.city})
                        </option>
                      ))}
                    </Field>
                  )}

                  {selectedEvent ? (
                    <div className={styles.formGrid}>
                      <Field
                        label="Setor"
                        name="sectorSelect"
                        type="select"
                        value={selectedSectorId}
                        disabled={mapSeats.length > 0}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                          setSelectedSectorId(e.target.value)
                        }
                      >
                        {selectedEvent.sectors?.map((sec: any) => (
                          <option key={sec.id || sec._id} value={sec.id || sec._id}>
                            {sec.name} — {formatCurrency(sec.priceCents ?? sec.ticketBatches?.[0]?.variations?.[0]?.priceCents ?? (sec.price ? sec.price * 100 : 0))}
                          </option>
                        ))}
                      </Field>

                      {selectedEvent.kind === 'seated' || urlSeatId ? (
                        <Field
                          label="Lugar Marcado Reservado"
                          name="seatSelect"
                          type="text"
                          placeholder="Ex.: VIP-01"
                          value={selectedSeatId}
                          disabled={mapSeats.length > 0}
                          onChange={(e) => {
                            setSelectedSeatId(e.target.value);
                            setQuantity(1);
                          }}
                        />
                      ) : null}

                      <Field
                        label={
                          selectedSeatId
                            ? 'Quantidade (1 por assento marcado)'
                            : 'Quantidade de Ingressos (máx 10)'
                        }
                        name="quantitySelect"
                        type="number"
                        min={1}
                        max={mapSeats.length || (selectedSeatId ? 1 : 10)}
                        value={mapSeats.length || (selectedSeatId ? 1 : quantity)}
                        disabled={Boolean(selectedSeatId)}
                        onChange={(e) =>
                          setQuantity(Math.min(10, Math.max(1, Number(e.target.value))))
                        }
                      />

                      <div className={styles.actions}>
                        <button
                          type="submit"
                          className={styles.blackButton}
                          disabled={isPending || !selectedSectorId}
                        >
                          {isPending ? 'Reservando...' : 'Reservar Ingresso'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className={styles.cardText}>Nenhum evento disponível no momento.</p>
                  )}
                </form>
              </section>
            </div>

            <aside className={styles.summarySidebar} aria-label="Resumo da Compra">
              <div className={styles.summaryCard}>
                <div className={styles.summaryHeader}>
                  <h3 className={styles.summaryTitle}>Resumo da Compra</h3>
                  <span className={styles.previewBadge}>PRÉ-VISUALIZAÇÃO</span>
                </div>

                {selectedEvent && (
                  <div className={styles.eventPreview}>
                    <h4 className={styles.eventTitle}>{selectedEvent.title}</h4>
                    <div className={styles.eventMeta}>
                      <div className={styles.eventMetaItem}>
                        <i className="bi bi-geo-alt" aria-hidden="true" />
                        <span>{renderVenueName(selectedEvent.venue)}</span>
                      </div>
                      <div className={styles.eventMetaItem}>
                        <i className="bi bi-calendar3" aria-hidden="true" />
                        <span>{formatDate(selectedEvent.startsAt)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className={styles.grayDetailBox}>
                  <div className={styles.grayBoxCol}>
                    <span className={styles.grayLabel}>SETOR</span>
                    <span className={styles.grayValue}>{activeItems && new Set(activeItems.map(item => item.sectorId)).size > 1 ? 'Vários setores' : selectedSector?.name ?? 'Setor'}</span>
                  </div>
                  <div className={styles.grayBoxCol}>
                    <span className={styles.grayLabel}>LUGAR MARCADO RESERVADO</span>
                    {activeSeatId ? (
                      <span className={styles.blackSeatBadge}>Assento {activeSeatId}</span>
                    ) : (
                      <span className={styles.grayValue}>-</span>
                    )}
                  </div>
                  <div className={styles.grayBoxCol}>
                    <span className={styles.grayLabel}>QUANTIDADE</span>
                    <span className={styles.grayValue}>{activeQuantity} ingresso(s)</span>
                  </div>
                  <div className={styles.grayBoxCol}>
                    <span className={styles.grayLabel}>VALOR UNITÁRIO</span>
                    <span className={styles.grayValue}>{activeItems && new Set(activeItems.map(item => item.sectorId)).size > 1 ? 'Varia por setor' : formatCurrency(sectorPriceCents)}</span>
                  </div>
                </div>

                <div className={styles.priceRows}>
                  <div className={styles.priceRow}>
                    <span>
                      {activeSeatId ? `${activeQuantity}x Assento(s) (${activeSeatId})` : 'Subtotal dos ingressos'}
                    </span>
                    <strong>{formatCurrency(totalCents)}</strong>
                  </div>

                  <div className={styles.priceRow}>
                    <span>Taxa de serviço</span>
                    <span className={styles.greenText}>Grátis (R$ 0,00)</span>
                  </div>

                  <div className={styles.priceTotalRow}>
                    <span className={styles.totalLabel}>Total a pagar:</span>
                    <span className={styles.totalValue}>{formatCurrency(totalCents)}</span>
                  </div>
                </div>
              </div>

              <div className={styles.guaranteesBox}>
                <div className={styles.guaranteeItem}>
                  <i className="bi bi-shield-check" aria-hidden="true" />
                  <span>
                    {activeSeatId
                      ? `Assento ${activeSeatId} bloqueado com exclusividade no mapa`
                      : 'Garantia de assento e bloqueio de concorrência'}
                  </span>
                </div>
                <div className={styles.guaranteeItem}>
                  <i className="bi bi-ticket-perforated" aria-hidden="true" />
                  <span>Emissão imediata com QR Code dinâmico</span>
                </div>
                <div className={styles.guaranteeItem}>
                  <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                  <span>Reembolso integral disponível até 24h antes</span>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className={styles.layoutGrid}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <section className={styles.card}>
                <div className={styles.sectionHeaderTitle}>
                  <span className={styles.blackNumberSquare}>1</span>
                  <h2>DADOS DO TITULAR</h2>
                </div>
                <p className={styles.cardSubtitle}>Informe os dados de quem utilizará os ingressos.</p>

                <div className={styles.formStack}>
                  <div className={styles.formGroup}>
                    <label>NOME COMPLETO</label>
                    <input
                      type="text"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                    />
                  </div>

                  <div className={styles.formRow2Cols}>
                    <div className={styles.formGroup}>
                      <label>E-MAIL</label>
                      <input
                        type="email"
                        value={holderEmail}
                        onChange={(e) => setHolderEmail(e.target.value)}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>CPF</label>
                      <input
                        type="text"
                        value={holderCpf}
                        onChange={(e) => setHolderCpf(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup} style={{ maxWidth: '50%' }}>
                    <label>TELEFONE / CELULAR</label>
                    <input
                      type="text"
                      value={holderPhone}
                      onChange={(e) => setHolderPhone(e.target.value)}
                    />
                  </div>
                </div>
              </section>

              <section className={styles.card}>
                <h2 className={styles.cardTitleNoNum}>PAGAMENTO SEGURO (STRIPE)</h2>
                <p className={styles.cardSubtitle}>O pagamento será processado via Stripe Checkout.</p>

                <div className={styles.stripeInfoBox}>
                  <div className={styles.stripeLogoBox}>
                    <span>S</span>
                  </div>
                  <div>
                    <h4 className={styles.stripeInfoTitle}>Como funciona?</h4>
                    <p className={styles.stripeInfoText}>
                      Ao clicar em <strong>"Pagar com Stripe"</strong>, você será redirecionado para um ambiente 100% seguro para concluir seu pagamento via Cartão de Crédito ou PIX.
                    </p>
                  </div>
                </div>
              </section>
            </div>

            <aside className={styles.summarySidebar}>
              <div className={styles.summaryCardStep2}>
                <h3 className={styles.summaryTitleStep2}>Resumo do Pedido</h3>

                {selectedEvent && (
                  <div className={styles.eventPreviewStep2}>
                    <h4 className={styles.eventTitleStep2}>{selectedEvent.title}</h4>
                    <div className={styles.eventDateRow}>
                      <i className="bi bi-calendar3" />
                      <span>{formatDate(selectedEvent.startsAt)}</span>
                    </div>
                  </div>
                )}

                <div className={styles.selectedSeatsGrayBox} aria-label="Lugar Marcado Reservado">
                  <span className={styles.selectedSeatsOverline}>Lugar Marcado · Reserva Ativa</span>
                  <div className={styles.selectedSeatsText}>
                    • {activeItems && new Set(activeItems.map(item => item.sectorId)).size > 1 ? 'VÁRIOS SETORES' : selectedSector?.name?.toUpperCase() ?? 'SETOR'}
                    {activeSeatId ? ` - ASSENTOS ${activeSeatId}` : ''}
                  </div>
                  {activeSeatId && (
                    <div style={{ marginTop: 4, fontSize: '0.8rem', fontWeight: 600, color: 'rgb(17, 24, 39)' }}>
                      Assento {activeSeatId} (Bloqueado no Mapa)
                    </div>
                  )}
                </div>

                <div className={styles.priceRowsStep2}>
                  <div className={styles.priceRowStep2}>
                    <span>{activeQuantity}x Ingresso(s)</span>
                    <strong>{formatCurrency(totalCents)}</strong>
                  </div>

                  <div className={styles.priceRowStep2}>
                    <span>Taxa de Serviço</span>
                    <span>Grátis (R$ 0,00)</span>
                  </div>

                  <div className={styles.priceTotalRowStep2}>
                    <span>Total a pagar</span>
                    <strong>{formatCurrency(totalCents)}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.stripeSubmitBtn}
                  disabled={isPending}
                  onClick={handleProceedToPayment}
                >
                  <span>{isPending ? 'A processar...' : 'Pagar com Stripe'}</span>
                  <i className="bi bi-arrow-right" />
                </button>

                <button
                  type="button"
                  className={styles.cancelLinkBtn}
                  onClick={handleCancelReservation}
                >
                  Cancelar Reserva
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
