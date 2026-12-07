import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@/test-utils/router-mock';
import { forgotPasswordApi } from '@/api/auth/password-recovery.api';
import { ForgotPasswordForm } from '../ForgotPasswordForm';

jest.mock('@/api/auth/password-recovery.api');

const forgotPasswordApiMock = forgotPasswordApi as jest.MockedFunction<typeof forgotPasswordApi>;

describe('Tela de recuperação de senha (RF-102)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('exige um e-mail válido', async () => {
    const user = userEvent.setup();
    render(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText('E-mail'), 'sem-arroba');
    await user.click(screen.getByRole('button', { name: 'Enviar link de redefinição' }));

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument();
    expect(forgotPasswordApiMock).not.toHaveBeenCalled();
  });

  it('confirma o envio sem dizer se o e-mail existe', async () => {
    const user = userEvent.setup();
    forgotPasswordApiMock.mockResolvedValue();
    render(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.click(screen.getByRole('button', { name: 'Enviar link de redefinição' }));

    await waitFor(() => expect(forgotPasswordApiMock).toHaveBeenCalledWith('mariana@email.com'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Se existir uma conta com mariana@email.com/,
    );
  });

  it('explica o limite de pedidos de recuperação (429)', async () => {
    const user = userEvent.setup();
    forgotPasswordApiMock.mockRejectedValue(new Error('Muitas tentativas'));
    render(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText('E-mail'), 'mariana@email.com');
    await user.click(screen.getByRole('button', { name: 'Enviar link de redefinição' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas');
  });
});
