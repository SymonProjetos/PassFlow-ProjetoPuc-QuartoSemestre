'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getEventDashboardApi } from '@/api/dashboard/get-event-dashboard.api';
import { listMyEventsApi } from '@/api/event/list-my-events.api';
import { api } from '@/lib/axios';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { UserRole } from '@/utils/enums/user-role.enum';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';
import type { EventDashboardData } from '@/utils/types/dashboard.type';
import { EventStatus, type EventSummary } from '@/utils/types/event.type';
import styles from './EventsPanel.module.css';

const PAGE_SIZE = 12;

type StructureCategory = 'multiple' | 'seated' | 'single' | 'none';

const STRUCTURE_CATEGORY_LABEL: Record<Exclude<StructureCategory, 'none'>, string> = {
  multiple: 'Múltiplos Setores',
  seated: 'Lugar Marcado',
  single: 'Setor Único',
};

const dateOnlyFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

function formatEventDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : dateOnlyFormatter.format(date);
}

function getEventStructureCategory(event: EventSummary): StructureCategory {
  if (event.kind === 'seated') return 'seated';
  const sectorCount = event.sectors?.length ?? 0;
  if (sectorCount > 1) return 'multiple';
  if (sectorCount === 1) return 'single';
  return 'none';
}

function eventStatusLabel(status: EventStatus): string {
  if (status === EventStatus.PUBLISHED) return 'Ativo';
  if (status === EventStatus.DRAFT) return 'Rascunho';
  if (status === EventStatus.FINISHED) return 'Encerrado';
  return 'Cancelado';
}

function statusBadgeClass(status: EventStatus): string {
  if (status === EventStatus.PUBLISHED) return styles.statusActive;
  if (status === EventStatus.DRAFT) return styles.statusDraft;
  if (status === EventStatus.FINISHED) return styles.statusFinished;
  return styles.statusCancelled;
}

function getEventIconClass(event: EventSummary): string {
  const haystack = `${event.category ?? ''} ${event.title}`.toLowerCase();
  if (/m[uú]sica|show|mpb|rock|sertanejo|jazz|samba|pagode|pop/.test(haystack)) {
    return 'bi-music-note-beamed';
  }
  if (/cine|filme/.test(haystack)) return 'bi-film';
  if (/teatr|[oó]pera|stand|com[eé]di|palco/.test(haystack)) return 'bi-ticket-perforated';
  if (/tech|tecnolog|confer|palestr|hackathon|dev/.test(haystack)) return 'bi-cpu';
  if (/gastron|cervej|food|vinho|culin/.test(haystack)) return 'bi-cup-hot';
  if (/expos|arte|museu|galeria|imersiv/.test(haystack)) return 'bi-easel';
  if (/esport|corrida|futebol|campeonat/.test(haystack)) return 'bi-trophy';
  if (/festiv|ver[aã]o|carnaval/.test(haystack)) return 'bi-brightness-high';
  return 'bi-calendar-event';
}

interface SalesProgress {
  label: string;
  percent: number;
  tooltip?: string;
}

function computeSalesProgress(
  event: EventSummary,
  dashboard: EventDashboardData | null | undefined,
): SalesProgress {
  if (!dashboard) return { label: '—', percent: 0 };

  const salesItems = dashboard.sales ?? [];
  const sold = salesItems.length > 0
    ? salesItems.reduce((sum, item) => sum + item.sold, 0)
    : (dashboard.financial?.dailySales ?? []).reduce((sum, item) => sum + item.sold, 0);

  const capacities = (event.sectors ?? []).map((sector) => sector.capacity);
  if (capacities.length === 0) {
    return { label: '0% vendido', percent: 0 };
  }

  if (capacities.every((capacity) => typeof capacity === 'number')) {
    const totalCapacity = capacities.reduce((sum, capacity) => sum + (capacity ?? 0), 0);
    if (totalCapacity <= 0) {
      return { label: '0% vendido', percent: 0 };
    }
    const percent = Math.min(100, Math.max(0, Math.round((sold / totalCapacity) * 100)));
    return {
      label: `${percent}% vendido`,
      percent,
      tooltip: `${sold.toLocaleString('pt-BR')} de ${totalCapacity.toLocaleString('pt-BR')} ingressos vendidos`,
    };
  }

  return sold === 0
    ? { label: '0% vendido', percent: 0 }
    : { label: `${sold.toLocaleString('pt-BR')} vendidos`, percent: 0 };
}

/**
 * Tela /painel/eventos: gestão de catálogo de eventos do organizador
 * com busca, filtros, ritmo de lotação e ações por evento (RF-119).
 */
export function EventsPanel() {
  const { user } = useAuth();
  const [eventos, setEventos] = useState<EventSummary[]>([]);
  const [dashboardsByEventId, setDashboardsByEventId] = useState<Record<string, EventDashboardData | null>>({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | StructureCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [openMenuEventId, setOpenMenuEventId] = useState<string | null>(null);

  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);

  const carregar = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setCarregando(true);
    setErro(null);

    try {
      const lista = await listMyEventsApi();
      if (requestIdRef.current !== requestId) return;
      setEventos(lista);
      setCarregando(false);

      if (lista.length === 0) {
        setDashboardsByEventId({});
        return;
      }

      const results = await Promise.allSettled(
        lista.map((evento) => getEventDashboardApi(evento.id)),
      );
      if (requestIdRef.current !== requestId) return;

      const nextDashboards: Record<string, EventDashboardData | null> = {};
      lista.forEach((evento, index) => {
        const result = results[index];
        nextDashboards[evento.id] =
          result && result.status === 'fulfilled' && result.value ? result.value : null;
      });
      setDashboardsByEventId(nextDashboards);
    } catch (error: unknown) {
      if (requestIdRef.current !== requestId) return;
      setErro(getRequestErrorMessage(error, 'Não foi possível carregar seus eventos.'));
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
    return () => {
      requestIdRef.current += 1;
    };
  }, [carregar]);

  useEffect(() => {
    if (!openMenuEventId) return;

    function handleOutsideClick(event: MouseEvent) {
      if (tableContainerRef.current && !tableContainerRef.current.contains(event.target as Node)) {
        setOpenMenuEventId(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenMenuEventId(null);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuEventId]);

  const activeFiltersCount =
    (categoryFilter !== 'all' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return eventos.filter((evento) => {
      const structureCategory = getEventStructureCategory(evento);
      const status = evento.status ?? EventStatus.DRAFT;

      if (categoryFilter !== 'all' && structureCategory !== categoryFilter) return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!query) return true;

      const structureLabel =
        structureCategory !== 'none' ? STRUCTURE_CATEGORY_LABEL[structureCategory] : '';

      return (
        evento.title.toLowerCase().includes(query) ||
        evento.venue.name.toLowerCase().includes(query) ||
        evento.venue.city.toLowerCase().includes(query) ||
        (evento.category ?? '').toLowerCase().includes(query) ||
        structureLabel.toLowerCase().includes(query)
      );
    });
  }, [categoryFilter, eventos, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return filteredEvents.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredEvents, safePage]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setOpenMenuEventId(null);
  };

  const handleClearFilters = () => {
    setCategoryFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
    setOpenMenuEventId(null);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Gestão de Eventos</h1>
          <p className={styles.lead}>
            Administre seu catálogo, crie novas produções e monitore o ritmo de lotação.
          </p>
        </div>
      </header>

      <section className={styles.toolbar} aria-label="Busca e ações de eventos">
        <div className={styles.searchBox}>
          <i className={`bi bi-search ${styles.searchIcon}`} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Buscar por evento..."
            aria-label="Buscar por evento"
            value={searchQuery}
            onChange={(event) => handleSearchChange(event.target.value)}
          />
        </div>

        <div className={styles.toolbarActions}>
          <button
            type="button"
            className={`${styles.filterButton} ${showFilters || activeFiltersCount > 0 ? styles.filterButtonActive : ''}`.trim()}
            aria-expanded={showFilters}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <i className="bi bi-sliders" aria-hidden="true" />
            <span>Filtros</span>
            {activeFiltersCount > 0 ? (
              <span className={styles.filterBadge}>{activeFiltersCount}</span>
            ) : null}
          </button>

          {user?.role === UserRole.ORGANIZER ? (
            <Link className={styles.createButton} href={AppRoutes.PANEL_EVENT_NEW}>
              <i className="bi bi-plus-lg" aria-hidden="true" />
              <span>Criar Novo Evento</span>
            </Link>
          ) : null}
        </div>
      </section>

      {showFilters ? (
        <section className={styles.filterPanel} aria-label="Filtros de eventos">
          <label className={styles.filterField}>
            <span>Categoria</span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value as 'all' | StructureCategory);
                setCurrentPage(1);
                setOpenMenuEventId(null);
              }}
            >
              <option value="all">Todas as categorias</option>
              <option value="multiple">Múltiplos Setores</option>
              <option value="seated">Lugar Marcado</option>
              <option value="single">Setor Único</option>
            </select>
          </label>

          <label className={styles.filterField}>
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as 'all' | EventStatus);
                setCurrentPage(1);
                setOpenMenuEventId(null);
              }}
            >
              <option value="all">Todos os status</option>
              <option value={EventStatus.PUBLISHED}>Ativo</option>
              <option value={EventStatus.DRAFT}>Rascunho</option>
              <option value={EventStatus.FINISHED}>Encerrado</option>
              <option value={EventStatus.CANCELLED}>Cancelado</option>
            </select>
          </label>

          <button
            type="button"
            className={styles.clearFiltersButton}
            onClick={handleClearFilters}
          >
            Limpar filtros
          </button>
        </section>
      ) : null}

      {carregando ? <p className={styles.statusText}>Carregando seus eventos...</p> : null}

      {!carregando && erro ? (
        <div className={styles.errorBox}>
          <Alert variant="error">{erro}</Alert>
          <div className={styles.retryAction}>
            <Button type="button" variant="secondary" onClick={() => void carregar()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : null}

      {!carregando && !erro && eventos.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>Nenhum evento encontrado</h2>
          <p className={styles.emptyText}>
            Você ainda não possui eventos cadastrados nesta conta de organizador.
          </p>
        </section>
      ) : null}

      {!carregando && !erro && eventos.length > 0 && filteredEvents.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>Nenhum evento encontrado</h2>
          <p className={styles.emptyText}>
            Nenhum evento corresponde aos termos de busca ou filtros aplicados.
          </p>
        </section>
      ) : null}

      {!carregando && !erro && filteredEvents.length > 0 ? (
        <section className={styles.tableCard} ref={tableContainerRef}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">EVENTO</th>
                  <th scope="col" className={styles.centerCol}>DATA</th>
                  <th scope="col" className={styles.centerCol}>CATEGORIA</th>
                  <th scope="col">VENDAS</th>
                  <th scope="col" className={styles.centerCol}>STATUS</th>
                  <th scope="col" className={styles.actionsCol}>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedEvents.map((evento, index) => {
                  const status = evento.status ?? EventStatus.DRAFT;
                  const structureCategory = getEventStructureCategory(evento);
                  const sales = computeSalesProgress(evento, dashboardsByEventId[evento.id]);
                  const isMenuOpen = openMenuEventId === evento.id;
                  const openUpwards =
                    paginatedEvents.length > 2 && index >= paginatedEvents.length - 2;

                  return (
                    <tr key={evento.id}>
                      <td>
                        <div className={styles.eventCell}>
                          <div className={styles.eventThumb} aria-hidden={!evento.imageUrl}>
                            {evento.imageUrl ? (
                              <img
                                src={api.getUri({ url: evento.imageUrl })}
                                alt={`Imagem do evento ${evento.title}`}
                              />
                            ) : (
                              <i className={`bi ${getEventIconClass(evento)}`} aria-hidden="true" />
                            )}
                          </div>
                          <Link
                            className={styles.eventTitleLink}
                            href={`${AppRoutes.PANEL}/${evento.id}`}
                          >
                            {evento.title}
                          </Link>
                        </div>
                      </td>

                      <td className={`${styles.dateCol} ${styles.centerCol}`}>
                        {formatEventDate(evento.startsAt)}
                      </td>

                      <td className={`${styles.categoryCol} ${styles.centerCol}`}>
                        {structureCategory !== 'none' ? (
                          <span className={styles.categoryBadge}>
                            {STRUCTURE_CATEGORY_LABEL[structureCategory]}
                          </span>
                        ) : null}
                      </td>

                      <td>
                        <div className={styles.salesCell} title={sales.tooltip}>
                          <span className={styles.salesLabel}>{sales.label}</span>
                          <div className={styles.progressTrack} aria-hidden="true">
                            <span
                              className={styles.progressFill}
                              style={{ width: `${sales.percent}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className={styles.centerCol}>
                        <span className={`${styles.statusBadge} ${statusBadgeClass(status)}`}>
                          {eventStatusLabel(status)}
                        </span>
                      </td>

                      <td className={styles.actionsCol}>
                        <button
                          type="button"
                          className={styles.menuTrigger}
                          aria-label={`Ações do evento ${evento.title}`}
                          aria-expanded={isMenuOpen}
                          aria-haspopup="menu"
                          onClick={() => setOpenMenuEventId(isMenuOpen ? null : evento.id)}
                        >
                          <i className="bi bi-three-dots-vertical" aria-hidden="true" />
                        </button>

                        {isMenuOpen ? (
                          <div
                            className={`${styles.rowMenu} ${openUpwards ? styles.rowMenuUp : ''}`.trim()}
                            role="menu"
                          >
                            <Link
                              role="menuitem"
                              className={styles.rowMenuItem}
                              href={`${AppRoutes.PANEL}/${evento.id}`}
                              onClick={() => setOpenMenuEventId(null)}
                            >
                              <i className="bi bi-bar-chart" aria-hidden="true" />
                              <span>Ver indicadores</span>
                            </Link>

                            <Link
                              role="menuitem"
                              className={styles.rowMenuItem}
                              href={`${AppRoutes.PANEL}/${encodeURIComponent(evento.id)}/detalhes`}
                              onClick={() => setOpenMenuEventId(null)}
                            >
                              <i className="bi bi-eye" aria-hidden="true" />
                              <span>Ver detalhes</span>
                            </Link>

                            {status === EventStatus.DRAFT ? (
                              <Link
                                role="menuitem"
                                className={styles.rowMenuItem}
                                href={`${AppRoutes.PANEL}/${evento.id}/editar`}
                                onClick={() => setOpenMenuEventId(null)}
                              >
                                <i className="bi bi-pencil" aria-hidden="true" />
                                <span>Editar</span>
                              </Link>
                            ) : (
                              <button
                                type="button"
                                role="menuitem"
                                className={`${styles.rowMenuItem} ${styles.rowMenuItemDisabled}`}
                                disabled
                                aria-disabled="true"
                                title="Edição disponível somente para eventos em rascunho."
                              >
                                <i className="bi bi-pencil" aria-hidden="true" />
                                <span>
                                  Editar <small className={styles.disabledCaption}>(rascunho)</small>
                                </span>
                              </button>
                            )}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.paginationBar}>
            <p className={styles.paginationInfo}>
              {totalPages === 1
                ? `Mostrando ${filteredEvents.length} de ${filteredEvents.length} evento${filteredEvents.length === 1 ? '' : 's'}`
                : `Mostrando ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredEvents.length)} de ${filteredEvents.length} eventos`}
            </p>

            <div className={styles.paginationControls} aria-label="Paginação de eventos">
              <button
                type="button"
                className={styles.pageButton}
                aria-label="Página anterior"
                disabled={safePage <= 1}
                onClick={() => {
                  setCurrentPage((page) => Math.max(1, page - 1));
                  setOpenMenuEventId(null);
                }}
              >
                <i className="bi bi-chevron-left" aria-hidden="true" />
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={`${styles.pageButton} ${page === safePage ? styles.pageButtonActive : ''}`.trim()}
                  aria-current={page === safePage ? 'page' : undefined}
                  onClick={() => {
                    setCurrentPage(page);
                    setOpenMenuEventId(null);
                  }}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                className={styles.pageButton}
                aria-label="Próxima página"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setCurrentPage((page) => Math.min(totalPages, page + 1));
                  setOpenMenuEventId(null);
                }}
              >
                <i className="bi bi-chevron-right" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
