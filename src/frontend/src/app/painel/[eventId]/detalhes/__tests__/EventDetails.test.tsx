import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { getEventApi } from '@/api/event/get-event.api';
import { listMyEventsApi } from '@/api/event/list-my-events.api';
import { api } from '@/lib/axios';
import { EventDetails } from '../EventDetails';

jest.mock('@/api/event/get-event.api');
jest.mock('@/api/event/list-my-events.api');
jest.mock('@/lib/axios', () => ({ api: { patch: jest.fn(), post: jest.fn() } }));
jest.mock('@/providers/auth.provider', () => ({ useAuth: () => ({ user: { role: 'organizer' } }) }));

const detail = { id: 'e1', title: 'Festival', startsAt: '2027-05-01T21:00:00Z', status: 'published', kind: 'sectored', venue: { name: 'Arena', city: 'BH' }, sectors: [{ id: 's1', name: 'Pista', capacity: 100, priceCents: 5000 }] };
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(listMyEventsApi).mockResolvedValue([{ id: 'e1' }] as never);
  jest.mocked(getEventApi).mockResolvedValue(detail);
});

it('só envia os controles após salvar e atualiza os dois juntos', async () => {
  jest.mocked(api.patch).mockResolvedValue({ data: { ...detail, salesEnabled: false, checkinEnabled: false } });
  render(<EventDetails eventId="e1" />);
  expect(await screen.findByRole('heading', { name: 'Festival' })).toBeInTheDocument();
  const control = screen.getByRole('switch', { name: /vendas online/i });
  expect(control).toBeChecked();
  fireEvent.click(control);
  fireEvent.click(screen.getByRole('switch', { name: /check-in na portaria/i }));
  expect(api.patch).not.toHaveBeenCalled();
  expect(screen.getByText('Alterações ainda não salvas.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/events/e1/operations', { salesEnabled: false, checkinEnabled: false }));
  await waitFor(() => expect(control).not.toBeChecked());
  expect(await screen.findByRole('status')).toHaveTextContent('Alterações salvas.');
});

it('descarta mudanças sem chamar a API', async () => {
  render(<EventDetails eventId="e1" />);
  const control = await screen.findByRole('switch', { name: /vendas online/i });
  fireEvent.click(control);
  fireEvent.click(screen.getByRole('button', { name: 'Descartar' }));
  expect(control).toBeChecked();
  expect(api.patch).not.toHaveBeenCalled();
});

it('mantém os controles alterados ao falhar e permite uma nova tentativa', async () => {
  jest.mocked(api.patch)
    .mockRejectedValueOnce(new Error('Falha ao salvar'))
    .mockResolvedValueOnce({ data: { ...detail, salesEnabled: false } });
  render(<EventDetails eventId="e1" />);
  const control = await screen.findByRole('switch', { name: /vendas online/i });
  fireEvent.click(control);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao salvar');
  expect(control).not.toBeChecked();
  expect(screen.getByText('Alterações ainda não salvas.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Alterações salvas.');
  expect(api.patch).toHaveBeenCalledTimes(2);
});

it('pede confirmação antes de encerrar e atualiza o status', async () => {
  const started = { ...detail, startsAt: '2020-01-01T00:00:00Z' };
  jest.mocked(getEventApi).mockResolvedValue(started);
  jest.mocked(api.post).mockResolvedValue({ data: { ...started, status: 'finished', salesEnabled: false, checkinEnabled: false } });
  render(<EventDetails eventId="e1" />);
  const button = await screen.findByRole('button', { name: 'Encerrar evento' });
  fireEvent.click(button);
  let dialog = screen.getByRole('dialog', { name: 'Encerrar evento?' });
  expect(within(dialog).getByText(/Links de pagamento já emitidos podem continuar válidos/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Voltar' }));
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(button);
  dialog = screen.getByRole('dialog', { name: 'Encerrar evento?' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Encerrar evento' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/events/e1/finish'));
  expect(await screen.findByText('Encerrado')).toBeInTheDocument();
  expect(screen.getByRole('switch', { name: /check-in na portaria/i })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Encerrar evento' })).not.toBeInTheDocument();
});

it('mostra falha no modal e mantém a opção de tentar novamente', async () => {
  jest.mocked(getEventApi).mockResolvedValue({ ...detail, startsAt: '2020-01-01T00:00:00Z' });
  jest.mocked(api.post).mockRejectedValueOnce(new Error('Falha'));
  render(<EventDetails eventId="e1" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Encerrar evento' }));
  const dialog = screen.getByRole('dialog', { name: 'Encerrar evento?' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Encerrar evento' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Falha');
  expect(within(dialog).getByRole('button', { name: 'Encerrar evento' })).toBeEnabled();
});

it('avisa quando há alterações pendentes nos controles', async () => {
  jest.mocked(getEventApi).mockResolvedValue({ ...detail, startsAt: '2020-01-01T00:00:00Z' });
  render(<EventDetails eventId="e1" />);
  fireEvent.click(await screen.findByRole('switch', { name: /vendas online/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar evento' }));
  expect(within(screen.getByRole('dialog', { name: 'Encerrar evento?' })).getByText(/alterações não salvas nos controles serão descartadas/i)).toBeInTheDocument();
});

it('não mostra encerramento para evento que ainda não começou', async () => {
  jest.mocked(getEventApi).mockResolvedValue({ ...detail, startsAt: new Date(Date.now() + 60_000).toISOString() });
  render(<EventDetails eventId="e1" />);
  await screen.findByRole('heading', { name: 'Festival' });
  expect(screen.queryByRole('button', { name: 'Encerrar evento' })).not.toBeInTheDocument();
});

it('não consulta detalhes quando o evento não pertence à organização', async () => {
  jest.mocked(listMyEventsApi).mockResolvedValue([]);
  render(<EventDetails eventId="e1" />);
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(getEventApi).not.toHaveBeenCalled();
});

it('abre e fecha o modal com capacidade e preços dos setores', async () => {
  render(<EventDetails eventId="e1" />);
  await screen.findByRole('heading', { name: 'Festival' });
  fireEvent.click(screen.getByRole('button', { name: /setores e lotes/i }));
  expect(screen.getByRole('dialog', { name: 'Setores e lotes' })).toBeInTheDocument();
  expect(screen.getByText('Pista · 100 vagas')).toBeInTheDocument();
  expect(screen.getByText(/Preço: R\$\s*50,00/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar setores e lotes' }));
  expect(screen.queryByRole('dialog', { name: 'Setores e lotes' })).not.toBeInTheDocument();
});
