'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/providers/auth.provider';
import { Logo } from '@/components/Logo';
import { ORGANIZER_ROLES, GATE_ROLES, isOrganizerRole, homeRouteForRole } from '@/utils/enums/user-role.enum';
import type { UserRole } from '@/utils/enums/user-role.enum';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import styles from './OrganizerSidebar.module.css';

export function OrganizerSidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Cada item declara quais perfis podem usá-lo: a navegação só mostra o que o
  // usuário consegue abrir (ex.: o operador de portaria vê apenas "Portaria").
  const role = user?.role as UserRole | undefined;
  const canSee = (allowed: readonly UserRole[]) => (role ? allowed.includes(role) : false);

  const allMainNavItems = [
    {
      label: 'Visão Geral',
      href: AppRoutes.PANEL,
      icon: 'bi bi-grid-fill',
      roles: ORGANIZER_ROLES,
    },
    {
      label: 'Vendas',
      href: AppRoutes.PANEL_SALES,
      icon: 'bi bi-receipt',
      roles: ORGANIZER_ROLES,
    },
    {
      label: 'Eventos',
      href: AppRoutes.PANEL_EVENTS,
      icon: 'bi bi-calendar-event-fill',
      roles: ORGANIZER_ROLES,
    },
    {
      label: 'Relatórios',
      href: '/painel/relatorios',
      icon: 'bi bi-file-earmark-text-fill',
      roles: ORGANIZER_ROLES,
    },
    {
      label: 'Portaria',
      href: '/painel/portaria',
      icon: 'bi bi-phone-fill',
      roles: GATE_ROLES,
    },
  ];
  const mainNavItems = allMainNavItems.filter((item) => canSee(item.roles));

  const configItem = {
    label: 'Configurações',
    href: '/painel/configuracoes',
    icon: 'bi bi-gear-fill',
  };
  const showConfig = role ? isOrganizerRole(role) : false;

  const isItemActive = (href: string) => {
    if (href === '/painel') {
      return pathname === '/painel';
    }
    return pathname.startsWith(href);
  };

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsUserMenuOpen(false);
    signOut({ redirectTo: '/' });
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'O';

  return (
    <aside className={styles.sidebar} data-app-navigation>
      <div className={styles.topSection}>
        <div className={styles.logoContainer}>
          <Logo href={role ? homeRouteForRole(role) : AppRoutes.PANEL} />
        </div>

        <nav className={styles.nav}>
          <ul className={styles.navList}>
            {mainNavItems.map((item) => {
              const active = isItemActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <i className={`${item.icon} ${styles.navIcon}`} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {showConfig && (
            <>
              <hr className={styles.divider} />

              <ul className={styles.navList}>
                <li>
                  <Link
                    href={configItem.href}
                    className={`${styles.navLink} ${
                      isItemActive(configItem.href) ? styles.navLinkActive : ''
                    }`}
                    aria-current={isItemActive(configItem.href) ? 'page' : undefined}
                  >
                    <i className={`${configItem.icon} ${styles.navIcon}`} />
                    <span>{configItem.label}</span>
                  </Link>
                </li>
              </ul>
            </>
          )}
        </nav>
      </div>

      <div className={styles.footer} ref={menuRef}>
        {isUserMenuOpen && (
          <div className={styles.userDropdown}>
            <Link
              href="/painel/perfil"
              className={`${styles.userMenuItem} ${
                pathname === '/painel/perfil' ? styles.userMenuItemActive : ''
              }`}
              onClick={() => setIsUserMenuOpen(false)}
            >
              <i className="bi bi-person-fill" />
              <span>Meu Perfil</span>
            </Link>

            <button
              type="button"
              className={styles.userMenuItem}
              onClick={handleLogout}
            >
              <i className="bi bi-box-arrow-left" />
              <span>Sair</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className={styles.userMenuTrigger}
          onClick={() => setIsUserMenuOpen((prev) => !prev)}
        >
          <div className={styles.userAvatar}>{userInitial}</div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.name || 'Organizador'}</span>
            <span className={styles.userEmail}>{user?.email || 'exemplo@email.com'}</span>
          </div>
        </button>
      </div>
    </aside>
  );
}

export default OrganizerSidebar;