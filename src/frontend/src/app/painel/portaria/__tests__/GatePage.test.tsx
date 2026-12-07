import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { listGateEventsApi } from '../gate-events.api';
import { validateTicketApi } from '@/api/tickets/validate-ticket.api';
import { useAuth } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import { GatePage } from '../GatePage';

jest.mock('../gate-events.api');
jest.mock('@/api/tickets/validate-ticket.api');
jest.mock('@/providers/auth.provider');
jest.mock('../QrCamera', () => ({ QrCamera: () => <div>Câmera</div> }));
const eventsMock = jest.mocked(listGateEventsApi);
const validateMock = jest.mocked(validateTicketApi);
const authMock = jest.mocked(useAuth);

beforeEach(() => {
  jest.clearAllMocks();
  authMock.mockReturnValue({ user: { id: 'op', name: 'Operador', email: 'op@example.test', role: UserRole.GATE_OPERATOR }, ready: true, signIn: jest.fn(), signOut: jest.fn(), updateSessionUser: jest.fn() });
  eventsMock.mockResolvedValue([{ id: 'evento', title: 'Festival PassFlow', sectors: [{ id: 'pista', name: 'Pista' }] }]);
});

async function openManual() {
  const user = userEvent.setup();
  render(<GatePage />);
  await screen.findByRole('option', { name: 'Festival PassFlow' });
  await user.selectOptions(screen.getByLabelText('Evento'), 'evento');
  await user.click(screen.getByRole('button', { name: 'Digitar código' }));
  await user.type(screen.getByLabelText('Código do ingresso'), 'AbC1234567890def');
  return user;
}

it('só permite a operação com perfil de portaria', () => {
  authMock.mockReturnValue({ ...authMock(), user: { ...authMock().user!, role: UserRole.CUSTOMER } });
  render(<GatePage />);
  expect(screen.getByText('Seu perfil atual não possui essa permissão.')).toBeVisible();
  expect(eventsMock).not.toHaveBeenCalled();
});

it.each([UserRole.ORGANIZER, UserRole.ORG_ADMIN])('mostra orientação gerencial sem validar entradas para %s', async role => {
  authMock.mockReturnValue({ ...authMock(), user: { ...authMock().user!, role } });
  render(<GatePage />);
  expect(screen.getByRole('link', { name: 'Gerenciar equipe' })).toHaveAttribute('href', '/painel/configuracoes');
  expect(screen.getByRole('link', { name: 'Acessar painel de eventos' })).toHaveAttribute('href', '/painel/eventos');
  expect(screen.queryByRole('button', { name: 'Validar ingresso' })).not.toBeInTheDocument();
  expect(eventsMock).not.toHaveBeenCalled();
  expect(validateMock).not.toHaveBeenCalled();
});

it('envia o código sem mudar maiúsculas e exige nova leitura explícita', async () => {
  validateMock.mockResolvedValue({ allowed: true, ticket: { sectorId: 'pista', usedAt: new Date().toISOString() } });
  const user = await openManual();
  await user.click(screen.getByRole('button', { name: 'Validar ingresso' }));
  expect(await screen.findByRole('heading', { name: 'Entrada liberada' })).toBeVisible();
  expect(validateMock).toHaveBeenCalledWith('AbC1234567890def', 'evento');
  expect(screen.getByRole('button', { name: 'Validar ingresso' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Próxima leitura' }));
  expect(screen.getByLabelText('Código do ingresso')).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Validar ingresso' })).toBeEnabled();
});

it.each([
  ['already_used', 'Ingresso já utilizado'],
  ['cancelled', 'Ingresso cancelado'],
  ['not_found', 'Ingresso não encontrado'],
  ['wrong_event', 'Ingresso de outro evento'],
] as const)('mostra a recusa %s mesmo com resposta HTTP de sucesso', async (reason, heading) => {
  validateMock.mockResolvedValue({ allowed: false, reason });
  const user = await openManual();
  await user.click(screen.getByRole('button', { name: 'Validar ingresso' }));
  expect(await screen.findByRole('heading', { name: heading })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Entrada liberada' })).not.toBeInTheDocument();
});

it('não libera nem reenvia automaticamente quando a conexão falha', async () => {
  validateMock.mockRejectedValue(new Error('timeout'));
  const user = await openManual();
  await user.click(screen.getByRole('button', { name: 'Validar ingresso' }));
  expect(await screen.findByRole('heading', { name: 'Entrada não confirmada' })).toBeVisible();
  expect(validateMock).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Aguardando a primeira leitura')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Validar ingresso' })).toBeDisabled();
});

it('permite recarregar os eventos após uma falha', async () => {
  eventsMock.mockRejectedValueOnce(new Error('offline'));
  const user = userEvent.setup();
  render(<GatePage />);
  await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
  await waitFor(() => expect(screen.getByRole('option', { name: 'Festival PassFlow' })).toBeInTheDocument());
});
