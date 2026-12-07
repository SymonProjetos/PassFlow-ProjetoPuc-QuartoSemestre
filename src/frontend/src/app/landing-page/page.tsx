'use client';

import React from 'react';
import Link from 'next/link';
import styles from './LandingPage.module.css';

export interface LandingPageProps {
  heroImageUrl?: string;
}

const DEFAULT_HERO_IMAGE = '/img/hero-bg.jpg';

export default function LandingPage({ heroImageUrl }: LandingPageProps) {
  const activeHeroImage = heroImageUrl || DEFAULT_HERO_IMAGE;

  const modules = [
    {
      icon: 'bi-grid-1x2',
      title: 'Dashboard Executivo',
      description: 'Métricas consolidadas em tempo real. Acompanhe a curva de vendas, ingressos emitidos e reservas pendentes através de gráficos intuitivos.',
    },
    {
      icon: 'bi-bag',
      title: 'Gestão de Vendas',
      description: 'Tabela detalhada de transações. Filtre por número de pedido, dados do cliente e identifique instantaneamente os estados de pagamento.',
    },
    {
      icon: 'bi-shield-check',
      title: 'Gestão de Portaria',
      description: 'Monitorização em tempo real das entradas. Identifique picos de acesso, resolva bilhetes duplicados e controle o check-in por operador.',
    },
    {
      icon: 'bi-file-earmark-bar-graph',
      title: 'Relatórios e Conciliação',
      description: 'Análise financeira profunda. Exporte dados de receita bruta, taxas e desempenho por lote (PIX e Cartões) para formato PDF e CSV.',
    },
    {
      icon: 'bi-grid-3x3',
      title: 'Mapas de Assentos Flexíveis',
      description: 'Estúdio de mapeamento avançado. Configure eventos de setor único ou lugares rigorosamente marcados por fila e cadeira.',
    },
    {
      icon: 'bi-person-lock',
      title: 'Controle de Permissões',
      description: 'Gestão de equipe segura. Adicione membros à organização e atribua funções precisas, desde Operador de Portaria a Administrador.',
    },
  ];

  return (
    <div className={styles.pageWrapper}>
      {/* HERO SECTION */}
      <section
        className={styles.heroSection}
        style={{ backgroundImage: `url(${activeHeroImage})` }}
      >
        <div className={styles.heroOverlay} aria-hidden="true" />

        <div className={styles.heroInner}>
          <div className={styles.heroBadge}>
            <span className={styles.heroBadgeText}>
              PLATAFORMA PARA PRODUTORES DE EVENTOS
            </span>
          </div>

          <h1 className={styles.heroTitle}>
            Gerencie bilheteira, acessos<br className={styles.heroBreak} /> e finanças com máxima precisão.
          </h1>

          <p className={styles.heroSubtitle}>
            Do controle de portaria em tempo real às conciliações financeiras. A tecnologia flat e intuitiva desenhada para maximizar a conversão do seu evento.
          </p>

          <Link href="/cadastro" className={styles.heroButton}>
            <span>Começar</span>
          </Link>
        </div>
      </section>

      {/* RECURSOS / ECOSSISTEMA */}
      <section className={styles.featuresSection}>
        <div className={styles.featuresContainer}>
          <div className={styles.featuresHeader}>
            <h2 className={styles.featuresTitle}>
              Tudo o que precisa em um único ecossistema
            </h2>
            <p className={styles.featuresSubtitle}>
              Módulos especializados para o sucesso da sua operação.
            </p>
          </div>

          <div className={styles.featuresGrid}>
            {modules.map((item, idx) => (
              <div key={idx} className={styles.featureCard}>
                <div className={styles.featureIconBox}>
                  <i className={`bi ${item.icon}`}></i>
                </div>
                <h3 className={styles.featureCardTitle}>{item.title}</h3>
                <p className={styles.featureCardDesc}>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MODELO TRANSPARENTE / PREÇOS */}
      <section className={styles.pricingSection}>
        <div className={styles.pricingContainer}>
          <div className={styles.pricingContent}>
            <div className={styles.pricingBadge}>
              MODELO TRANSPARENTE
            </div>
            <h2 className={styles.pricingTitle}>
              Sem mensalidades ou surpresas
            </h2>
            <p className={styles.pricingDesc}>
              Na PassFlow, o organizador não tem custos fixos de plataforma. Faturamos apenas sobre as vendas concluídas de bilhetes pagos.
            </p>
          </div>

          <div className={styles.pricingCard}>
            <span className={styles.pricingCardLabel}>
              TAXA POR BILHETE VENDIDO
            </span>
            <span className={styles.pricingCardValue}>8%</span>
            <p className={styles.pricingCardNote}>
              Eventos gratuitos têm taxa zero. Inclui processamento de pagamentos.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}