'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/providers/auth.provider';
import styles from './EventPublicPage.module.css';

interface TicketCategory {
  id: string;
  name: string;
  price: number;
}

interface DynamicSeat {
  id: string;
  realId?: string;
  number: number;
  price: number;
  available: boolean;
  accessible?: boolean;
  sectorId?: string;
  sectorName?: string;
  sectorColor?: string;
}

interface DynamicSeatRow {
  label: string;
  centerAisle?: boolean;
  seats: DynamicSeat[];
}

interface SeatMapConfig {
  totalSeats: number;
  rows: DynamicSeatRow[];
}

interface EventDetail {
  id: string;
  title: string;
  badge?: string;
  ticketType: 'MÚLTIPLOS SETORES' | 'LUGAR MARCADO' | 'SETOR ÚNICO';
  dateStr: string;
  timeStr: string;
  city: string;
  venue: string;
  startingPrice: number;
  description: string;
  extraInfo?: string;
  indicativeRating: string;
  bannerUrl?: string;
  ticketCategories?: TicketCategory[];
  seatMap?: SeatMapConfig;
}

interface ToastState {
  message: string;
  type?: 'warning' | 'error' | 'info';
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

const mockEvents: Record<string, EventDetail> = {
  '1': {
    id: '1',
    title: 'Festival de Verão 2027',
    badge: 'Esgotando',
    ticketType: 'MÚLTIPLOS SETORES',
    dateStr: '15 de jan de 2027',
    timeStr: 'Abertura dos portões às 18:00',
    city: 'Rio de Janeiro, RJ',
    venue: 'Parque Olímpico - Barra da Tijuca',
    startingPrice: 150,
    description:
      'O Festival de Verão 2027 promete ser a maior edição de todos os tempos. Reunindo grandes atrações nacionais e internacionais, o evento celebra a música, a arte e a cultura num ambiente espetacular e seguro para todos.',
    extraInfo:
      'Prepare-se para mais de 12 horas de música sem parar, ativações de marcas exclusivas, uma praça de alimentação diversificada e muitas surpresas.',
    indicativeRating: 'Classificação indicativa: 16 anos.',
    ticketCategories: [
      { id: 'sec-pista', name: 'Pista - Inteira', price: 300 },
      { id: 'sec-meia', name: 'Pista - Meia-Entrada', price: 150 },
      { id: 'sec-vip', name: 'Camarote VIP', price: 450 },
    ],
  },
  '2': {
    id: '2',
    title: 'Teatro do Rio - O Auto da Compadecida',
    ticketType: 'LUGAR MARCADO',
    dateStr: '10 de dez de 2026',
    timeStr: 'Abertura das portas às 19:30 - Início às 20:30',
    city: 'Rio de Janeiro, RJ',
    venue: 'Teatro Bradesco Rio - Barra da Tijuca',
    startingPrice: 80,
    description:
      'O clássico atemporal da literatura brasileira, O Auto da Compadecida, ganha vida numa montagem teatral imperdível.',
    indicativeRating: 'Classificação indicativa: 12 anos.',
    seatMap: {
      totalSeats: 36,
      rows: [
        {
          label: 'A',
          centerAisle: true,
          seats: Array.from({ length: 10 }, (_, i) => ({
            id: `A${i + 1}`,
            realId: `seat-a${i + 1}`,
            number: i + 1,
            price: 120,
            available: i !== 0 && i !== 4,
            sectorId: 'sec-camarote',
            sectorName: 'Camarote',
          })),
        },
        {
          label: 'B',
          centerAisle: true,
          seats: Array.from({ length: 10 }, (_, i) => ({
            id: `B${i + 1}`,
            realId: `seat-b${i + 1}`,
            number: i + 1,
            price: 100,
            available: i !== 1,
            sectorId: 'sec-vip',
            sectorName: 'Plateia VIP',
          })),
        },
        {
          label: 'C',
          centerAisle: true,
          seats: Array.from({ length: 10 }, (_, i) => ({
            id: `C${i + 1}`,
            realId: `seat-c${i + 1}`,
            number: i + 1,
            price: 80,
            available: true,
            sectorId: 'sec-geral',
            sectorName: 'Plateia Geral',
          })),
        },
      ],
    },
  },
  '3': {
    id: '3',
    title: 'Show Exclusivo - Acústico',
    ticketType: 'SETOR ÚNICO',
    dateStr: '20 de nov de 2026',
    timeStr: 'Abertura dos portões às 19:00',
    city: 'São Paulo, SP',
    venue: 'Espaço Unimed - Barra Funda',
    startingPrice: 120,
    description:
      'Um show acústico intimista e exclusivo reunindo os maiores sucessos em arranjos inéditos.',
    indicativeRating: 'Classificação indicativa: 14 anos.',
    ticketCategories: [
      { id: 'sec-pista', name: 'Entrada Geral - Inteira', price: 240 },
      { id: 'sec-meia', name: 'Entrada Geral - Meia-Entrada', price: 120 },
    ],
  },
};

function transformBackendEvent(raw: any): EventDetail {
  const isSeated = raw.kind === 'seated';
  const isSingleSector = !isSeated && raw.sectors?.length === 1;

  let ticketType: 'MÚLTIPLOS SETORES' | 'LUGAR MARCADO' | 'SETOR ÚNICO' = 'MÚLTIPLOS SETORES';
  if (isSeated) ticketType = 'LUGAR MARCADO';
  else if (isSingleSector) ticketType = 'SETOR ÚNICO';

  const dateObj = new Date(raw.startsAt || Date.now());
  const dateStr = dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = `Abertura às ${dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;

  const prices = (raw.sectors || []).map((s: any) => (s.priceCents || 0) / 100);
  const startingPrice = prices.length > 0 ? Math.min(...prices) : 0;

  const ticketCategories = (raw.sectors || []).map((s: any) => ({
    id: s.id || s._id || s.name,
    name: s.name,
    price: (s.priceCents || 0) / 100,
  }));

  let seatMap;
  if (isSeated && raw.sectors) {
    const rowsMap: Record<string, any[]> = {};

    raw.sectors.forEach((sector: any) => {
      const sectorId = sector.id || sector._id || sector.name;
      (sector.seats || []).forEach((seat: any) => {
        const rowLabel = seat.row || 'A';
        if (!rowsMap[rowLabel]) rowsMap[rowLabel] = [];

        rowsMap[rowLabel].push({
          id: seat.code || seat.id || `${rowLabel}${seat.number}`,
          realId: seat.id || seat._id || seat.code,
          number: seat.number,
          price: (sector.priceCents || 0) / 100,
          available: seat.available !== false,
          accessible: seat.accessible === true,
          sectorId: sectorId,
          sectorName: sector.name,
        });
      });
    });

    seatMap = {
      totalSeats: Object.values(rowsMap).reduce((acc, seats) => acc + seats.length, 0),
      rows: Object.entries(rowsMap).map(([label, seats]) => ({
        label,
        centerAisle: seats.length > 5,
        seats,
      })),
    };
  }

  const city = raw.venue?.city || raw.city || raw.address?.city || 'Cidade não informada';
  const venueName = raw.venue?.name || raw.venue || 'Local não informado';

  return {
    id: raw.id || raw._id,
    title: raw.title,
    badge: raw.badge,
    ticketType,
    dateStr,
    timeStr,
    city,
    venue: typeof venueName === 'object' ? venueName.name : venueName,
    startingPrice,
    description: raw.description || '',
    extraInfo: raw.extraInfo || '',
    indicativeRating: raw.indicativeRating || 'Classificação Livre',
    bannerUrl: raw.imageUrl
      ? (raw.imageUrl.startsWith('http') ? raw.imageUrl : `${API_URL}${raw.imageUrl}`)
      : undefined,
    ticketCategories,
    seatMap,
  };
}

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const eventIdParam = (params?.id as string) || '1';
  const eventId = eventIdParam.replace('mock-', '');

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedSeats, setSelectedSeats] = useState<DynamicSeat[]>([]);
  const [tempSelectedSeats, setTempSelectedSeats] = useState<DynamicSeat[]>([]);
  const [isSeatMapOpen, setIsSeatMapOpen] = useState<boolean>(false);
  const [takenSeats, setTakenSeats] = useState<Set<string>>(new Set());

  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const triggerToast = (message: string, type: 'warning' | 'error' | 'info' = 'warning') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    async function loadEvent() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/events/${eventId}`);
        if (res.ok) {
          const rawData = await res.json();
          const payload = rawData.data || rawData;

          if (payload.kind || payload.startsAt || payload.title) {
            setEvent(transformBackendEvent(payload));
          } else {
            setEvent(payload);
          }
        } else {
          setEvent(mockEvents[eventId] || mockEvents['1']);
        }
      } catch (err) {
        setEvent(mockEvents[eventId] || mockEvents['1']);
      } finally {
        setLoading(false);
      }
    }
    loadEvent();
  }, [eventId]);

  const handleQuantityChange = (catId: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[catId] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [catId]: next };
    });
  };

  const handleOpenSeatMap = async () => {
    try {
      const response = await fetch(`${API_URL}/inventory/events/${eventId}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Estoque indisponível');
      const data = await response.json();
      const availability = data.data || data;
      if (!Array.isArray(availability.takenSeats) || !availability.sectors?.length) throw new Error('Estoque indisponível');
      const taken = new Set<string>(availability.takenSeats.map((s: { sectorId: string; seatCode: string }) => `${s.sectorId}::${s.seatCode}`));
      setTakenSeats(taken);
      setTempSelectedSeats(selectedSeats.filter(seat => !taken.has(`${seat.sectorId}::${seat.id}`)));
      setIsSeatMapOpen(true);
    } catch {
      triggerToast('Não foi possível consultar a disponibilidade dos assentos. Tente novamente.', 'error');
    }
  };

  const toggleSeatInMap = (seat: DynamicSeat) => {
    if (!seat.available || takenSeats.has(`${seat.sectorId}::${seat.id}`)) return;

    setTempSelectedSeats((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        return prev.filter((s) => s.id !== seat.id);
      }
      if (prev.length >= 4) {
        triggerToast('Máximo de 4 assentos por pessoa.', 'warning');
        return prev;
      }
      return [...prev, seat];
    });
  };

  const handleConfirmSeatSelection = () => {
    setSelectedSeats([...tempSelectedSeats]);
    setIsSeatMapOpen(false);
  };

  const totalAmount = useMemo(() => {
    if (!event) return 0;

    if (event.ticketType === 'LUGAR MARCADO') {
      return selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
    }

    if (!event.ticketCategories) return 0;
    return event.ticketCategories.reduce((acc, cat) => {
      const qty = quantities[cat.id] || 0;
      return acc + qty * cat.price;
    }, 0);
  }, [event, quantities, selectedSeats]);

  const handlePurchaseClick = () => {
    if (totalAmount <= 0) {
      triggerToast('Por favor, selecione ao menos um ingresso para continuar.', 'warning');
      return;
    }

    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (!event) return;

    const queryParams = new URLSearchParams();
    queryParams.set('eventId', event.id);

    if (event.ticketType === 'LUGAR MARCADO') {
      if (!selectedSeats.length) { triggerToast('Selecione pelo menos um assento.'); return; }
      for (const seat of selectedSeats) {
        queryParams.append('seat', JSON.stringify({ sectorId: seat.sectorId, seatId: seat.realId || seat.id }));
      }
    } else {
      const selectedCategoryEntry = Object.entries(quantities).find(([_, qty]) => qty > 0);
      if (selectedCategoryEntry) {
        const [sectorId, qty] = selectedCategoryEntry;
        queryParams.set('sectorId', sectorId);
        queryParams.set('quantity', String(qty));
      } else if (event.ticketCategories && event.ticketCategories.length > 0) {
        queryParams.set('sectorId', event.ticketCategories[0].id);
        queryParams.set('quantity', '1');
      }
    }

    router.push(`/checkout?${queryParams.toString()}`);
  };

  const getBadgeStyle = (ticketType: string) => {
    const t = ticketType.toUpperCase();
    if (t.includes('LUGAR MARCADO')) return styles.badgePurple;
    if (t.includes('SETOR ÚNICO') || t.includes('SETOR UNICO')) return styles.badgeBlue;
    return styles.badgeGreen;
  };

  if (loading) {
    return (
      <div className={styles.loadingWrapper}>
        <div className={styles.spinner} />
        <span className={styles.loadingText}>Carregando detalhes do evento...</span>
      </div>
    );
  }

  if (!event) return null;

  const isLugarMarcado = event.ticketType === 'LUGAR MARCADO';

  return (
    <div className={styles.pageWrapper}>
      {toast && (
        <div className={styles.toastContainer}>
          <div className={styles.toastBox}>
            <div className={styles.toastContent}>
              <div className={styles.toastIcon}>
                <i className="bi bi-exclamation-triangle-fill" />
              </div>
              <span className={styles.toastText}>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className={styles.toastCloseBtn}
            >
              <i className="bi bi-x-lg" />
            </button>
          </div>
        </div>
      )}

      {/* HERO BANNER DO EVENTO */}
      <div className={styles.heroBanner}>
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt={event.title} className={styles.bannerImage} />
        ) : (
          <svg width="72" height="58" viewBox="0 0 50 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.placeholderIcon}>
            <path d="M 25.1513 39.9964 C 17.8268 39.9964 C 10.5024 39.9964 C 3.17796 39.9964 C 2.82017 39.9964 C 2.45775 39.9964 C 2.09842 39.9628 C 0.26474 39.8074 -0.472433 38.6858 0.309464 37.1694 C 0.988033 35.8602 1.72829 34.5847 2.44696 33.2895 C 5.8398 27.1913 9.23265 21.0939 12.6255 14.9975 C 12.7304 14.8113 12.8399 14.6251 12.9617 14.4473 C 13.8161 13.2039 15.2041 13.0289 16.2975 14.1014 C 17.0686 14.8519 17.7209 15.6948 18.4088 16.5083 C 21.9044 20.6557 25.4001 24.8049 28.8957 28.9559 C 30.4225 30.7622 32.3456 30.8602 34.1392 29.236 C 35.0291 28.4295 35.8989 27.602 36.7995 26.8025 C 38.4235 25.3603 40.2664 25.4471 41.5927 27.1287 C 44.2545 30.5031 46.8501 33.9224 49.4579 37.3304 C 49.6617 37.5978 49.8179 37.8927 49.9206 38.2042 C 50.1735 38.9869 49.8157 39.6169 48.9413 39.8256 C 48.393 39.9447 47.8301 39.9998 47.2665 39.9989 C 39.8988 40.0006 32.5271 40.0029 25.1513 39.9964 Z" fill="currentColor"/>
          </svg>
        )}
      </div>

      {/* CONTEÚDO PRINCIPAL */}
      <main className={styles.mainContainer}>
        {/* COLUNA DA ESQUERDA */}
        <div className={styles.leftColumn}>
          <div className={styles.badgesRow}>
            {event.badge && (
              <span className={styles.badgeOrange}>
                <i className="bi bi-fire" />
                {event.badge}
              </span>
            )}
            <span className={`${styles.badgeBase} ${getBadgeStyle(event.ticketType)}`}>
              {event.ticketType}
            </span>
          </div>

          <h1 className={styles.eventTitle}>{event.title}</h1>

          <div className={styles.infoCardsGrid}>
            <div className={styles.infoCard}>
              <div className={styles.infoIconWrapper}>
                <i className="bi bi-calendar4-event" />
              </div>
              <div className={styles.infoTextGroup}>
                <h3 className={styles.infoCardTitle}>{event.dateStr}</h3>
                <p className={styles.infoCardSubtext}>{event.timeStr}</p>
              </div>
            </div>

            <div className={styles.infoCard}>
              <div className={styles.infoIconWrapper}>
                <i className="bi bi-geo-alt" />
              </div>
              <div className={styles.infoTextGroup}>
                <h3 className={styles.infoCardTitle}>{event.city}</h3>
                <p className={styles.infoCardSubtext}>{event.venue}</p>
              </div>
            </div>
          </div>

          <div className={styles.aboutSection}>
            <h2 className={styles.aboutTitle}>Sobre o evento</h2>
            <p className={styles.aboutParagraph}>{event.description}</p>
            {event.extraInfo && (
              <p className={styles.aboutParagraph}>{event.extraInfo}</p>
            )}
            <p className={styles.ratingText}>{event.indicativeRating}</p>
          </div>
        </div>

        {/* COLUNA DA DIREITA: PAINEL DE COMPRA */}
        <div className={styles.rightColumn}>
          <div className={styles.checkoutCard}>
            <div className={styles.priceHeader}>
              <span className={styles.priceLabel}>INGRESSOS A PARTIR DE</span>
              <span className={styles.priceValue}>
                R$ {event.startingPrice.toFixed(2).replace('.', ',')}
              </span>
            </div>

            {!isLugarMarcado && event.ticketCategories && (
              <>
                <hr className={styles.cardDivider} />
                <div className={styles.categoriesList}>
                  {event.ticketCategories.map((cat) => {
                    const qty = quantities[cat.id] || 0;
                    return (
                      <div key={cat.id} className={styles.categoryRow}>
                        <div className={styles.categoryInfo}>
                          <h4 className={styles.categoryName}>{cat.name}</h4>
                          <span className={styles.categoryPrice}>
                            R$ {cat.price.toFixed(2).replace('.', ',')}
                          </span>
                        </div>

                        <div className={styles.stepperContainer}>
                          <button
                            type="button"
                            onClick={() => handleQuantityChange(cat.id, -1)}
                            className={styles.stepperBtn}
                          >
                            -
                          </button>
                          <span className={styles.stepperCount}>{qty}</span>
                          <button
                            type="button"
                            onClick={() => handleQuantityChange(cat.id, 1)}
                            className={styles.stepperBtn}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {isLugarMarcado && (
              <div className={styles.seatSelectionGroup}>
                <button
                  type="button"
                  onClick={handleOpenSeatMap}
                  className={styles.seatMapTriggerBtn}
                >
                  <i className="bi bi-map" />
                  <span>Escolher no Mapa</span>
                </button>

                {selectedSeats.length === 0 ? (
                  <div className={styles.emptySeatsBox}>
                    <span>Nenhum Assento Selecionado</span>
                  </div>
                ) : (
                  <div className={styles.selectedSeatsList}>
                    {selectedSeats.map((seat) => (
                      <div key={seat.id} className={styles.selectedSeatRow}>
                        <span className={styles.seatLabel}>
                          {seat.sectorName ? `${seat.sectorName} - ` : ''}Assento {seat.id}
                        </span>
                        <span className={styles.seatPrice}>
                          R$ {seat.price.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!isLugarMarcado && <hr className={styles.cardDivider} />}

            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalValue}>
                R$ {totalAmount.toFixed(2).replace('.', ',')}
              </span>
            </div>

            <button
              type="button"
              onClick={handlePurchaseClick}
              className={styles.buyButton}
            >
              Comprar Ingressos
            </button>
          </div>
        </div>
      </main>

      {/* MODAL 1: MAPA DE ASSENTOS DINÂMICO */}
      {isSeatMapOpen && event.seatMap && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitleGroup}>
                <h3>Selecione seus assentos</h3>
                <p>Máximo de 4 assentos por pessoa.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsSeatMapOpen(false)}
                className={styles.modalCloseBtn}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <div className={styles.stageBanner}>PALCO</div>

            <div className={styles.seatsGridBody}>
              {event.seatMap.rows.map((row) => {
                const midPoint = Math.ceil(row.seats.length / 2);
                const leftSeats = row.centerAisle ? row.seats.slice(0, midPoint) : row.seats;
                const rightSeats = row.centerAisle ? row.seats.slice(midPoint) : [];

                return (
                  <div key={row.label} className={styles.seatRowWrapper}>
                    <span className={styles.rowLabel}>{row.label}</span>

                    {[leftSeats, rightSeats].filter(group => group.length > 0).map((group, groupIndex) => (
                      <div className={styles.seatsGroup} key={groupIndex}>
                        {group.map((seat) => {
                          const isSelected = tempSelectedSeats.some((s) => s.id === seat.id);
                          const isUnavailable = !seat.available || takenSeats.has(`${seat.sectorId}::${seat.id}`);

                          let seatClass = styles.seatAvailable;
                          if (isUnavailable) seatClass = styles.seatDisabled;
                          else if (isSelected) seatClass = styles.seatSelected;

                          return (
                            <button
                              key={seat.id}
                              type="button"
                              disabled={isUnavailable}
                              onClick={() => toggleSeatInMap(seat)}
                              className={`${styles.seatButton} ${seatClass} ${seat.accessible ? styles.seatAccessible : ''}`}
                              aria-label={`Assento ${seat.id}${seat.accessible ? ', acessível para PcD' : ''}${isUnavailable ? ', indisponível' : ''}`}
                              aria-pressed={isSelected}
                              title={`Assento ${seat.id}${seat.accessible ? ' — acessível para PcD' : ''}`}
                            >
                              {seat.number}
                              {seat.accessible && <span className={styles.accessibleBadge} aria-hidden="true">♿</span>}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            <div className={styles.modalFooter}>
              <div className={styles.legendGroup}>
                <div className={styles.legendItem}>
                  <span className={`${styles.legendDot} ${styles.dotFree}`} />
                  <span>Livre</span>
                </div>
                <div className={styles.legendItem}>
                  <span className={`${styles.legendDot} ${styles.dotTaken}`} />
                  <span>Indisponível</span>
                </div>
                <div className={styles.legendItem}>
                  <span className={`${styles.legendDot} ${styles.dotSelected}`} />
                  <span>Selecionado</span>
                </div>
                <div className={styles.legendItem}>
                  <span className={styles.accessibleLegend} aria-hidden="true">♿</span>
                  <span>Acessível (PcD)</span>
                </div>
              </div>

              <div className={styles.modalFooterAction}>
                <span className={styles.selectedCountText}>
                  {tempSelectedSeats.length} / 4 Selecionados
                </span>
                <button
                  type="button"
                  onClick={handleConfirmSeatSelection}
                  className={styles.confirmSeatsBtn}
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EXIGIR AUTENTICAÇÃO */}
      {showAuthModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.authModalContent}>
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              className={styles.authCloseBtn}
            >
              <i className="bi bi-x-lg" />
            </button>

            <div className={styles.lockIconBox}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8 11V7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>

            <div className={styles.authTextGroup}>
              <h3>Inicie sessão para continuar</h3>
              <p>Para garantir a segurança da sua compra, você precisa entrar na sua conta no PassFlow.</p>
            </div>

            <div className={styles.authButtonsStack}>
              <Link
                href={`/login?redirect=/events/${eventId}`}
                className={styles.authLoginBtn}
              >
                Entrar na conta
              </Link>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className={styles.authCancelBtn}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
