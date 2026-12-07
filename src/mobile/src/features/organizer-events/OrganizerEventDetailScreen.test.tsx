import { fireEvent, render, screen } from '@testing-library/react-native';
import OrganizerEventDetailScreen from './OrganizerEventDetailScreen';
import { finishEvent, getEvent, listMyEvents, updateEventOperations } from '@/services/events';

let mockRole = 'organizer';
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ id: 'e1' }) }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { role: mockRole } }) }));
jest.mock('@/services/events', () => ({ listMyEvents: jest.fn(), getEvent: jest.fn(), updateEventOperations: jest.fn(), finishEvent: jest.fn(), resolveEventImageUrl: () => null }));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) => visible ? children : null }));

const event = { id: 'e1', title: 'Festival', kind: 'sectored' as const, category: 'show', startsAt: '2027-01-01T18:00:00Z', status: 'published' as const, venue: { name: 'Arena', city: 'São Paulo' }, sectors: [{ id: 's1', name: 'Pista', capacity: 100, priceCents: 12000, ticketBatches: [{ name: 'Lote 1', totalQty: 100, variations: [{ name: 'Inteira', priceCents: 12000 }] }] }] };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(listMyEvents).mockReset();
  jest.mocked(getEvent).mockReset();
  jest.mocked(updateEventOperations).mockReset();
  jest.mocked(finishEvent).mockReset();
  mockRole = 'organizer';
});

it('carrega detalhes apenas de evento vinculado e mostra setores e preços', async () => {
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue(event);
  await render(<OrganizerEventDetailScreen />);
  expect(await screen.findByText('Festival')).toBeTruthy();
  expect(screen.getByText('Publicado')).toBeTruthy();
  expect(screen.getByText(/1 setor · R\$\s*120,00/)).toBeTruthy();
  await fireEvent.press(await screen.findByText('Setores e Lotes'));
  expect(await screen.findByText('Pista (100 vagas)')).toBeTruthy();
  expect(screen.getByText(/Inteira: R\$\s*120,00/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Fechar setores e lotes'));
  expect(screen.queryByText('Pista (100 vagas)')).toBeNull();
});

it('não carrega detalhes de evento fora da lista vinculada', async () => {
  jest.mocked(listMyEvents).mockResolvedValue([]);
  await render(<OrganizerEventDetailScreen />);
  expect(await screen.findByText('Não foi possível carregar o evento vinculado.')).toBeTruthy();
  expect(getEvent).not.toHaveBeenCalled();
});

it('salva os dois controles em uma requisição', async () => {
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue(event);
  jest.mocked(updateEventOperations).mockResolvedValue({ ...event, salesEnabled: false, checkinEnabled: false });
  await render(<OrganizerEventDetailScreen />);
  const control = await screen.findByLabelText('Vendas online');
  expect(control.props.accessibilityState?.checked).toBe(true);
  await fireEvent.press(control);
  await fireEvent.press(screen.getByLabelText('Check-in na portaria'));
  expect(updateEventOperations).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Salvar alterações'));
  expect(updateEventOperations).toHaveBeenCalledWith('e1', { salesEnabled: false, checkinEnabled: false });
  expect((await screen.findByLabelText('Vendas online')).props.accessibilityState?.checked).toBe(false);
  expect(await screen.findByText('Alterações salvas.')).toBeTruthy();
});

it('descarta mudanças sem chamar a API', async () => {
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue(event);
  await render(<OrganizerEventDetailScreen />);
  const control = await screen.findByLabelText('Vendas online');
  await fireEvent.press(control);
  await fireEvent.press(screen.getByText('Descartar'));
  expect(screen.getByLabelText('Vendas online').props.accessibilityState?.checked).toBe(true);
  expect(updateEventOperations).not.toHaveBeenCalled();
});

it('mantém as alterações ao falhar e permite salvar novamente', async () => {
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue(event);
  jest.mocked(updateEventOperations)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ ...event, salesEnabled: false });
  await render(<OrganizerEventDetailScreen />);
  await fireEvent.press(await screen.findByLabelText('Vendas online'));
  await fireEvent.press(screen.getByText('Salvar alterações'));
  expect(await screen.findByText('Não foi possível salvar os controles. Tente novamente.')).toBeTruthy();
  expect(screen.getByLabelText('Vendas online').props.accessibilityState?.checked).toBe(false);
  expect(screen.getByText('Alterações ainda não salvas.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Salvar alterações'));
  expect(updateEventOperations).toHaveBeenCalledTimes(2);
  expect(await screen.findByText('Alterações salvas.')).toBeTruthy();
});

it('permite ao administrador vinculado alterar controles, mas não encerrar o evento', async () => {
  mockRole = 'org_admin';
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue({ ...event, startsAt: '2020-01-01T00:00:00Z' });
  jest.mocked(updateEventOperations).mockResolvedValue({ ...event, salesEnabled: false });
  await render(<OrganizerEventDetailScreen />);
  const sales = await screen.findByLabelText('Vendas online');
  expect(sales.props.accessibilityState?.disabled).toBe(false);
  expect(screen.queryByText('Encerrar evento')).toBeNull();
  await fireEvent.press(sales);
  await fireEvent.press(screen.getByText('Salvar alterações'));
  expect(updateEventOperations).toHaveBeenCalledWith('e1', { salesEnabled: false });
});

it('mostra controles somente para leitura ao operador e não permite encerramento', async () => {
  mockRole = 'gate_operator';
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue({ ...event, startsAt: '2020-01-01T00:00:00Z' });
  await render(<OrganizerEventDetailScreen />);
  expect((await screen.findByLabelText('Vendas online')).props.accessibilityState?.disabled).toBe(true);
  expect(screen.getByLabelText('Check-in na portaria').props.accessibilityState?.disabled).toBe(true);
  expect(screen.queryByText('Encerrar evento')).toBeNull();
  expect(updateEventOperations).not.toHaveBeenCalled();
});

it('confirma o encerramento e atualiza o status e os controles', async () => {
  const started = { ...event, startsAt: '2020-01-01T00:00:00Z' };
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue(started);
  jest.mocked(finishEvent).mockResolvedValue({ ...started, status: 'finished', salesEnabled: false, checkinEnabled: false });
  await render(<OrganizerEventDetailScreen />);
  await fireEvent.press(await screen.findByText('Encerrar evento'));
  expect(finishEvent).not.toHaveBeenCalled();
  await fireEvent.press(screen.getAllByText('Encerrar evento')[1]);
  expect(finishEvent).toHaveBeenCalledWith('e1');
  expect(await screen.findByText('Encerrado')).toBeTruthy();
  expect(screen.getByLabelText('Check-in na portaria').props.accessibilityState?.disabled).toBe(true);
});

it('não mostra encerramento para evento que ainda não começou', async () => {
  jest.mocked(listMyEvents).mockResolvedValue([event]);
  jest.mocked(getEvent).mockResolvedValue({ ...event, startsAt: new Date(Date.now() + 60_000).toISOString() });
  await render(<OrganizerEventDetailScreen />);
  await screen.findByText('Festival');
  expect(screen.queryByText('Encerrar evento')).toBeNull();
});