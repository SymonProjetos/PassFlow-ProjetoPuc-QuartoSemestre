import { AxiosError, type AxiosResponse } from 'axios';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock, setRouteParams } from '@/test-utils/router-mock';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { getEventApi } from '@/api/event/get-event.api';
import { getTicketApi } from '@/api/tickets/get-ticket.api';
import { transferTicketApi } from '@/api/tickets/transfer-ticket.api';
import { RequireAuth } from '@/components/RequireAuth';
import { AuthProvider } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import { EventStatus, type EventSummary } from '@/utils/types/event.type';
import { TicketStatus, type Ticket } from '@/utils/types/ticket.type';
import { TicketDetail } from '../TicketDetail';

jest.mock('qrcode.react', () => ({
    QRCodeSVG: ({
        value,
        level,
        marginSize,
    }: {
        value: string;
        level?: string;
        marginSize?: number;
    }) => (
        <svg
            data-testid="qr-code-svg"
            data-value={value}
            data-level={level}
            data-margin={marginSize}
            role="img"
            aria-label="QR Code de acesso ao evento"
        />
    ),
}));

jest.mock('@/api/auth/check-session.api');
jest.mock('@/api/auth/logout.api');
jest.mock('@/api/event/get-event.api');
jest.mock('@/api/tickets/get-ticket.api');
jest.mock('@/api/tickets/transfer-ticket.api');

const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;
const logoutApiMock = logoutApi as jest.MockedFunction<typeof logoutApi>;
const getEventApiMock = getEventApi as jest.MockedFunction<typeof getEventApi>;
const getTicketApiMock = getTicketApi as jest.MockedFunction<typeof getTicketApi>;
const transferTicketApiMock = transferTicketApi as jest.MockedFunction<typeof transferTicketApi>;

const clienteAutenticado = {
    id: 'user-1',
    name: 'Lucas Mendes',
    email: 'lucas@email.com',
    role: UserRole.CUSTOMER,
    document: null,
    createdAt: '2026-10-06T14:32:00.000Z',
    updatedAt: '2026-10-06T15:10:00.000Z',
};

const eventoExemplo: EventSummary = {
    id: 'ev-1',
    title: 'Festival PassFlow 2026',
    startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    status: EventStatus.PUBLISHED,
    venue: { name: 'Esplanada Mineirão', city: 'Belo Horizonte' },
    sectors: [{ id: 'sec-pista', name: 'Pista VIP' }],
};

const ingressoValido: Ticket = {
    id: 'tkt-1',
    code: '9f8e7d6c5b4a39281706f5e4d3c2b1a0',
    issueKey: 'ord-1:0:0',
    orderId: 'ord-1',
    userId: 'user-1',
    eventId: 'ev-1',
    sectorId: 'sec-pista',
    seatId: 'A-12',
    status: TicketStatus.VALID,
    usedAt: null,
    createdAt: '2026-10-25T14:00:00.000Z',
};

function renderTicketDetail(ticketId = 'tkt-1') {
    return render(
        <AuthProvider>
            <RequireAuth>
                <TicketDetail ticketId={ticketId} />
            </RequireAuth>
        </AuthProvider>,
    );
}

describe('Tela de Detalhe do Ingresso — /carteira/[id] (RF-114 e RF-115)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        setRouteParams({ id: 'tkt-1' });
        logoutApiMock.mockResolvedValue();
        checkSessionApiMock.mockResolvedValue(clienteAutenticado);
        getEventApiMock.mockResolvedValue(eventoExemplo);
        getTicketApiMock.mockResolvedValue(ingressoValido);
    });

    it('renderiza o QR Code com o code recebido e camada anti-print para ingresso VALID', async () => {
        renderTicketDetail();

        expect(
            await screen.findByRole('heading', { level: 1, name: 'Festival PassFlow 2026' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Pista VIP')).toBeInTheDocument();
        expect(screen.getByText('A-12')).toBeInTheDocument();
        expect(screen.getByText('Ingresso ativo ao vivo')).toBeInTheDocument();

        const qr = screen.getByTestId('qr-code-svg');
        expect(qr).toHaveAttribute('data-value', ingressoValido.code);
        expect(qr).toHaveAttribute('data-level', 'M');
        expect(qr).toHaveAttribute('data-margin', '4');

        expect(document.body.textContent).not.toContain(ingressoValido.code);
        expect(screen.getByRole('button', { name: /transferir ingresso/i })).toBeInTheDocument();
    });

    it('não renderiza o QR Code nem o botão de transferir quando o status é USED', async () => {
        getTicketApiMock.mockResolvedValue({
            ...ingressoValido,
            status: TicketStatus.USED,
            usedAt: '2026-11-15T23:15:00.000Z', // 20:15 em America/Sao_Paulo
        });

        renderTicketDetail();

        expect(await screen.findByText('Ingresso já utilizado')).toBeInTheDocument();
        expect(screen.getByText(/15\/11\/2026.*20:15/)).toBeInTheDocument();
        expect(screen.queryByTestId('qr-code-svg')).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: /transferir ingresso/i }),
        ).not.toBeInTheDocument();
    });

    it('não renderiza o QR Code nem o botão de transferir quando o status é CANCELLED', async () => {
        getTicketApiMock.mockResolvedValue({
            ...ingressoValido,
            status: TicketStatus.CANCELLED,
        });

        renderTicketDetail();

        expect(await screen.findByText('Ingresso cancelado')).toBeInTheDocument();
        expect(screen.queryByTestId('qr-code-svg')).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: /transferir ingresso/i }),
        ).not.toBeInTheDocument();
    });

    it('exibe mensagem em português e link de volta à carteira ao receber 403', async () => {
        const erro403 = new AxiosError(
            'Forbidden',
            'ERR_BAD_REQUEST',
            undefined,
            undefined,
            { status: 403, data: { statusCode: 403, message: 'Forbidden' } } as AxiosResponse,
        );
        getTicketApiMock.mockRejectedValue(erro403);

        renderTicketDetail();

        const alerta = await screen.findByRole('alert');
        expect(alerta).toHaveTextContent(/não tem permissão para visualizar este ingresso/i);
        expect(screen.queryByTestId('qr-code-svg')).not.toBeInTheDocument();

        const voltarLink = screen.getByRole('link', { name: /voltar para a carteira/i });
        expect(voltarLink).toHaveAttribute('href', '/carteira');
    });

    it('exibe mensagem amigável e link de volta à carteira ao receber 404', async () => {
        const erro404 = new AxiosError(
            'Not Found',
            'ERR_BAD_REQUEST',
            undefined,
            undefined,
            {
                status: 404,
                data: { statusCode: 404, message: 'Ingresso não encontrado' },
            } as AxiosResponse,
        );
        getTicketApiMock.mockRejectedValue(erro404);

        renderTicketDetail();

        const alerta = await screen.findByRole('alert');
        expect(alerta).toHaveTextContent(/ingresso não encontrado/i);
        expect(screen.getByRole('link', { name: /voltar para a carteira/i })).toHaveAttribute(
            'href',
            '/carteira',
        );
    });

    it('mantém o QR Code acessível se o catalog-service falhar e revalida no visibilitychange', async () => {
        getEventApiMock.mockRejectedValue(new Error('Catálogo indisponível'));
        renderTicketDetail();

        const qrInicial = await screen.findByTestId('qr-code-svg');
        expect(qrInicial).toHaveAttribute('data-value', ingressoValido.code);

        expect(screen.getByText('sec-pista')).toBeInTheDocument();

        const novoCode = '11112222333344445555666677778888';
        getTicketApiMock.mockResolvedValue({ ...ingressoValido, code: novoCode });

        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            value: 'visible',
        });

        await act(async () => {
            document.dispatchEvent(new Event('visibilitychange'));
        });

        await waitFor(() => {
            expect(screen.getByTestId('qr-code-svg')).toHaveAttribute('data-value', novoCode);
        });
    });

    it('abre o modal de transferência e redireciona para /carteira?transferido=1 ao confirmar (RF-115)', async () => {
        const user = userEvent.setup();
        transferTicketApiMock.mockResolvedValue({
            ...ingressoValido,
            userId: 'user-2',
            code: 'novo-code-apos-transferencia',
        });

        renderTicketDetail();

        const botaoTransferir = await screen.findByRole('button', {
            name: /transferir ingresso/i,
        });
        await user.click(botaoTransferir);

        expect(screen.getByRole('dialog', { name: 'Transferir ingresso' })).toBeInTheDocument();

        await user.type(screen.getByLabelText('E-mail do destinatário'), 'mariana@email.com');
        await user.click(screen.getByRole('button', { name: 'Confirmar transferência' }));

        await waitFor(() => {
            expect(transferTicketApiMock).toHaveBeenCalledWith('tkt-1', {
                recipientEmail: 'mariana@email.com',
            });
            expect(routerMock.replace).toHaveBeenCalledWith('/carteira?transferido=1');
        });
    });

    it('redireciona visitante sem sessão para /login?redirect=1 sem consultar a API de ingressos', async () => {
        checkSessionApiMock.mockResolvedValue(null);

        renderTicketDetail();

        await waitFor(() => {
            expect(routerMock.replace).toHaveBeenCalledWith('/login?redirect=1');
        });
        expect(getTicketApiMock).not.toHaveBeenCalled();
    });

    it('oculta QR Code e transferência quando o evento já passou do horário de término', async () => {
        getEventApiMock.mockResolvedValue({
            ...eventoExemplo,
            startsAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
            endsAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        });

        renderTicketDetail();

        expect(await screen.findByText('Evento encerrado')).toBeInTheDocument();
        expect(screen.getByText('Encerrado')).toBeInTheDocument();
        expect(screen.queryByTestId('qr-code-svg')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /transferir ingresso/i })).not.toBeInTheDocument();
    });
});
