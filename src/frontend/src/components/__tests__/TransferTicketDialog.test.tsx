import { AxiosError, type AxiosResponse } from 'axios';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { transferTicketApi } from '@/api/tickets/transfer-ticket.api';
import { TicketStatus, type Ticket } from '@/utils/types/ticket.type';
import { TransferTicketDialog } from '../TransferTicketDialog';

jest.mock('@/api/tickets/transfer-ticket.api');

const transferTicketApiMock = transferTicketApi as jest.MockedFunction<typeof transferTicketApi>;

const ingressoTransferido: Ticket = {
  id: 'tkt-1',
  code: 'novo-codigo-rotacionado',
  issueKey: 'ord-1:0:0',
  orderId: 'ord-1',
  userId: 'user-2',
  eventId: 'ev-1',
  sectorId: 'sec-pista',
  seatId: 'A-12',
  status: TicketStatus.VALID,
  createdAt: '2026-10-25T14:00:00.000Z',
};

describe('TransferTicketDialog (RF-115 + RF-120)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exibe avisos sobre ação irreversível, invalidação do QR Code e e-mail ao destinatário', () => {
    render(
      <TransferTicketDialog
        open
        ticketId="tkt-1"
        eventTitle="Festival PassFlow 2026"
        sectorName="Pista VIP"
        seatId="A-12"
        currentUserEmail="titular@email.com"
        onClose={jest.fn()}
        onTransferred={jest.fn()}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Transferir ingresso' })).toBeInTheDocument();
    expect(screen.getByText(/QR Code atual será invalidado imediatamente/i)).toBeInTheDocument();
    expect(screen.getByText(/receberá um e-mail automático/i)).toBeInTheDocument();
    expect(screen.getByText('Festival PassFlow 2026')).toBeInTheDocument();
  });

  it('valida e-mail inválido no cliente e não chama a API', async () => {
    const user = userEvent.setup();
    render(
      <TransferTicketDialog
        open
        ticketId="tkt-1"
        currentUserEmail="titular@email.com"
        onClose={jest.fn()}
        onTransferred={jest.fn()}
      />,
    );

    await user.type(screen.getByLabelText('E-mail do destinatário'), 'email-invalido');
    await user.click(screen.getByRole('button', { name: 'Confirmar transferência' }));

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument();
    expect(transferTicketApiMock).not.toHaveBeenCalled();
  });

  it('bloqueia transferência para o próprio e-mail do titular sem gastar chamada de rede', async () => {
    const user = userEvent.setup();
    render(
      <TransferTicketDialog
        open
        ticketId="tkt-1"
        currentUserEmail="titular@email.com"
        onClose={jest.fn()}
        onTransferred={jest.fn()}
      />,
    );

    await user.type(screen.getByLabelText('E-mail do destinatário'), 'TITULAR@email.com');
    await user.click(screen.getByRole('button', { name: 'Confirmar transferência' }));

    expect(
      await screen.findByText('Você não pode transferir um ingresso para o seu próprio e-mail'),
    ).toBeInTheDocument();
    expect(transferTicketApiMock).not.toHaveBeenCalled();
  });

  it('desabilita o botão durante o envio e conclui a transferência com o payload correto', async () => {
    const user = userEvent.setup();
    const onTransferred = jest.fn();

    let resolverPromessa!: (value: Ticket) => void;
    transferTicketApiMock.mockImplementation(
      () =>
        new Promise<Ticket>((resolve) => {
          resolverPromessa = resolve;
        }),
    );

    render(
      <TransferTicketDialog
        open
        ticketId="tkt-1"
        currentUserEmail="titular@email.com"
        onClose={jest.fn()}
        onTransferred={onTransferred}
      />,
    );

    await user.type(screen.getByLabelText('E-mail do destinatário'), 'amigo@email.com');
    const botaoConfirmar = screen.getByRole('button', { name: 'Confirmar transferência' });
    await user.click(botaoConfirmar);

    expect(screen.getByRole('button', { name: 'Transferindo...' })).toBeDisabled();
    expect(transferTicketApiMock).toHaveBeenCalledTimes(1);
    expect(transferTicketApiMock).toHaveBeenCalledWith('tkt-1', {
      recipientEmail: 'amigo@email.com',
    });

    resolverPromessa(ingressoTransferido);

    await waitFor(() => {
      expect(onTransferred).toHaveBeenCalledWith(ingressoTransferido, 'amigo@email.com');
    });
  });

  it('exibe a mensagem do backend quando o destinatário não possui cadastro (404)', async () => {
    const user = userEvent.setup();
    const erro404 = new AxiosError(
      'Not Found',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 404,
        data: {
          statusCode: 404,
          message: 'Destinatário não encontrado (certifique-se de que o e-mail possui cadastro).',
        },
      } as AxiosResponse,
    );
    transferTicketApiMock.mockRejectedValue(erro404);

    render(
      <TransferTicketDialog
        open
        ticketId="tkt-1"
        currentUserEmail="titular@email.com"
        onClose={jest.fn()}
        onTransferred={jest.fn()}
      />,
    );

    await user.type(screen.getByLabelText('E-mail do destinatário'), 'semconta@email.com');
    await user.click(screen.getByRole('button', { name: 'Confirmar transferência' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/destinatário não encontrado/i);
  });

  it('fecha ao pressionar Escape sem chamar a API', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();

    render(
      <TransferTicketDialog
        open
        ticketId="tkt-1"
        onClose={onClose}
        onTransferred={jest.fn()}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(transferTicketApiMock).not.toHaveBeenCalled();
  });
});

