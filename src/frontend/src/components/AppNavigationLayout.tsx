'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/providers/auth.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { ORGANIZER_ROLES, UserRole } from '@/utils/enums/user-role.enum';
import styles from './AppNavigationLayout.module.css';

interface AppNavigationLayoutProps {
  children: ReactNode;
}

function routeIsCurrent(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Navegação lateral compartilhada por todas as telas da aplicação. */
export function AppNavigationLayout({ children }: AppNavigationLayoutProps) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  // ORGANIZER e ORG_ADMIN compartilham o painel do organizador (Visão Geral, Eventos,
  // Relatórios, Portaria). O ORG_ADMIN gerencia a organização em nome do organizador.
  const isManager = user ? ORGANIZER_ROLES.includes(user.role) : false;
  const isGateOperator = user?.role === UserRole.GATE_OPERATOR;
  const gateIsCurrent = routeIsCurrent(pathname, AppRoutes.GATE);
  const overviewIsCurrent = pathname === AppRoutes.PANEL;
  const reportsIsCurrent = routeIsCurrent(pathname, AppRoutes.PANEL_REPORTS);
  const eventsIsCurrent =
    routeIsCurrent(pathname, AppRoutes.PANEL_EVENTS) ||
    (pathname.startsWith(`${AppRoutes.PANEL}/`) && !reportsIsCurrent);
  const walletIsCurrent = routeIsCurrent(pathname, AppRoutes.WALLET);
  const accountIsCurrent = pathname === AppRoutes.ACCOUNT;
  const helpIsCurrent = pathname === AppRoutes.HELP;
  const contactIsCurrent = pathname === AppRoutes.CONTACT;

  return (
    <div className={`${styles.workspace} ${overviewIsCurrent ? styles.executiveWorkspace : ''}`.trim()}>
      <aside className={styles.sidebar} aria-label="Menu principal" data-app-navigation>
        <nav className={styles.nav} aria-label="Navegação principal">
          {user ? (
            <>
              {isManager ? (
                <>
                  <Link
                    className={`${styles.link} ${overviewIsCurrent ? styles.activeLink : ''}`.trim()}
                    href={AppRoutes.PANEL}
                    aria-current={overviewIsCurrent ? 'page' : undefined}
                  >
                    <i className="bi bi-grid-fill" aria-hidden="true" />
                    <span>Visão Geral</span>
                  </Link>
                  <Link
                    className={`${styles.link} ${eventsIsCurrent ? styles.activeLink : ''}`.trim()}
                    href={AppRoutes.PANEL_EVENTS}
                    aria-current={eventsIsCurrent ? 'page' : undefined}
                  >
                    <i className="bi bi-calendar-event-fill" aria-hidden="true" />
                    <span>Eventos</span>
                  </Link>
                  <Link
                    className={`${styles.link} ${reportsIsCurrent ? styles.activeLink : ''}`.trim()}
                    href={AppRoutes.PANEL_REPORTS}
                    aria-current={reportsIsCurrent ? 'page' : undefined}
                  >
                    <i className="bi bi-file-earmark-bar-graph-fill" aria-hidden="true" />
                    <span>Relatórios</span>
                  </Link>
                  <Link
                    className={`${styles.link} ${gateIsCurrent ? styles.activeLink : ''}`.trim()}
                    href={AppRoutes.GATE}
                    aria-current={gateIsCurrent ? 'page' : undefined}
                  >
                    <i className="bi bi-door-open" aria-hidden="true" />
                    <span>Portaria</span>
                  </Link>
                  <div className={styles.divider} />
                </>
              ) : null}
              {!isManager ? (
                isGateOperator ? (
                  <Link
                    className={gateIsCurrent ? styles.link + ' ' + styles.activeLink : styles.link}
                    href={AppRoutes.GATE}
                    aria-current={gateIsCurrent ? 'page' : undefined}
                  >
                    <i className="bi bi-door-open" aria-hidden="true" />
                    <span>Portaria</span>
                  </Link>
                ) : (
                  <Link
                    className={`${styles.link} ${walletIsCurrent ? styles.activeLink : ''}`.trim()}
                    href={AppRoutes.WALLET}
                    aria-current={walletIsCurrent ? 'page' : undefined}
                  >
                    <i className="bi bi-ticket-perforated-fill" aria-hidden="true" />
                    <span>Carteira</span>
                  </Link>
                )
              ) : null}
              <Link
                className={`${styles.link} ${accountIsCurrent ? styles.activeLink : ''}`.trim()}
                href={AppRoutes.ACCOUNT}
                aria-current={accountIsCurrent ? 'page' : undefined}
              >
                <i className="bi bi-person-fill" aria-hidden="true" />
                <span>Minha conta</span>
              </Link>
              {!isManager ? <div className={styles.divider} /> : null}
              <button type="button" className={styles.link} onClick={() => signOut()}>
                <i className="bi bi-box-arrow-right" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </>
          ) : (
            <>
              <Link
                className={`${styles.link} ${helpIsCurrent ? styles.activeLink : ''}`.trim()}
                href={AppRoutes.HELP}
                aria-current={helpIsCurrent ? 'page' : undefined}
              >
                <i className="bi bi-question-circle-fill" aria-hidden="true" />
                <span>Ajuda</span>
              </Link>
              <Link
                className={`${styles.link} ${contactIsCurrent ? styles.activeLink : ''}`.trim()}
                href={AppRoutes.CONTACT}
                aria-current={contactIsCurrent ? 'page' : undefined}
              >
                <i className="bi bi-envelope-fill" aria-hidden="true" />
                <span>Contato</span>
              </Link>
            </>
          )}
        </nav>

        {user ? (
          <div className={styles.profile}>
            <span className={styles.avatar} aria-hidden="true">
              {user.name.trim().charAt(0).toLocaleUpperCase('pt-BR') || 'P'}
            </span>
            <span className={styles.profileDetails}>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </span>
          </div>
        ) : null}
      </aside>

      <div className={styles.content}>{children}</div>
    </div>
  );
}
