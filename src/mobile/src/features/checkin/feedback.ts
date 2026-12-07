import { ApiError } from '@/services/api';
import { DeniedReason, ValidationResult } from '@/services/checkin';

export type FeedbackTone = 'success' | 'danger' | 'warning';

/** O que a tela mostra depois de uma leitura. */
export interface Feedback {
  tone: FeedbackTone;
  title: string;
  detail?: string;
  /** como a leitura entra no contador da sessão */
  outcome: 'allowed' | 'denied' | 'not_counted';
}

const DENIED: Record<DeniedReason, { title: string; detail: string }> = {
  already_used: { title: 'Ingresso já utilizado', detail: 'Este ingresso já entrou.' },
  not_found: {
    title: 'Ingresso inválido',
    detail: 'Código não encontrado. Pode ser falso ou ter sido digitado errado.',
  },
  cancelled: { title: 'Ingresso cancelado', detail: 'Este ingresso foi cancelado ou reembolsado.' },
  wrong_event: {
    title: 'Ingresso de outro evento',
    detail: 'Confira se o evento selecionado na portaria está certo.',
  },
};

/** "21:07" se for hoje; "02/10 às 21:07" se for outro dia. */
export function formatUsedAt(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay ? time : `${pad(date.getDate())}/${pad(date.getMonth() + 1)} às ${time}`;
}

/** Converte a resposta de POST /tickets/validate no que a tela exibe (RF-118). */
export function feedbackFromResult(
  result: ValidationResult,
  sectorName?: (sectorId: string) => string | undefined,
  now = new Date(),
): Feedback {
  if (result.allowed) {
    const { sectorId, seatId } = result.ticket;
    const parts = [`Setor ${sectorName?.(sectorId) ?? '—'}`];
    if (seatId) parts.push(`Assento ${seatId}`);
    return { tone: 'success', title: 'Entrada liberada', detail: parts.join(' · '), outcome: 'allowed' };
  }

  const { title, detail } = DENIED[result.reason] ?? DENIED.not_found;
  if (result.reason === 'already_used' && result.usedAt) {
    const when = formatUsedAt(result.usedAt, now);
    const preposition = when.includes('/') ? 'em' : 'às';
    return {
      tone: 'danger',
      title,
      detail: `Entrada registrada ${preposition} ${when}.`,
      outcome: 'denied',
    };
  }
  return { tone: 'danger', title, detail, outcome: 'denied' };
}

/** Converte falhas da chamada (rede, sessão, permissão) no que a tela exibe. */
export function feedbackFromError(error: unknown): Feedback {
  if (error instanceof ApiError) {
    if (error.status === 409 && error.message.includes('Check-in desativado')) {
      return { tone: 'warning', title: 'Check-in desativado', detail: 'A entrada não foi registrada. Consulte a organização.', outcome: 'not_counted' };
    }
    if (error.isNetworkError) {
      return {
        tone: 'warning',
        title: 'Sem conexão',
        detail: 'A entrada NÃO foi registrada. Verifique a internet e leia de novo.',
        outcome: 'not_counted',
      };
    }
    if (error.status === 400) {
      return {
        tone: 'danger',
        title: 'Código inválido',
        detail: 'O código lido não é de um ingresso PassFlow.',
        outcome: 'denied',
      };
    }
    if (error.status === 401) {
      return {
        tone: 'warning',
        title: 'Sessão expirada',
        detail: 'Entre novamente para continuar validando.',
        outcome: 'not_counted',
      };
    }
    if (error.status === 403) {
      return {
        tone: 'warning',
        title: 'Sem permissão',
        detail: 'Seu usuário não é operador de portaria.',
        outcome: 'not_counted',
      };
    }
  }
  return {
    tone: 'warning',
    title: 'Erro ao validar',
    detail: 'A entrada NÃO foi registrada. Tente ler de novo.',
    outcome: 'not_counted',
  };
}
