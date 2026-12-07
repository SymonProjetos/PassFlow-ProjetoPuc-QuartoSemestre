'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './home.module.css';

import { useLocation } from '@/providers/location.provider';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { homeRouteForRole } from '@/utils/enums/user-role.enum';

interface EventItem {
  id?: string;
  _id?: string;
  title: string;
  category?: string;
  date?: string;
  startDate?: string;
  location?: string;
  city?: string;
  state?: string;
  address?: { city?: string; state?: string };
  venue?: { city?: string; state?: string; name?: string };
  price?: string | number;
  minPrice?: number;
  ticketType?: string;
  badge?: string;
  isFeatured?: boolean;
  soldCount?: number;
  totalCapacity?: number;
  availableQuantity?: number | null;
  imageUrl?: string;
}

const CATEGORIES = ['Todos', 'Shows', 'Teatros', 'Festivais', 'Cinemas'];
const TICKET_TYPES_LIST = ['Todos os Setores', 'Múltiplos Setores', 'Lugar Marcado', 'Setor Único'];
const AVAILABLE_STATES = [
  'Todos os Estados', 'São Paulo (SP)', 'Rio de Janeiro (RJ)', 'Minas Gerais (MG)',
  'Distrito Federal (DF)', 'Bahia (BA)', 'Ceará (CE)', 'Paraná (PR)',
  'Pernambuco (PE)', 'Rio Grande do Sul (RS)', 'Goiás (GO)', 'Pará (PA)',
  'Santa Catarina (SC)', 'Espírito Santo (ES)', 'Maranhão (MA)', 'Amazonas (AM)',
];

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

function getTodayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function isPastEventDate(dateStr?: string): boolean {
  if (!dateStr) return false;
  const isoMatch = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!isoMatch) return false;
  return isoMatch[1] < getTodayIsoDate();
}

function formatEventDate(dateStr?: string): string {
  if (!dateStr) return 'Data a definir';
  if (dateStr.includes(' de ')) return dateStr;

  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

      if (months[monthIdx]) {
        return `${day} de ${months[monthIdx]} de ${year}`;
      }
    }
  } catch {
    return dateStr;
  }
  return dateStr;
}

function getTicketTypeBadgeStyle(type?: string): { className: string; label: string } {
  const t = (type || '').toUpperCase().trim();

  if (t.includes('LUGAR MARCADO')) {
    return { className: `${styles.ticketBadge} ${styles.badgeReserved}`, label: 'LUGAR MARCADO' };
  }
  if (t.includes('SETOR ÚNICO') || t.includes('SETOR UNICO')) {
    return { className: `${styles.ticketBadge} ${styles.badgeSingle}`, label: 'SETOR ÚNICO' };
  }

  return { className: `${styles.ticketBadge} ${styles.badgeDefault}`, label: 'MÚLTIPLOS SETORES' };
}

const EventCard = ({ event, index }: { event: EventItem; index: number }) => {
  const eventId = event.id || event._id || index.toString();
  const rawDate = event.date || event.startDate;
  const formattedDate = formatEventDate(rawDate);

  const city = event.city || event.address?.city || event.venue?.city || '';
  const state = event.state || event.address?.state || event.venue?.state || '';
  const locName = event.location || event.venue?.name || '';

  let eventLoc = 'Local a definir';
  if (city && state) {
    eventLoc = `${city}, ${state}`;
  } else if (locName) {
    eventLoc = locName;
  } else if (city || state) {
    eventLoc = city || state;
  }

  const rawPrice = event.price || (event.minPrice ? event.minPrice : 'XX,XX');
  const displayPrice =
    typeof rawPrice === 'string' && rawPrice.includes('R$') ? rawPrice : `R$ ${rawPrice}`;

  const badgeInfo = getTicketTypeBadgeStyle(event.ticketType);
  const isEsgotando = event.badge === 'Esgotando';

  return (
    <Link href={`/events/${eventId}`} className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.cardImageContainer}>
          {event.imageUrl ? (
            <img
              src={event.imageUrl}
              alt={event.title}
              className={styles.cardImage}
            />
          ) : (
            <svg
              width="44"
              height="36"
              viewBox="0 0 50 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={styles.cardPlaceholderIcon}
            >
              <circle cx="35.5" cy="10.5" r="3.5" fill="currentColor" opacity="0.7" />
              <path
                d="M 25.1513 39.9964 C 17.8268 39.9964 10.5024 39.9964 3.17796 39.9964 C 2.82017 39.9964 2.45775 39.9964 2.09842 39.9628 C 0.26474 39.8074 -0.472433 38.6858 0.309464 37.1694 C 0.988033 35.8602 1.72829 34.5847 2.44696 33.2895 C 5.8398 27.1913 9.23265 21.0939 12.6255 14.9975 C 12.7304 14.8113 12.8399 14.6251 12.9617 14.4473 C 13.8161 13.2039 15.2041 13.0289 16.2975 14.1014 C 17.0686 14.8519 17.7209 15.6948 18.4088 16.5083 C 21.9044 20.6557 25.4001 24.8049 28.8957 28.9559 C 30.4225 30.7622 32.3456 30.8602 34.1392 29.236 C 35.0291 28.4295 35.8989 27.602 36.7995 26.8025 C 38.4235 25.3603 40.2664 25.4471 41.5927 27.1287 C 44.2545 30.5031 46.8501 33.9224 49.4579 37.3304 C 49.6617 37.5978 49.8179 37.8927 49.9206 38.2042 C 50.1735 38.9869 49.8157 39.6169 48.9413 39.8256 C 48.393 39.9447 47.8301 39.9998 47.2665 39.9989 C 39.8988 40.0006 32.5271 40.0029 25.1513 39.9964 Z"
                fill="currentColor"
              />
            </svg>
          )}

          {event.badge && (
            <div
              className={`${styles.cardBadge} ${isEsgotando ? styles.cardBadgeUrgent : ''}`}
            >
              <i className="bi bi-fire"></i>
              <span>{event.badge}</span>
            </div>
          )}
        </div>

        <div className={styles.cardContent}>
          <div className={badgeInfo.className}>
            <span>{badgeInfo.label}</span>
          </div>

          <h3 className={styles.cardTitle}>
            {event.title}
          </h3>

          <div className={styles.cardMeta}>
            <i className="bi bi-calendar4-event"></i>
            <span>{formattedDate}</span>
          </div>

          <div className={styles.cardMeta}>
            <i className="bi bi-geo-alt"></i>
            <span>{eventLoc}</span>
          </div>
        </div>
      </div>

      <div className={styles.cardPrice}>
        <span>A partir de</span>
        <span className={styles.cardPriceValue}>{displayPrice}</span>
      </div>
    </Link>
  );
};

export default function Home() {
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string>('Todos');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const { selectedState: selectedStateHeader, setSelectedState } = useLocation();
  const { user, ready } = useAuth();
  const router = useRouter();

  const isCustomerLoggedIn = Boolean(user && user.role === 'customer');

  const destinoDoPerfil = user ? homeRouteForRole(user.role) : null;
  const redirecionarDaHome = destinoDoPerfil !== null && destinoDoPerfil !== AppRoutes.HOME;
  useEffect(() => {
    if (ready && redirecionarDaHome && destinoDoPerfil) router.replace(destinoDoPerfil);
  }, [ready, redirecionarDaHome, destinoDoPerfil, router]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterTicketType, setFilterTicketType] = useState<string>('');
  const [filterStateModal, setFilterStateModal] = useState<string>('');
  const [filterDateModal, setFilterDateModal] = useState<string>('');

  const [isStateModalDropdownOpen, setIsStateModalDropdownOpen] = useState<boolean>(false);
  const [isTicketTypeDropdownOpen, setIsTicketTypeDropdownOpen] = useState<boolean>(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState<boolean>(false);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    if (filterDateModal) {
      const [y, m, d] = filterDateModal.split('-').map(Number);
      if (y && m && d) return new Date(y, m - 1, d);
    }
    return new Date();
  });

  const toIsoDate = (year: number, monthIndex: number, day: number) => {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const formatDisplayDate = (isoDate: string) => {
    if (!isoDate) return 'dd/mm/aaaa';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    const year = parts[0];
    const monthIdx = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return months[monthIdx] ? `${day} de ${months[monthIdx]} de ${year}` : `${parts[2]}/${parts[1]}/${year}`;
  };

  const toggleTicketTypeDropdown = () => {
    setIsTicketTypeDropdownOpen((prev) => !prev);
    setIsStateModalDropdownOpen(false);
    setIsDatePickerOpen(false);
  };

  const toggleStateModalDropdown = () => {
    setIsStateModalDropdownOpen((prev) => !prev);
    setIsTicketTypeDropdownOpen(false);
    setIsDatePickerOpen(false);
  };

  const toggleDatePicker = () => {
    setIsDatePickerOpen((prev) => {
      const next = !prev;
      if (next && filterDateModal) {
        const [y, m, d] = filterDateModal.split('-').map(Number);
        if (y && m && d) setCalendarMonth(new Date(y, m - 1, d));
      }
      return next;
    });
    setIsTicketTypeDropdownOpen(false);
    setIsStateModalDropdownOpen(false);
  };

  const closeAllModalDropdowns = () => {
    setIsTicketTypeDropdownOpen(false);
    setIsStateModalDropdownOpen(false);
    setIsDatePickerOpen(false);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterTicketType.trim() !== '' && filterTicketType !== 'Todos os Setores') count++;
    if (filterStateModal.trim() !== '' && filterStateModal !== 'Todos os Estados') count++;
    if (filterDateModal.trim() !== '') count++;
    return count;
  }, [filterTicketType, filterStateModal, filterDateModal]);

  const fetchEvents = async (query = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (isCustomerLoggedIn) params.set('from', getTodayIsoDate());

      const qs = params.toString();
      const url = qs ? `${API_URL}/events?${qs}` : `${API_URL}/events`;

      const res = await fetch(url);

      if (res.ok) {
        const data = await res.json();

        const rawEvents = Array.isArray(data)
          ? data
          : (data?.items || data?.data || data?.events || []);

        const formattedEvents = rawEvents.map((item: any) => {
          const minPrice = item.sectors && item.sectors.length > 0
            ? Math.min(...item.sectors.map((s: any) => s.priceCents)) / 100
            : 0;

          const ticketType = item.kind === 'seated'
            ? 'Lugar Marcado'
            : item.sectors && item.sectors.length === 1
              ? 'Setor Único'
              : 'Múltiplos Setores';

          let totalCapacity = item.totalCapacity || 0;
          let soldCount = item.soldCount ?? item.ticketsSold ?? item.totalSold ?? item.ordersCount ?? 0;
          let availableQuantity: number | null = item.availableQuantity ?? item.remainingTickets ?? null;

          if (item.sectors && Array.isArray(item.sectors)) {
            if (!totalCapacity) {
              totalCapacity = item.sectors.reduce((acc: number, s: any) => acc + (Number(s.capacity) || 0), 0);
            }
            if (availableQuantity === null) {
              const sectorsAvailable = item.sectors.reduce((acc: number, s: any) => {
                if (typeof s.availableQuantity === 'number') return acc + s.availableQuantity;
                if (typeof s.capacity === 'number' && typeof s.soldCount === 'number') {
                  return acc + Math.max(0, s.capacity - s.soldCount);
                }
                return acc;
              }, 0);
              if (sectorsAvailable > 0 || totalCapacity > 0) {
                availableQuantity = sectorsAvailable;
              }
            }
          }

          const percentRemaining = (totalCapacity > 0 && availableQuantity !== null)
            ? (availableQuantity / totalCapacity) * 100
            : null;

          let badge = item.badge;
          if (!badge) {
            if (
              item.isNearlySoldOut ||
              (availableQuantity !== null && availableQuantity > 0 && availableQuantity <= 30) ||
              (percentRemaining !== null && percentRemaining <= 20 && availableQuantity !== null && availableQuantity > 0)
            ) {
              badge = 'Esgotando';
            } else if (soldCount >= 50) {
              badge = 'Mais Vendido';
            } else if (item.isFeatured || soldCount > 0) {
              badge = 'Alta Procura';
            }
          }

          const isFeatured = Boolean(
            item.isFeatured || item.featured || badge === 'Esgotando' || soldCount > 0
          );

          return {
            id: item.id || item._id,
            title: item.title,
            category: item.category,
            date: item.startsAt,
            venue: item.venue,
            minPrice: minPrice,
            ticketType: ticketType,
            soldCount: soldCount,
            totalCapacity: totalCapacity,
            availableQuantity: availableQuantity,
            isFeatured: isFeatured,
            badge: badge,
            imageUrl: item.imageUrl
              ? (item.imageUrl.startsWith('http') ? item.imageUrl : `${API_URL}${item.imageUrl}`)
              : undefined,
          };
        });

        setAllEvents(formattedEvents);
      } else {
        setAllEvents([]);
      }
    } catch (error) {
      console.error('Erro ao buscar eventos:', error);
      setAllEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [isCustomerLoggedIn]);

  const filteredEventsList = useMemo(() => {
    return allEvents.filter((event) => {
      if (isCustomerLoggedIn && isPastEventDate(event.date || event.startDate)) {
        return false;
      }

      const activeStateFilter = filterStateModal.trim() !== '' ? filterStateModal.trim() : selectedStateHeader;

      const city = event.city || event.address?.city || event.venue?.city || '';
      const state = event.state || event.address?.state || event.venue?.state || '';
      const locationName = event.location || event.venue?.name || '';

      if (activeStateFilter !== 'Todos os Estados' && activeStateFilter.trim() !== '') {
        const match = activeStateFilter.match(/\(([^)]+)\)/);
        const stateCode = match ? match[1].toLowerCase() : activeStateFilter.toLowerCase().trim();
        const stateName = activeStateFilter.split('(')[0].trim().toLowerCase();

        const eventLocString = `${locationName} ${city} ${state}`.toLowerCase();
        const eventStateCode = state.toLowerCase();

        const matchesState = eventStateCode === stateCode || eventLocString.includes(stateCode) || eventLocString.includes(stateName);
        if (!matchesState) return false;
      }

      if (activeCategory !== 'Todos') {
        const catTarget = activeCategory.toLowerCase();
        const eventCat = (event.category || '').toLowerCase();
        const eventTitle = event.title.toLowerCase();

        const matchesCategory =
          eventCat === catTarget ||
          (catTarget === 'shows' && (eventCat.includes('show') || eventTitle.includes('show'))) ||
          (catTarget === 'teatros' && (eventCat.includes('teatro') || eventTitle.includes('teatro'))) ||
          (catTarget === 'festivais' && (eventCat.includes('festival') || eventTitle.includes('festival'))) ||
          (catTarget === 'cinemas' && (eventCat.includes('cinema') || eventTitle.includes('cine') || eventTitle.includes('filme')));

        if (!matchesCategory) return false;
      }

      if (filterTicketType.trim() !== '' && filterTicketType !== 'Todos os Setores') {
        const normalize = (str: string) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
        const target = normalize(filterTicketType);
        const eventType = normalize(event.ticketType || '');

        if (!eventType.includes(target) && !target.includes(eventType)) {
          return false;
        }
      }

      if (filterDateModal.trim() !== '') {
        const eventDateStr = event.date || event.startDate || '';
        if (!eventDateStr.includes(filterDateModal)) return false;
      }

      if (searchQuery.trim() !== '') {
        if (!event.title.toLowerCase().includes(searchQuery.toLowerCase().trim())) return false;
      }

      return true;
    });
  }, [allEvents, isCustomerLoggedIn, selectedStateHeader, activeCategory, filterStateModal, filterTicketType, filterDateModal, searchQuery]);

  const { featuredEvents, otherEvents } = useMemo(() => {
    const sortedByPopularity = [...filteredEventsList].sort((a, b) => {
      const getBadgePriority = (badge?: string) => {
        if (badge === 'Esgotando') return 600;
        if (badge === 'Mais Vendido') return 500;
        if (badge === 'Alta Procura') return 400;
        return 0;
      };

      const aScore = (a.isFeatured ? 1000 : 0) + getBadgePriority(a.badge) + (a.soldCount || 0);
      const bScore = (b.isFeatured ? 1000 : 0) + getBadgePriority(b.badge) + (b.soldCount || 0);
      return bScore - aScore;
    });

    const finalFeatured = sortedByPopularity.slice(0, 4);
    const featuredIds = new Set(finalFeatured.map((e, idx) => e.id || e._id || idx.toString()));

    const remaining = filteredEventsList.filter((e, idx) => !featuredIds.has(e.id || e._id || idx.toString()));

    return {
      featuredEvents: finalFeatured,
      otherEvents: remaining,
    };
  }, [filteredEventsList]);

  const handleApplyFilters = () => {
    setShowFilters(false);
    closeAllModalDropdowns();
    fetchEvents(searchQuery);
  };

  const handleClearFilters = () => {
    setFilterTicketType('');
    setFilterStateModal('');
    setFilterDateModal('');
    setSearchQuery('');
    setSelectedState('Todos os Estados');
    setActiveCategory('Todos');
    closeAllModalDropdowns();
    fetchEvents('');
  };

  if (redirecionarDaHome) return null;

  const year = calendarMonth.getFullYear();
  const monthIndex = calendarMonth.getMonth();
  const monthLabel = calendarMonth.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  const firstDayOfMonth = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const todayIso = (() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  })();

  const calendarCells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarCells.push({ day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push({ day: d, iso: toIsoDate(year, monthIndex, d) });
  }

  return (
    <div className={styles.container}>
      <section className={styles.hero}>
        <div className={styles.heroBgContainer}>
          <div className={styles.heroBgImage} />
        </div>

        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            Encontre os melhores shows,<br />espetáculos e festivais perto de você
          </h1>

          <div className={styles.searchWrapper}>
            <div className={styles.searchBar}>
              <div className={styles.searchIcon}>
                <i className="bi bi-search"></i>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchEvents(searchQuery)}
                placeholder="Buscar eventos, shows ou artistas..."
                className={styles.searchInput}
              />
              <button
                type="button"
                onClick={() => {
                  setShowFilters(!showFilters);
                  closeAllModalDropdowns();
                }}
                className={styles.filterBtn}
              >
                <i className="bi bi-sliders"></i>
                <span>Filtros</span>
                {activeFiltersCount > 0 && (
                  <span className={styles.filterBadge}>
                    {activeFiltersCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => fetchEvents(searchQuery)}
                className={styles.searchBtn}
              >
                Buscar
              </button>
            </div>

            {showFilters && (
              <div className={styles.filterModal}>
                <div className={styles.filterHeader}>
                  <h3 className={styles.filterTitle}>Filtros</h3>
                  <span className={styles.filterCount}>
                    {activeFiltersCount} {activeFiltersCount === 1 ? 'ativo' : 'ativos'}
                  </span>
                </div>

                <div className={styles.filterBody}>
                  <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>Tipo de Setor</label>
                    <button
                      type="button"
                      onClick={toggleTicketTypeDropdown}
                      className={styles.selectBtn}
                    >
                      <div className={styles.selectBtnInner}>
                        <i className={`bi bi-ticket-perforated ${styles.fieldIcon}`}></i>
                        <span>{filterTicketType || 'Todos os Setores'}</span>
                      </div>
                      <i className={`bi bi-chevron-${isTicketTypeDropdownOpen ? 'up' : 'down'} ${styles.chevronIcon}`}></i>
                    </button>

                    {isTicketTypeDropdownOpen && (
                      <div className={styles.dropdownMenu}>
                        {TICKET_TYPES_LIST.map((type) => {
                          const isActive = filterTicketType === type || (!filterTicketType && type === 'Todos os Setores');
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => {
                                setFilterTicketType(type === 'Todos os Setores' ? '' : type);
                                setIsTicketTypeDropdownOpen(false);
                              }}
                              className={`${styles.dropdownItem} ${isActive ? styles.dropdownItemActive : ''}`}
                            >
                              <span>{type}</span>
                              {isActive && <i className="bi bi-check2"></i>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>Estado</label>
                    <button
                      type="button"
                      onClick={toggleStateModalDropdown}
                      className={styles.selectBtn}
                    >
                      <div className={styles.selectBtnInner}>
                        <i className={`bi bi-geo-alt ${styles.fieldIcon}`}></i>
                        <span>{filterStateModal || 'Selecionar estado'}</span>
                      </div>
                      <i className={`bi bi-chevron-${isStateModalDropdownOpen ? 'up' : 'down'} ${styles.chevronIcon}`}></i>
                    </button>

                    {isStateModalDropdownOpen && (
                      <div className={styles.dropdownMenu}>
                        <button
                          type="button"
                          onClick={() => {
                            setFilterStateModal('');
                            setIsStateModalDropdownOpen(false);
                          }}
                          className={styles.dropdownItem}
                        >
                          <span>Selecionar estado</span>
                          {!filterStateModal && <i className="bi bi-check2"></i>}
                        </button>
                        {AVAILABLE_STATES.filter((s) => s !== 'Todos os Estados').map((stateItem) => {
                          const isActive = filterStateModal === stateItem;
                          return (
                            <button
                              key={stateItem}
                              type="button"
                              onClick={() => {
                                setFilterStateModal(stateItem);
                                setIsStateModalDropdownOpen(false);
                              }}
                              className={`${styles.dropdownItem} ${isActive ? styles.dropdownItemActive : ''}`}
                            >
                              <span>{stateItem}</span>
                              {filterStateModal === stateItem && <i className="bi bi-check2"></i>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>Data do Evento</label>
                    <button
                      type="button"
                      onClick={toggleDatePicker}
                      className={styles.selectBtn}
                    >
                      <div className={styles.selectBtnInner}>
                        <i className={`bi bi-calendar4-event ${styles.fieldIcon}`}></i>
                        <span>{formatDisplayDate(filterDateModal)}</span>
                      </div>
                      <i className={`bi bi-chevron-${isDatePickerOpen ? 'up' : 'down'} ${styles.chevronIcon}`}></i>
                    </button>

                    {isDatePickerOpen && (
                      <div className={styles.datePickerPopover}>
                        <div className={styles.datePickerHeader}>
                          <span className={styles.datePickerMonthTitle}>{monthLabel}</span>
                          <div className={styles.datePickerNav}>
                            <button
                              type="button"
                              onClick={() => setCalendarMonth(new Date(year, monthIndex - 1, 1))}
                              className={styles.datePickerNavBtn}
                              aria-label="Mês anterior"
                            >
                              <i className="bi bi-chevron-left"></i>
                            </button>
                            <button
                              type="button"
                              onClick={() => setCalendarMonth(new Date(year, monthIndex + 1, 1))}
                              className={styles.datePickerNavBtn}
                              aria-label="Próximo mês"
                            >
                              <i className="bi bi-chevron-right"></i>
                            </button>
                          </div>
                        </div>

                        <div className={styles.datePickerWeekdays}>
                          <span>D</span>
                          <span>S</span>
                          <span>T</span>
                          <span>Q</span>
                          <span>Q</span>
                          <span>S</span>
                          <span>S</span>
                        </div>

                        <div className={styles.datePickerGrid}>
                          {calendarCells.map((cell, idx) => {
                            if (!cell.day || !cell.iso) {
                              return <span key={`empty-${idx}`} />;
                            }
                            const isSelected = filterDateModal === cell.iso;
                            const isToday = todayIso === cell.iso;

                            return (
                              <button
                                key={cell.iso}
                                type="button"
                                onClick={() => {
                                  setFilterDateModal(cell.iso!);
                                  setIsDatePickerOpen(false);
                                }}
                                className={[
                                  styles.datePickerDay,
                                  isSelected ? styles.datePickerDaySelected : '',
                                  isToday && !isSelected ? styles.datePickerDayToday : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                {cell.day}
                              </button>
                            );
                          })}
                        </div>

                        <div className={styles.datePickerFooter}>
                          <button
                            type="button"
                            onClick={() => {
                              setFilterDateModal('');
                              setIsDatePickerOpen(false);
                            }}
                            className={styles.datePickerActionLink}
                          >
                            Limpar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const now = new Date();
                              setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                              setFilterDateModal(todayIso);
                              setIsDatePickerOpen(false);
                            }}
                            className={styles.datePickerActionPrimary}
                          >
                            Hoje
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className={styles.filterActions}>
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className={styles.applyBtn}
                  >
                    Aplicar Filtros
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className={styles.clearBtn}
                  >
                    Limpar filtros
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.categoriesSection}>
        <div className={styles.categoriesList}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`${styles.categoryBtn} ${activeCategory === cat ? styles.categoryBtnActive : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <main className={styles.main}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner}></div>
            <span>Carregando eventos...</span>
          </div>
        ) : filteredEventsList.length === 0 ? (
          <div className={styles.emptyState}>
            <i className={`bi bi-calendar-x ${styles.emptyIcon}`}></i>
            <p className={styles.emptyTitle}>Nenhum evento encontrado com os filtros selecionados.</p>
            <button
              type="button"
              onClick={handleClearFilters}
              className={`${styles.searchBtn} ${styles.emptyClearBtn}`}
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <>
            {featuredEvents.length > 0 && (
              <section>
                <h2 className={styles.sectionTitle}>Em Destaque</h2>
                <div className={styles.eventGrid}>
                  {featuredEvents.map((event, idx) => (
                    <EventCard key={event.id || event._id || idx} event={event} index={idx} />
                  ))}
                </div>
              </section>
            )}

            {otherEvents.length > 0 && (
              <section className={styles.otherEventsSection}>
                <h2 className={styles.sectionTitle}>Outros Eventos</h2>
                <div className={styles.eventGrid}>
                  {otherEvents.map((event, idx) => (
                    <EventCard key={event.id || event._id || idx} event={event} index={idx} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {!user && (
        <div className={styles.footerBanner}>
          <p className={styles.footerBannerText}>
            Gerencie ingressos e lugares com eficiência. Crie o seu evento agora.
          </p>
          <Link href="/landing-page" className={styles.footerBannerBtn}>
            Para Organizadores
          </Link>
        </div>
      )}
    </div>
  );
}