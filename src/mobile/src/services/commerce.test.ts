const mockPost = jest.fn();
const mockCreateURL = jest.fn((path: string) => `passflow://${path.replace(/^\//, '')}`);

jest.mock('./api', () => ({
  http: {
    post: (...args: unknown[]) => mockPost(...args),
    get: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('expo-linking', () => ({
  createURL: (path: string) => mockCreateURL(path),
}));

import { buildMobilePaymentRedirectUrls, createOrder } from './commerce';

describe('commerce service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('constrói URLs de retorno do app mobile com expo-linking', () => {
    expect(buildMobilePaymentRedirectUrls()).toEqual({
      successRedirectUrl: 'passflow://pagamento/sucesso',
      cancelRedirectUrl: 'passflow://pagamento/cancelamento',
    });
    expect(mockCreateURL).toHaveBeenCalledWith('/pagamento/sucesso');
    expect(mockCreateURL).toHaveBeenCalledWith('/pagamento/cancelamento');
  });

  it('envia successRedirectUrl e cancelRedirectUrl ao criar o pedido', async () => {
    mockPost.mockResolvedValue({ data: { id: 'order-1' } });

    const order = await createOrder('reservation-1');

    expect(mockPost).toHaveBeenCalledWith('/orders', {
      reservationId: 'reservation-1',
      successRedirectUrl: 'passflow://pagamento/sucesso',
      cancelRedirectUrl: 'passflow://pagamento/cancelamento',
    });
    expect(order).toEqual({ id: 'order-1' });
  });
});
