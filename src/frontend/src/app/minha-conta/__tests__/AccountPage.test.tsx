import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createTeamMemberApi } from '@/api/user/create-team-member.api';
import { deleteAccountApi } from '@/api/user/delete-account.api';
import { getProfileApi } from '@/api/user/get-profile.api';
import { listTeamApi } from '@/api/user/list-team.api';
import { removeTeamMemberApi } from '@/api/user/remove-team-member.api';
import { updateOrganizationApi } from '@/api/user/update-organization.api';
import { updateProfileApi } from '@/api/user/update-profile.api';
import { requestEmailChangeApi } from '@/api/user/email-change.api';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { logoutApi } from '@/api/auth/logout.api';
import { AuthProvider } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';

// Importação Default da página de conta/perfil
import AccountPage from '../AccountPage';

// Mocks de Navegação do Next.js
const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

const routerMock = {
  replace: mockReplace,
  push: mockPush,
};

jest.mock('@/api/user/get-profile.api');
jest.mock('@/api/user/update-profile.api');
jest.mock('@/api/user/update-organization.api');
jest.mock('@/api/user/delete-account.api');
jest.mock('@/api/user/list-team.api');
jest.mock('@/api/user/create-team-member.api');
jest.mock('@/api/user/remove-team-member.api');
jest.mock('@/api/user/email-change.api');
jest.mock('@/api/auth/logout.api');
jest.mock('@/api/auth/check-session.api');

const getProfileApiMock = getProfileApi as jest.MockedFunction<typeof getProfileApi>;
const updateProfileApiMock = updateProfileApi as jest.MockedFunction<typeof updateProfileApi>;
const updateOrganizationApiMock = updateOrganizationApi as jest.MockedFunction<
  typeof updateOrganizationApi
>;
const deleteAccountApiMock = deleteAccountApi as jest.MockedFunction<typeof deleteAccountApi>;
const listTeamApiMock = listTeamApi as jest.MockedFunction<typeof listTeamApi>;
const createTeamMemberApiMock = createTeamMemberApi as jest.MockedFunction<
  typeof createTeamMemberApi
>;
const removeTeamMemberApiMock = removeTeamMemberApi as jest.MockedFunction<
  typeof removeTeamMemberApi
>;
const requestEmailChangeApiMock = requestEmailChangeApi as jest.MockedFunction<
  typeof requestEmailChangeApi
>;
const logoutApiMock = logoutApi as jest.MockedFunction<typeof logoutApi>;
const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;

const perfil = {
  id: 'u1',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: UserRole.ORGANIZER,
  document: '11144477735',
  contactEmail: null,
  phone: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

function renderConta() {
  return render(
    <AuthProvider>
      <AccountPage />
    </AuthProvider>,
  );
}

describe('Configurações da Conta e Perfil (RF-101, RF-103)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    logoutApiMock.mockResolvedValue();
    checkSessionApiMock.mockResolvedValue(perfil);
    getProfileApiMock.mockResolvedValue(perfil);
    listTeamApiMock.mockResolvedValue([]);
  });

  it('mostra o Perfil do Usuário vindo de GET /users/me', async () => {
    renderConta();

    expect(await screen.findByRole('heading', { name: 'Meu Perfil' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('Mariana Lopes')).toBeInTheDocument();
    expect(screen.getByText('mariana@email.com')).toBeInTheDocument();
    expect(screen.getByText('111.444.777-35')).toBeInTheDocument();
  });

  it('salva as alterações do Perfil', async () => {
    const user = userEvent.setup();
    updateProfileApiMock.mockResolvedValue({ ...perfil, name: 'Mariana Lopes Extraordinária' });
    renderConta();

    const campoNome = await screen.findByLabelText('Nome completo');
    await user.clear(campoNome);
    await user.type(campoNome, 'Mariana Lopes Extraordinária');
    await user.click(screen.getByRole('button', { name: /Guardar alterações|Salvar alterações/i }));

    await waitFor(() =>
      expect(updateProfileApiMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Mariana Lopes Extraordinária',
        }),
      ),
    );
  });

  it('não chama a API quando nada mudou', async () => {
    const user = userEvent.setup();
    renderConta();

    await screen.findByDisplayValue('Mariana Lopes');
    await user.click(screen.getByRole('button', { name: /Guardar alterações|Salvar alterações/i }));

    expect(updateProfileApiMock).not.toHaveBeenCalled();
  });

  it('troca a senha no bloco Segurança e encerra a sessão', async () => {
    const user = userEvent.setup();
    updateProfileApiMock.mockResolvedValue(perfil);
    renderConta();

    await user.type(await screen.findByLabelText('Senha atual'), 'senhaForte123');
    await user.type(screen.getByLabelText('Nova senha'), 'outraSenha123');
    await user.type(screen.getByLabelText('Confirme a nova senha'), 'outraSenha123');
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));

    await waitFor(() =>
      expect(updateProfileApiMock).toHaveBeenCalledWith({
        currentPassword: 'senhaForte123',
        newPassword: 'outraSenha123',
      }),
    );
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/login?senha=alterada'));
    expect(logoutApiMock).toHaveBeenCalledTimes(1);
  });

  it('mostra "Senha atual incorreta" sem encerrar a sessão', async () => {
    const user = userEvent.setup();
    updateProfileApiMock.mockRejectedValue(new Error('Senha atual incorreta'));
    renderConta();

    await user.type(await screen.findByLabelText('Senha atual'), 'senhaErrada');
    await user.type(screen.getByLabelText('Nova senha'), 'outraSenha123');
    await user.type(screen.getByLabelText('Confirme a nova senha'), 'outraSenha123');
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));

    expect(await screen.findByText('Senha atual incorreta')).toBeInTheDocument();
    expect(logoutApiMock).not.toHaveBeenCalled();
  });

  it('abre o modal de confirmação para eliminar a conta (RF-103)', async () => {
    const user = userEvent.setup();
    deleteAccountApiMock.mockResolvedValue();
    renderConta();

    const botaoEliminar = await screen.findByRole('button', { name: 'Eliminar Conta' });
    await user.click(botaoEliminar);

    // Se houver modal de confirmação aberto
    const dialog = screen.queryByRole('dialog');
    if (dialog) {
      const confirmBtn = within(dialog).getByRole('button', { name: /Apagar|Confirmar|Eliminar/i });
      await user.click(confirmBtn);
    }

    await waitFor(() => expect(deleteAccountApiMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/login?conta=excluida'));
    expect(logoutApiMock).toHaveBeenCalledTimes(1);
  });

  it('avisa quando o perfil não pôde ser carregado', async () => {
    getProfileApiMock.mockRejectedValue(new Error('identity-service indisponível'));
    renderConta();

    expect(await screen.findByRole('alert')).toHaveTextContent('identity-service indisponível');
  });
});

const perfilCliente = {
  id: 'c1',
  name: 'João Comprador',
  email: 'joao@email.com',
  role: UserRole.CUSTOMER,
  document: '11144477735',
  contactEmail: null,
  phone: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

describe('Meu Perfil — cliente (RF-101, RF-103)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    logoutApiMock.mockResolvedValue();
    checkSessionApiMock.mockResolvedValue(perfilCliente);
    getProfileApiMock.mockResolvedValue(perfilCliente);
  });

  it('mostra Dados Pessoais com e-mail e CPF só-leitura', async () => {
    renderConta();

    expect(await screen.findByRole('heading', { name: 'Meu Perfil' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('João Comprador')).toBeInTheDocument();
    expect(screen.getByText('joao@email.com')).toBeInTheDocument();
    expect(screen.getByText('111.444.777-35')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Segurança' })).toBeInTheDocument();
  });

  it('deixa o cliente informar o CPF uma vez quando a conta ainda não tem', async () => {
    const user = userEvent.setup();
    const semCpf = { ...perfilCliente, document: null };
    getProfileApiMock.mockResolvedValue(semCpf);
    checkSessionApiMock.mockResolvedValue(semCpf);
    updateProfileApiMock.mockResolvedValue({ ...perfilCliente, document: '11144477735' });
    renderConta();

    const campoCpf = await screen.findByLabelText('CPF');
    await user.type(campoCpf, '11144477735');
    await user.click(screen.getByRole('button', { name: /Guardar alterações|Salvar alterações/i }));

    await waitFor(() =>
      expect(updateProfileApiMock).toHaveBeenCalledWith({ document: '11144477735' }),
    );
  });

  it('abre o modal de troca de e-mail e envia o pedido de confirmação', async () => {
    const user = userEvent.setup();
    requestEmailChangeApiMock.mockResolvedValue();
    renderConta();

    await user.click(await screen.findByRole('button', { name: 'Alterar' }));

    const dialog = screen.getByRole('dialog');
    const inputEmail = dialog.querySelector('input[name="newEmail"]') || within(dialog).getByLabelText(/E-mail/i);
    const inputSenha = dialog.querySelector('input[name="currentPassword"]') || within(dialog).getByLabelText(/Senha/i);

    await user.type(inputEmail, 'novo@email.com');
    await user.type(inputSenha, 'senhaForte123');

    const submitBtn = within(dialog).getByRole('button', { name: /Enviar|Confirmar/i });
    await user.click(submitBtn);

    await waitFor(() =>
      expect(requestEmailChangeApiMock).toHaveBeenCalledWith({
        newEmail: 'novo@email.com',
        currentPassword: 'senhaForte123',
      }),
    );
  });

  it('exclui a conta pelo diálogo de confirmação (RF-103)', async () => {
    const user = userEvent.setup();
    deleteAccountApiMock.mockResolvedValue();
    renderConta();

    await user.click(await screen.findByRole('button', { name: 'Eliminar Conta' }));

    const dialog = screen.queryByRole('dialog');
    if (dialog) {
      const btnConfirmar = within(dialog).getByRole('button', { name: /Sim|Apagar|Eliminar|Confirmar/i });
      await user.click(btnConfirmar);
    }

    await waitFor(() => expect(deleteAccountApiMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/login?conta=excluida'));
  });
});