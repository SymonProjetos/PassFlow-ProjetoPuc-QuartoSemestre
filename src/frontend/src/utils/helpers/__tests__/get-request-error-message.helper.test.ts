import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { getRequestErrorMessage } from '@/utils/helpers/get-request-error-message.helper';

function erroHttp(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse;
  return new AxiosError('request failed', String(status), config, {}, response);
}

describe('getRequestErrorMessage', () => {
  it('usa a mensagem que o backend devolveu', () => {
    expect(getRequestErrorMessage(erroHttp(409, { message: 'E-mail já cadastrado' }))).toBe(
      'E-mail já cadastrado',
    );
  });

  it('junta a lista de erros de validação, um por linha', () => {
    const erro = erroHttp(400, { message: ['email deve ser válido', 'password muito curta'] });

    expect(getRequestErrorMessage(erro)).toBe('email deve ser válido\npassword muito curta');
  });

  it('oculta detalhes internos do DTO quando propriedades desconhecidas são enviadas', () => {
    const erro = erroHttp(400, { message: ['venue.property number should not exist', 'venue.property state should not exist'] });

    expect(getRequestErrorMessage(erro)).toBe('Confira os dados preenchidos e tente novamente.');
  });

  it('explica o limite de tentativas do identity-service (429)', () => {
    expect(getRequestErrorMessage(erroHttp(429, { message: 'Muitas tentativas' }))).toMatch(
      /Aguarde alguns minutos/,
    );
  });

  it('esconde a falha interna do servidor (5xx)', () => {
    expect(getRequestErrorMessage(erroHttp(503, { message: 'identity-service indisponível' }))).toMatch(
      /indisponível no momento/,
    );
  });

  it('avisa quando não houve resposta do servidor', () => {
    const semResposta = new AxiosError('Network Error');

    expect(getRequestErrorMessage(semResposta)).toMatch(/Sem conexão com o servidor/);
  });

  it('cai no texto padrão quando não há mensagem aproveitável', () => {
    expect(getRequestErrorMessage(erroHttp(400, {}), 'Não foi possível criar a conta.')).toBe(
      'Não foi possível criar a conta.',
    );
  });
});
