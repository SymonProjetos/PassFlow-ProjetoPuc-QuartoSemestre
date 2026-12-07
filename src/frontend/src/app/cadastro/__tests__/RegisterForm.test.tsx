import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock } from '@/test-utils/router-mock';
import { registerApi } from '@/api/auth/register.api';
import { checkSessionApi } from '@/api/auth/check-session.api';
import { AuthProvider } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import { RegisterForm } from '../RegisterForm';

jest.mock('@/api/auth/register.api');
// O AuthProvider pergunta ao backend, ao montar, se o cookie de sessão vale.
jest.mock('@/api/auth/check-session.api');

const registerApiMock = registerApi as jest.MockedFunction<typeof registerApi>;
const checkSessionApiMock = checkSessionApi as jest.MockedFunction<typeof checkSessionApi>;

const respostaDeCadastro = {
  accessToken: 'jwt-de-teste',
  tokenType: 'Bearer' as const,
  expiresIn: 3600,
  user: { id: 'u1', name: 'Mariana Lopes', email: 'mariana@email.com', role: UserRole.CUSTOMER },
};

/** Monta a tela e espera o AuthProvider terminar de conferir a sessão. */
async function renderCadastro() {
  const utils = render(
    <AuthProvider>
      <RegisterForm />
    </AuthProvider>,
  );
  await waitFor(() => expect(checkSessionApiMock).toHaveBeenCalled());
  return utils;
}

/** Preenche os campos comuns aos dois perfis. */
async function preencherBase(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nome'), 'Mariana Lopes');
  await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
  await user.type(screen.getByLabelText('Senha'), 'senhaForte123');
  await user.type(screen.getByLabelText('Confirme a senha'), 'senhaForte123');
  await user.click(screen.getByRole('checkbox'));
}

describe('Tela de cadastro (RF-101)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    // sem sessão aberta
    checkSessionApiMock.mockResolvedValue(null);
  });

  it('cadastra cliente com o perfil customer', async () => {
    const user = userEvent.setup();
    registerApiMock.mockResolvedValue(respostaDeCadastro);
    await renderCadastro();

    await preencherBase(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    await waitFor(() =>
      expect(registerApiMock).toHaveBeenCalledWith({
        name: 'Mariana Lopes',
        email: 'mariana@email.com',
        password: 'senhaForte123',
        role: UserRole.CUSTOMER,
      }),
    );
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/'));
  });

  it('não pede CPF/CNPJ do comprador', async () => {
    await renderCadastro();

    expect(screen.queryByLabelText('CPF/CNPJ')).not.toBeInTheDocument();
  });

  it('pede CPF/CNPJ ao escolher "Quero Criar Eventos"', async () => {
    const user = userEvent.setup();
    await renderCadastro();

    await user.click(screen.getByRole('tab', { name: 'Quero Criar Eventos' }));

    expect(await screen.findByLabelText('CPF/CNPJ')).toBeInTheDocument();
  });

  it('aplica a máscara enquanto o CPF é digitado', async () => {
    const user = userEvent.setup();
    await renderCadastro();

    await user.click(screen.getByRole('tab', { name: 'Quero Criar Eventos' }));
    await user.type(await screen.findByLabelText('CPF/CNPJ'), '11144477735');

    expect(screen.getByLabelText('CPF/CNPJ')).toHaveValue('111.444.777-35');
  });

  it('recusa CPF com dígito verificador errado', async () => {
    const user = userEvent.setup();
    await renderCadastro();

    await user.click(screen.getByRole('tab', { name: 'Quero Criar Eventos' }));
    await user.type(await screen.findByLabelText('CPF/CNPJ'), '11144477700');
    await preencherBase(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByText('Informe um CPF ou CNPJ válido')).toBeInTheDocument();
    expect(registerApiMock).not.toHaveBeenCalled();
  });

  it('envia o documento do organizador só com dígitos', async () => {
    const user = userEvent.setup();
    registerApiMock.mockResolvedValue(respostaDeCadastro);
    await renderCadastro();

    await user.click(screen.getByRole('tab', { name: 'Quero Criar Eventos' }));
    await user.type(await screen.findByLabelText('CPF/CNPJ'), '11222333000181');
    await preencherBase(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    await waitFor(() =>
      expect(registerApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ role: UserRole.ORGANIZER, document: '11222333000181' }),
      ),
    );
  });

  it('recusa senhas diferentes', async () => {
    const user = userEvent.setup();
    await renderCadastro();

    await user.type(screen.getByLabelText('Nome'), 'Mariana Lopes');
    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaForte123');
    await user.type(screen.getByLabelText('Confirme a senha'), 'outraSenha123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByText('As senhas não conferem')).toBeInTheDocument();
    expect(registerApiMock).not.toHaveBeenCalled();
  });

  it('recusa senha menor que o mínimo aceito pelo backend', async () => {
    const user = userEvent.setup();
    await renderCadastro();

    await user.type(screen.getByLabelText('Nome'), 'Mariana Lopes');
    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'curta');
    await user.type(screen.getByLabelText('Confirme a senha'), 'curta');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(
      await screen.findByText('A senha precisa ter ao menos 8 caracteres'),
    ).toBeInTheDocument();
  });

  it('exige o aceite dos termos', async () => {
    const user = userEvent.setup();
    await renderCadastro();

    await user.type(screen.getByLabelText('Nome'), 'Mariana Lopes');
    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaForte123');
    await user.type(screen.getByLabelText('Confirme a senha'), 'senhaForte123');
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(
      await screen.findByText('É preciso aceitar os termos para continuar'),
    ).toBeInTheDocument();
    expect(registerApiMock).not.toHaveBeenCalled();
  });

  it('mostra o conflito de e-mail já cadastrado devolvido pelo backend', async () => {
    const user = userEvent.setup();
    registerApiMock.mockRejectedValue(new Error('E-mail já cadastrado'));
    await renderCadastro();

    await preencherBase(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail já cadastrado');
  });
});
