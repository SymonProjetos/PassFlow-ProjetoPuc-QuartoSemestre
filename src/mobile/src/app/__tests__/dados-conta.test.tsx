import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockSignOut = jest.fn();
const mockUpdateUser = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();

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
const mockUpdateProfile = jest.fn();
const mockRequestEmailChange = jest.fn();
const mockDeleteAccount = jest.fn();

jest.mock('@/services/profile', () => ({
  getProfile: () => mockGetProfile(),
  updateProfile: (...a: unknown[]) => mockUpdateProfile(...a),
  requestEmailChange: (...a: unknown[]) => mockRequestEmailChange(...a),
  deleteAccount: () => mockDeleteAccount(),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Mariana Lopes', email: 'm@e.com', role: 'customer' },
    signOut: mockSignOut,
    updateUser: mockUpdateUser,
  }),
}));
jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

import AccountDataScreen from '../minha-conta/dados';

beforeEach(() => {
  mockSignOut.mockReset().mockResolvedValue(undefined);
  mockUpdateUser.mockReset();
  mockReplace.mockReset();
  mockBack.mockReset();
  mockGetProfile.mockReset().mockResolvedValue(PROFILE);
  mockUpdateProfile.mockReset().mockResolvedValue({ ...PROFILE, name: 'Mariana Souza' });
  mockRequestEmailChange.mockReset().mockResolvedValue(undefined);
  mockDeleteAccount.mockReset().mockResolvedValue(undefined);
});

describe('Dados da Conta e Segurança (RF-101, RF-103)', () => {
  it('carrega os dados cadastrais (nome, e-mail e CPF travado)', async () => {
    await render(<AccountDataScreen />);
    expect(await screen.findByText('Dados Cadastrais')).toBeTruthy();
    expect(screen.getByDisplayValue('Mariana Lopes')).toBeTruthy();
    expect(screen.getByDisplayValue('marianalopes@email.com')).toBeTruthy();
    expect(screen.getByText('111.444.777-35')).toBeTruthy();
    expect(screen.getByText('Segurança')).toBeTruthy();
  });

  it('salva o novo nome (RF-101)', async () => {
    await render(<AccountDataScreen />);
    await screen.findByText('Dados Cadastrais');
    await fireEvent.press(screen.getAllByText('Alterar')[0]);
    await fireEvent.changeText(screen.getByDisplayValue('Mariana Lopes'), 'Mariana Souza');
    await fireEvent.press(screen.getAllByText('Salvar Alterações')[0]);
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledWith({ name: 'Mariana Souza' }));
    expect(await screen.findByText('Nome atualizado com sucesso.')).toBeTruthy();
  });

  it('solicita a troca de e-mail e mostra a confirmação (RF-101)', async () => {
    await render(<AccountDataScreen />);
    await screen.findByText('Dados Cadastrais');
    await fireEvent.press(screen.getAllByText('Alterar')[1]);
    await fireEvent.changeText(screen.getByDisplayValue('marianalopes@email.com'), 'novo@email.com');
    await fireEvent.changeText(screen.getByPlaceholderText('Digite a senha atual'), 'senha-atual');
    await fireEvent.press(screen.getAllByText('Salvar Alterações')[0]);
    await waitFor(() =>
      expect(mockRequestEmailChange).toHaveBeenCalledWith({
        newEmail: 'novo@email.com',
        currentPassword: 'senha-atual',
      }),
    );
    expect(await screen.findByText('Confirme o seu novo e-mail')).toBeTruthy();
  });

  it('exclui a conta após confirmação e volta ao login (RF-103 / LGPD)', async () => {
    await render(<AccountDataScreen />);
    await screen.findByText('Dados Cadastrais');
    await fireEvent.press(screen.getByText('Excluir Conta'));
    expect(await screen.findByText('Excluir conta permanentemente?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Sim, excluir conta'));
    await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalled());
    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
  });
});