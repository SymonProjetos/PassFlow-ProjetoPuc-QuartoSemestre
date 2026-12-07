import { BadGatewayException, NotFoundException } from '@nestjs/common';
import { GatewayController } from './gateway.controller';

describe('GatewayController — consulta de CEP', () => {
  const fetchMock = jest.fn();
  let controller: GatewayController;

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    controller = new GatewayController({ get: jest.fn() } as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it('consulta o ViaCEP e normaliza os campos de endereço', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({
      cep: '01001-000', logradouro: 'Praça da Sé', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP',
    }) });

    await expect(controller.lookupCep('01001-000')).resolves.toEqual({
      cep: '01001000', address: 'Praça da Sé, Sé', city: 'São Paulo', state: 'SP',
    });
    expect(fetchMock).toHaveBeenCalledWith('https://viacep.com.br/ws/01001000/json/', expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('rejeita CEP com quantidade de dígitos inválida sem chamar o ViaCEP', async () => {
    await expect(controller.lookupCep('12345')).rejects.toBeInstanceOf(NotFoundException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retorna não encontrado quando ViaCEP não reconhece o CEP', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ erro: true }) });
    await expect(controller.lookupCep('99999999')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('traduz falha de rede do ViaCEP para Bad Gateway', async () => {
    fetchMock.mockRejectedValue(new Error('network failure'));
    await expect(controller.lookupCep('01001000')).rejects.toBeInstanceOf(BadGatewayException);
  });
});
