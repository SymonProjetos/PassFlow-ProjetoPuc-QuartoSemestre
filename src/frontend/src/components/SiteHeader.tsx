'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/providers/auth.provider';
import { useLocation } from '@/providers/location.provider';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { ORGANIZER_ROLES } from '@/utils/enums/user-role.enum';
import { Logo } from './Logo';
import styles from './SiteHeader.module.css';

export function SiteHeader() {
  const { user, signOut } = useAuth();
  const { selectedState, setSelectedState } = useLocation();
  const pathname = usePathname();

  const isInstitutionalOrAuth = 
    pathname === '/landing-page' ||
    pathname === '/login' ||
    pathname === '/cadastro' ||
    pathname === '/ajuda' ||
    pathname === '/contato' ||
    pathname === '/confirmar-email' ||
    pathname === '/esqueci-senha' ||
    pathname === '/reset-password';

  // Oculta o cabeçalho do comprador em qualquer rota do painel/organizador
  const isOrganizerArea = 
    pathname.startsWith('/painel') || 
    pathname.startsWith('/organizador') ||
    pathname.startsWith('/portaria') ||
    pathname.startsWith('/configuracoes') ||
    pathname.startsWith(AppRoutes.PANEL || '/painel');

  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState<boolean>(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState<boolean>(false);

  // Define a rota do perfil com base no cargo do usuário
  const isManager = user?.role ? ORGANIZER_ROLES.includes(user.role) : false;
  const profileRoute = isManager ? '/painel/perfil' : '/minha-conta';

  const states = [
    'Todos os Estados',
    'São Paulo (SP)',
    'Rio de Janeiro (RJ)',
    'Minas Gerais (MG)',
    'Distrito Federal (DF)',
    'Bahia (BA)',
    'Ceará (CE)',
    'Paraná (PR)',
    'Pernambuco (PE)',
    'Rio Grande do Sul (RS)',
    'Goiás (GO)',
    'Pará (PA)',
    'Santa Catarina (SC)',
    'Espírito Santo (ES)',
    'Maranhão (MA)',
    'Amazonas (AM)',
  ];

  const parseStateParts = (stateLabel: string) => {
    const match = stateLabel.match(/^(.+?)\s*\(([A-Z]{2})\)$/);
    if (match) {
      return {
        cityName: match[1].trim(),
        regionLabel: stateLabel,
      };
    }
    return {
      cityName: stateLabel,
      regionLabel: 'Brasil',
    };
  };

  const handleSelectState = (stateItem: string) => {
    setSelectedState(stateItem);
    setIsStateDropdownOpen(false);
  };

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsUserMenuOpen(false);
    signOut({ redirectTo: '/' });
  };

  if (isOrganizerArea) {
    return null;
  }

  if (isInstitutionalOrAuth) {
    return (
      <header className={styles.header} data-app-header>
        <div className={styles.leftSection}>
          <Logo href="/" />
        </div>
        <div className={styles.rightSection}>
          <nav className={styles.navLinks}>
            <Link 
              href="/ajuda" 
              className={`${styles.navLink} ${pathname === '/ajuda' ? styles.navLinkActive : ''}`}
            >
              Ajuda
            </Link>
            <Link 
              href="/contato" 
              className={`${styles.navLink} ${pathname === '/contato' ? styles.navLinkActive : ''}`}
            >
              Contato
            </Link>
          </nav>
        </div>
      </header>
    );
  }

  const isAllStatesActive = selectedState === 'Todos os Estados';

  return (
    <header className={styles.header} data-app-header>
      <div className={styles.leftSection}>
        <Logo href="/" />

        <div className={styles.stateSelector}>
          <button 
            type="button"
            onClick={() => {
              setIsStateDropdownOpen(!isStateDropdownOpen);
              setIsUserMenuOpen(false);
            }}
            className={styles.stateBtn}
          >
            <i className="bi bi-geo-alt" style={{ color: 'var(--pf-muted)' }}></i>
            <span>{selectedState}</span>
            <i className={`bi bi-chevron-${isStateDropdownOpen ? 'up' : 'down'}`} style={{ color: 'var(--pf-muted)', fontSize: '0.75rem' }}></i>
          </button>

          {isStateDropdownOpen && (
            <div className={styles.dropdown}>
              <button
                type="button"
                onClick={() => handleSelectState('Todos os Estados')}
                className={`${styles.allCitiesCard} ${isAllStatesActive ? styles.selectedGreenCard : ''}`}
              >
                <div className={styles.locationCardLeft}>
                  <span className={`${styles.locationIconCircle} ${isAllStatesActive ? styles.locationIconActive : styles.locationIconInactive}`}>
                    <i className="bi bi-globe2"></i>
                  </span>
                  <div className={styles.locationTexts}>
                    <span className={styles.locationTitle}>Todas as Cidades</span>
                    <span className={styles.locationSubtitle}>Exibir eventos em todo o Brasil</span>
                  </div>
                </div>
                {isAllStatesActive && (
                  <span className={styles.selectedGreenCheck}>
                    <i className="bi bi-check2"></i>
                  </span>
                )}
              </button>

              <div className={styles.locationListScroll}>
                {states.filter((s) => s !== 'Todos os Estados').map((stateItem) => {
                  const isSelected = selectedState === stateItem;
                  const { cityName, regionLabel } = parseStateParts(stateItem);
                  return (
                    <button
                      key={stateItem}
                      type="button"
                      onClick={() => handleSelectState(stateItem)}
                      className={`${styles.locationRowCard} ${isSelected ? styles.selectedGreenCard : ''}`}
                    >
                      <div className={styles.locationCardLeft}>
                        <span className={`${styles.locationIconCircle} ${isSelected ? styles.locationIconActive : styles.locationIconInactive}`}>
                          <i className="bi bi-geo-alt"></i>
                        </span>
                        <div className={styles.locationTexts}>
                          <span className={styles.locationTitle}>{cityName}</span>
                          <span className={styles.locationSubtitle}>{regionLabel}</span>
                        </div>
                      </div>
                      {isSelected && (
                        <span className={styles.selectedGreenCheck}>
                          <i className="bi bi-check2"></i>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={styles.rightSection}>
        {user ? (
          <div className={styles.userMenuContainer}>
            <button
              type="button"
              onClick={() => {
                setIsUserMenuOpen(!isUserMenuOpen);
                setIsStateDropdownOpen(false);
              }}
              className={styles.userMenuBtn}
            >
              <img 
                src={'/img/default-avatar.png'} 
                alt={user.name || 'Usuário'} 
                className={styles.avatar}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'Usuário')}`;
                }}
              />
              <div className={styles.userInfo}>
                <span className={styles.userName}>{user.name || 'Usuário'}</span>
                <span className={styles.userEmail}>{user.email || 'exemplo@email.com'}</span>
              </div>
              <i className={`bi bi-chevron-${isUserMenuOpen ? 'up' : 'down'}`} style={{ fontSize: '12px', color: 'var(--pf-muted)' }}></i>
            </button>

            {isUserMenuOpen && (
              <div className={styles.userDropdown}>
                {/* OPÇÃO DE EVENTOS AGORA REDIRECIONA PARA A HOME "/" */}
                <Link 
                  href="/" 
                  className={styles.userMenuItem}
                  onClick={() => setIsUserMenuOpen(false)}
                >
                  <i className="bi bi-calendar-event"></i>
                  <span>Eventos</span>
                </Link>

                <Link 
                  href={profileRoute} 
                  className={styles.userMenuItem}
                  onClick={() => setIsUserMenuOpen(false)}
                >
                  <i className="bi bi-person"></i>
                  <span>Meu Perfil</span>
                </Link>

                {!isManager && (
                  <Link 
                    href="/carteira" 
                    className={styles.userMenuItem}
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <i className="bi bi-ticket-perforated"></i>
                    <span>Meus Ingressos</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`${styles.userMenuItem} ${styles.userMenuItemDanger}`}
                >
                  <i className="bi bi-box-arrow-right"></i>
                  <span>Sair</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link href="/login" className={styles.loginBtn}>
            Entrar
          </Link>
        )}
      </div>
    </header>
  );
}

export default SiteHeader;