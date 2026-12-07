import { BadRequestException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RawBodyRequest } from '@nestjs/common';
import { Request, Response } from 'express';
import Stripe from 'stripe';
import { OrdersService } from '../orders/orders.service';
import { StripePaymentGateway } from './stripe-payment-gateway';
import { PaymentsController } from './payments.controller';

describe('PaymentsController.webhook', () => {
  const ordersService = { handlePaymentResult: jest.fn() };
  const config = { get: jest.fn((): string | undefined => 'whsec_test') };
  const stripeGateway = { constructWebhookEvent: jest.fn() };
  let controller: PaymentsController;
  const request = { rawBody: Buffer.from('{"id":"evt_test"}') } as RawBodyRequest<Request>;

  beforeEach(() => {
    jest.resetAllMocks();
    config.get.mockReturnValue('whsec_test');
    controller = new PaymentsController(
      ordersService as unknown as OrdersService,
      config as unknown as ConfigService,
      stripeGateway as unknown as StripePaymentGateway,
    );
  });

  it('confirma pedido apenas com evento assinado e pagamento pago', async () => {
    stripeGateway.constructWebhookEvent.mockReturnValue({
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test',
          payment_status: 'paid',
          metadata: { orderId: 'order-1' },
        },
      },
    } as unknown as Stripe.Event);

    await controller.webhook('t=1,v1=test', request);

    expect(stripeGateway.constructWebhookEvent).toHaveBeenCalledWith(
      request.rawBody,
      't=1,v1=test',
      'whsec_test',
    );
    expect(ordersService.handlePaymentResult).toHaveBeenCalledWith('order-1', true, 'cs_test');
  });

  it('ignora checkout concluído que ainda aguarda pagamento assíncrono', async () => {
    stripeGateway.constructWebhookEvent.mockReturnValue({
      type: 'checkout.session.completed',
      data: {
        object: { id: 'cs_test', payment_status: 'unpaid', metadata: { orderId: 'order-1' } },
      },
    } as unknown as Stripe.Event);

    await controller.webhook('signature', request);

    expect(ordersService.handlePaymentResult).not.toHaveBeenCalled();
  });

  it('rejeita assinatura inválida', async () => {
    stripeGateway.constructWebhookEvent.mockImplementation(() => {
      throw new Error('bad signature');
    });

    await expect(controller.webhook('invalid', request)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('informa quando o segredo do webhook não está configurado', async () => {
    config.get.mockReturnValue(undefined);

    await expect(controller.webhook('signature', request)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  describe('redirect', () => {
    const makeRes = () => {
      const res = {
        status: jest.fn(),
        setHeader: jest.fn(),
        send: jest.fn(),
      };
      res.status.mockReturnValue(res);
      res.setHeader.mockReturnValue(res);
      return res;
    };

    it('gera página HTML que redireciona de volta para o deep link com orderId e session_id', () => {
      const res = makeRes();

      controller.redirect(
        'passflow://pagamento/sucesso',
        'success',
        'order-123',
        'cs_test_abc',
        res as unknown as Response,
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/html; charset=utf-8');
      expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
      const html = res.send.mock.calls[0][0] as string;
      expect(html).toContain('<meta http-equiv="refresh"');
      expect(html).toContain('window.location.replace(');
      expect(html).toContain(
        'href="passflow://pagamento/sucesso?orderId=order-123&amp;session_id=cs_test_abc"',
      );
      expect(html).toContain('Pagamento recebido!');
    });

    it('rejeita URL de destino inválida ou fora da lista permitida', () => {
      const res = makeRes();

      expect(() =>
        controller.redirect('https://evil.com/steal', 'success', 'order-123', undefined, res as unknown as Response),
      ).toThrow(BadRequestException);
    });
  });
});
