import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockBack = jest.fn();
let mockRole: 'customer' | 'organizer' = 'organizer';

const TEAM = [
  { id: 'm1', name: 'Rafael Nunes', email: 'rafael@eventos.com.br', role: 'org_admin', createdAt: '2026-10-01T12:00:00Z' },
  { id: 'm2', name: 'Pedro Alves', email: 'pedro@eventos.com.br', role: 'gate_operator', createdAt: '2026-10-02T12:00:00Z' },
];

const mockListTeam = jest.fn();
const mockCreateTeamMember = jest.fn();
const mockRemoveTeamMember = jest.fn();

jest.mock('@/services/profile', () => ({
  listTeam: () => mockListTeam(),
  createTeamMember: (...a: unknown[]) => mockCreateTeamMember(...a),
  removeTeamMember: (...a: unknown[]) => mockRemoveTeamMember(...a),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1', name: 'Org', email: 'o@e.com', role: mockRole } }),
}));
jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: { back: (...args: unknown[]) => mockBack(...args) },
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import TeamScreen from '../minha-conta/equipe';

beforeEach(() => {
  mockRole = 'organizer';
  mockBack.mockReset();
  mockListTeam.mockReset().mockResolvedValue(TEAM);
  mockCreateTeamMember.mockReset().mockResolvedValue({
    id: 'm3',
    name: 'Ana Souza',
    email: 'ana@eventos.com.br',
    role: 'org_admin',
    createdAt: '2026-10-05T12:00:00Z',
    temporaryPassword: 'Temp-1234',
  });
  mockRemoveTeamMember.mockReset().mockResolvedValue(undefined);
});

describe('Gestão de Equipe (RF-101)', () => {
  it('lista os membros da equipe com os seus papéis', async () => {
    await render(<TeamScreen />);
    expect(await screen.findByText('Gestão de Equipe')).toBeTruthy();
    expect(screen.getByText('Rafael Nunes')).toBeTruthy();
    expect(screen.getByText('Administrador')).toBeTruthy();
    expect(screen.getByText('Pedro Alves')).toBeTruthy();
    expect(screen.getByText('Operador de Portaria')).toBeTruthy();
  });

  it('adiciona um membro e mostra a senha temporária', async () => {
    await render(<TeamScreen />);
    await screen.findByText('Gestão de Equipe');

    await fireEvent.press(screen.getByText('Adicionar'));
    expect(await screen.findByText('Novo Membro')).toBeTruthy();

    await fireEvent.changeText(screen.getByPlaceholderText('Digite o nome completo'), 'Ana Souza');
    await fireEvent.changeText(screen.getByPlaceholderText('nome@email.com'), 'ana@eventos.com.br');
    // "Administrador" aparece na lista (Rafael) e como opção; a última é o rádio.
    await fireEvent.press(screen.getAllByText('Administrador').at(-1)!); // seleciona org_admin
    await fireEvent.press(screen.getByText('Adicionar membro'));

    await waitFor(() =>
      expect(mockCreateTeamMember).toHaveBeenCalledWith({
        name: 'Ana Souza',
        email: 'ana@eventos.com.br',
        role: 'org_admin',
      }),
    );
    expect(await screen.findByText('Membro adicionado!')).toBeTruthy();
    expect(screen.getByText('Temp-1234')).toBeTruthy();
  });

  it('remove um membro após confirmação', async () => {
    await render(<TeamScreen />);
    await screen.findByText('Gestão de Equipe');

    await fireEvent.press(screen.getByText('Rafael Nunes'));
    expect(await screen.findByText('Remover da equipe')).toBeTruthy();
    await fireEvent.press(screen.getByText('Remover da equipe'));
    expect(await screen.findByText('Remover membro?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Remover membro'));
    await waitFor(() => expect(mockRemoveTeamMember).toHaveBeenCalledWith('m1'));
  });

  it('bloqueia o acesso de quem não gerencia a organização', async () => {
    mockRole = 'customer';
    await render(<TeamScreen />);
    await waitFor(() => expect(screen.queryByText('Gestão de Equipe')).toBeNull());
  });
});
