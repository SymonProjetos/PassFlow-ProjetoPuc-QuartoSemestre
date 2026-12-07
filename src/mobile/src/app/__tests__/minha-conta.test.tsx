import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockSignOut = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockRole: 'customer' | 'organizer' = 'customer';

const PROFILE = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'marianalopes@email.com',
  role: 'customer' as const,
  document: '11144477735',
  createdAt: '2026-10-06T14:32:00Z',
  updatedAt: '2026-10-06T15:10:00Z',
};

const mockGetProfile = jest.fn();
const mockListTeam = jest.fn();

jest.mock('@/services/profile', () => ({
  getProfile: () => mockGetProfile(),
  listTeam: () => mockListTeam(),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Mariana Lopes', email: 'm@e.com', role: mockRole },
    signOut: mockSignOut,
    updateUser: jest.fn(),
  }),
}));
jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    push: (...args: unknown[]) => mockPush(...args),
  },
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import AccountScreen from '../minha-conta';

beforeEach(() => {
  mockRole = 'customer';
  mockSignOut.mockReset().mockResolvedValue(undefined);
  mockReplace.mockReset();
  mockPush.mockReset();
  mockGetProfile.mockReset().mockResolvedValue(PROFILE);
  mockListTeam.mockReset().mockResolvedValue([{ id: 'm1' }, { id: 'm2' }]);
});

describe('Meu Perfil — menu (RF-101)', () => {
  it('carrega e exibe o cartão do perfil', async () => {
    await render(<AccountScreen />);
    expect(await screen.findByText('Meu Perfil')).toBeTruthy();
    expect(screen.getByText('Mariana Lopes')).toBeTruthy();
    expect(screen.getByText('marianalopes@email.com')).toBeTruthy();
    expect(screen.getByText('Dados da Conta e Segurança')).toBeTruthy();
  });

  it('abre "Dados da Conta e Segurança" ao tocar no item', async () => {
    await render(<AccountScreen />);
    await screen.findByText('Meu Perfil');
    await fireEvent.press(screen.getByText('Dados da Conta e Segurança'));
    expect(mockPush).toHaveBeenCalledWith('/minha-conta/dados');
  });

  it('renderiza o menu do organizador com acesso aos dados da conta', async () => {
    mockRole = 'organizer';
    await render(<AccountScreen />);
    expect(await screen.findByText('Meu Perfil')).toBeTruthy();
    expect(screen.getByText('Dados da Conta e Segurança')).toBeTruthy();
    expect(screen.queryByText('Meus eventos')).toBeNull();
  });

  it('não mostra Meus eventos para o comprador', async () => {
    await render(<AccountScreen />);
    await screen.findByText('Dados da Conta e Segurança');
    expect(screen.queryByText('Meus eventos')).toBeNull();
  });

  it('encerra a sessão e volta ao login ao tocar em "Sair da Conta"', async () => {
    await render(<AccountScreen />);
    await screen.findByText('Meu Perfil');
    await fireEvent.press(screen.getByText('Sair da Conta'));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
  });

  it('não exibe itens removidos de gestão de equipe no menu principal', async () => {
    mockRole = 'customer';
    await render(<AccountScreen />);
    await screen.findByText('Meu Perfil');
    expect(screen.queryByText('Gestão de Equipe')).toBeNull();
    expect(screen.queryByText('Organizador')).toBeNull();

    mockRole = 'organizer';
    await render(<AccountScreen />);
    expect(await screen.findByText('Meu Perfil')).toBeTruthy();
    expect(screen.queryByText('Gestão de Equipe')).toBeNull();
  });
});