import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routerMock, setSearchParams } from '@/test-utils/router-mock';
import { resetPasswordApi } from '@/api/auth/password-recovery.api';
import { ResetPasswordForm } from '../ResetPasswordForm';

jest.mock('@/api/auth/password-recovery.api');

const resetPasswordApiMock = resetPasswordApi as jest.MockedFunction<typeof resetPasswordApi>;

/** Token de 64 hexadecimais, no formato que o identity-service gera. */
const TOKEN = 'a'.repeat(64);

describe('Tela de nova senha (RF-102)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setSearchParams(`token=${TOKEN}`);
  });

  it('avisa quando o link veio sem token', async () => {
    setSearchParams('');
    render(<ResetPasswordForm />);

    expect(screen.getByRole('heading', { name: 'Link inválido' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument();
  });

  it('grava a nova senha e manda entrar de novo', async () => {
    const user = userEvent.setup();
    resetPasswordApiMock.mockResolvedValue();
    render(<ResetPasswordForm />);

    await user.type(screen.getByLabelText('Nova senha'), 'outraSenha123');
    await user.type(screen.getByLabelText('Confirme a nova senha'), 'outraSenha123');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    await waitFor(() =>
      expect(resetPasswordApiMock).toHaveBeenCalledWith(TOKEN, 'outraSenha123'),
    );
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/login?senha=alterada'));
  });

  it('recusa senhas diferentes antes de chamar a API', async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm />);

    await user.type(screen.getByLabelText('Nova senha'), 'outraSenha123');
    await user.type(screen.getByLabelText('Confirme a nova senha'), 'senhaDiferente123');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    expect(await screen.findByText('As senhas não conferem')).toBeInTheDocument();
    expect(resetPasswordApiMock).not.toHaveBeenCalled();
  });

  it('mostra o aviso de link expirado devolvido pelo backend', async () => {
    const user = userEvent.setup();
    resetPasswordApiMock.mockRejectedValue(new Error('Link de redefinição inválido ou expirado'));
    render(<ResetPasswordForm />);

    await user.type(screen.getByLabelText('Nova senha'), 'outraSenha123');
    await user.type(screen.getByLabelText('Confirme a nova senha'), 'outraSenha123');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Link de redefinição inválido ou expirado',
    );
  });
});
