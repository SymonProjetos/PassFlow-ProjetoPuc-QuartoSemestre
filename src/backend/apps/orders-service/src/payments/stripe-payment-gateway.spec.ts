import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { StripePaymentGateway } from './stripe-payment-gateway';

describe('StripePaymentGateway', () => {
  const envMap: Record<string, string> = {
    STRIPE_SECRET_KEY: 'sk_test_passflow',
    PAYMENT_SUCCESS_URL: 'http://localhost:3100/payment/success',
    PAYMENT_CANCEL_URL: 'http://localhost:3100/payment/cancel',
    CORS_ORIGINS: 'http://localhost:3100,http://localhost:8081',
  };
  const config = {
    get: (key: string) => envMap[key],
    getOrThrow: (key: string) => envMap[key],
  };
  let gateway: StripePaymentGateway;
  let createSession: jest.Mock;

  beforeEach(() => {
    createSession = jest.fn().mockResolvedValue({
      id: 'cs_test_1',
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
    });
    gateway = new StripePaymentGateway(config as unknown as ConfigService);
    const fakeClient = {
      checkout: { sessions: { create: createSession } },
    } as unknown as Stripe;
    (gateway as unknown as { stripeClient: Stripe }).stripeClient = fakeClient;
  });

  it('cria Checkout Session em BRL com centavos e chave idempotente por pedido', async () => {
    const reservationExpiresAt = new Date(Date.now() + 35 * 60 * 1000);
    await expect(
      gateway.createCharge({
        orderId: 'order-1',
        amountCents: 12500,
        description: 'Ingresso para Show',
        customerEmail: 'cliente@test.com',
        expiresAt: reservationExpiresAt,
      }),
    ).resolves.toEqual({
      providerReference: 'cs_test_1',
      paymentUrl: 'https://checkout.stripe.com/c/pay/cs_test_1',
    });

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'payment',
        expires_at: Math.floor(reservationExpiresAt.getTime() / 1000) - 120,
        customer_email: 'cliente@test.com',
        metadata: { orderId: 'order-1' },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: 'brl',
              unit_amount: 12500,
              product_data: { name: 'Ingresso para Show' },
            },
          },
        ],
        success_url: 'http://localhost:3100/payment/success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: 'http://localhost:3100/payment/cancel?order_id=order-1',
      }),
      { idempotencyKey: 'passflow-order-order-1' },
    );
  });

  it('recusa uma reserva perto de expirar antes de chamar o Stripe', async () => {
    await expect(
      gateway.createCharge({
        orderId: 'order-2',
        amountCents: 5000,
        description: 'Ingresso para Show',
        customerEmail: 'cliente@test.com',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(createSession).not.toHaveBeenCalled();
  });

  it('usa a ponte HTTP do backend para redirecionar deep links passflow:// ao app mobile', async () => {
    const reservationExpiresAt = new Date(Date.now() + 35 * 60 * 1000);
    await gateway.createCharge({
      orderId: 'order-mobile-1',
      amountCents: 8000,
      description: 'Ingresso para Festival',
      customerEmail: 'mobile@test.com',
      expiresAt: reservationExpiresAt,
      successRedirectUrl: 'passflow://pagamento/sucesso',
      cancelRedirectUrl: 'passflow://pagamento/cancelamento',
      publicApiOrigin: 'http://192.168.0.200:3000',
    });

    const payload = createSession.mock.calls[0][0] as { success_url: string; cancel_url: string };
    const successUrl = new URL(payload.success_url);
    expect(successUrl.origin).toBe('http://192.168.0.200:3000');
    expect(successUrl.pathname).toBe('/api/v1/payments/redirect');
    expect(successUrl.searchParams.get('status')).toBe('success');
    expect(successUrl.searchParams.get('orderId')).toBe('order-mobile-1');
    expect(successUrl.searchParams.get('target')).toBe('passflow://pagamento/sucesso');
    expect(payload.success_url).toContain('session_id={CHECKOUT_SESSION_ID}');

    const cancelUrl = new URL(payload.cancel_url);
    expect(cancelUrl.origin).toBe('http://192.168.0.200:3000');
    expect(cancelUrl.pathname).toBe('/api/v1/payments/redirect');
    expect(cancelUrl.searchParams.get('status')).toBe('cancel');
    expect(cancelUrl.searchParams.get('orderId')).toBe('order-mobile-1');
    expect(cancelUrl.searchParams.get('target')).toBe('passflow://pagamento/cancelamento');
  });

  it('usa a ponte HTTP do backend para deep links exp:// do Expo Go', async () => {
    const reservationExpiresAt = new Date(Date.now() + 35 * 60 * 1000);
    await gateway.createCharge({
      orderId: 'order-expo-1',
      amountCents: 5000,
      description: 'Ingresso para Show',
      customerEmail: 'expo@test.com',
      expiresAt: reservationExpiresAt,
      successRedirectUrl: 'exp://192.168.0.200:8081/--/pagamento/sucesso',
      publicApiOrigin: 'http://192.168.0.200:3000',
    });

    const payload = createSession.mock.calls[0][0] as { success_url: string };
    const successUrl = new URL(payload.success_url);
    expect(successUrl.origin).toBe('http://192.168.0.200:3000');
    expect(successUrl.pathname).toBe('/api/v1/payments/redirect');
    expect(successUrl.searchParams.get('target')).toBe('exp://192.168.0.200:8081/--/pagamento/sucesso');
    expect(payload.success_url).toContain('session_id={CHECKOUT_SESSION_ID}');
  });

  it('passa URLs http/https permitidas diretamente para o Stripe (Expo Web)', async () => {
    const reservationExpiresAt = new Date(Date.now() + 35 * 60 * 1000);
    await gateway.createCharge({
      orderId: 'order-web-expo-1',
      amountCents: 9000,
      description: 'Ingresso para Teatro',
      customerEmail: 'webexpo@test.com',
      expiresAt: reservationExpiresAt,
      successRedirectUrl: 'http://localhost:8081/pagamento/sucesso',
      cancelRedirectUrl: 'http://localhost:8081/pagamento/cancelamento',
    });

    const payload = createSession.mock.calls[0][0] as { success_url: string; cancel_url: string };
    expect(payload.success_url).toBe(
      'http://localhost:8081/pagamento/sucesso?orderId=order-web-expo-1&session_id={CHECKOUT_SESSION_ID}',
    );
    expect(payload.cancel_url).toBe(
      'http://localhost:8081/pagamento/cancelamento?orderId=order-web-expo-1',
    );
  });

  it('rejeita URL de retorno não confiável', async () => {
    const reservationExpiresAt = new Date(Date.now() + 35 * 60 * 1000);
    await expect(
      gateway.createCharge({
        orderId: 'order-evil-1',
        amountCents: 5000,
        description: 'Ingresso',
        customerEmail: 'cliente@test.com',
        expiresAt: reservationExpiresAt,
        successRedirectUrl: 'https://evil.com/phish',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(createSession).not.toHaveBeenCalled();
  });
});
