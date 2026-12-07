// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RequireAuth } from '@/components/RequireAuth';
import { Button } from '@/components/Button';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import { api } from '@/lib/axios';
import { RoutesApi } from '@/utils/enums/routes-api.enum';
import styles from '../PaymentResult.module.css';

interface OrderResponse {
  eventId?: string;
  reservation?: {
    eventId?: string;
  };
}

export function PaymentCancelClient() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');
  const [eventId, setEventId] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = searchParams.get('eventId');
    if (fromUrl) {
      setEventId(fromUrl);
      return;
    }

    if (typeof window !== 'undefined') {
      const savedEventId = sessionStorage.getItem('passflow_last_event_id');
      if (savedEventId) {
        setEventId(savedEventId);
      }
    }

    if (orderId) {
      api.get(`${RoutesApi.ORDERS}/${orderId}`)
        .then(({ data }: { data: OrderResponse }) => {
          const id = data?.eventId || data?.reservation?.eventId;
          if (id) {
            setEventId(id);
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('passflow_last_event_id', id);
            }
          }
        })
        .catch(() => {
          // Ignora erro se pedido não for localizado
        });
    }
  }, [orderId, searchParams]);

  const checkoutUrl = eventId
    ? `${AppRoutes.CHECKOUT}?eventId=${encodeURIComponent(eventId)}`
    : AppRoutes.CHECKOUT;

  return (
    <RequireAuth>
      <main className={styles.page}>
        <section className={styles.card} aria-label="Cancelamento de Pagamento">
          <div className={styles.iconCancel}>
            <i className="bi bi-x-lg" aria-hidden="true" />
          </div>
          <h1 className={styles.title}>Pagamento Cancelado</h1>
          <p className={styles.description}>
            A transação no gateway parceiro não foi finalizada. A sua reserva foi liberada e nenhum valor foi cobrado do seu cartão.
          </p>

          <div className={styles.detailsBox}>
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Status:</span>
              <span className={styles.detailsValue} style={{ color: 'var(--pf-danger)' }}>
                Não finalizado
              </span>
            </div>
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Vagas:</span>
              <span className={styles.detailsValue}>Devolvidas ao estoque</span>
            </div>
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Cobrança:</span>
              <span className={styles.detailsValue}>Nenhum valor cobrado</span>
            </div>
          </div>

          <div className={styles.actions}>
            <Link href={checkoutUrl}>
              <div style={{ width: '100%' }}>
                <Button variant="primary">Tentar Novamente</Button>
              </div>
            </Link>
            <Link href={AppRoutes.HOME}>
              <div style={{ width: '100%' }}>
                <Button variant="outline">Ver Outros Eventos</Button>
              </div>
            </Link>
          </div>
        </section>
      </main>
    </RequireAuth>
  );
}