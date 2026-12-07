import { ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { ChargeRequest, ChargeResponse, PaymentAnalytics, PaymentGateway } from './payment-gateway';
import {
  isAppDeepLinkProtocol,
  parseAllowedHttpOrigins,
  PaymentRedirectStatus,
  validatePaymentReturnUrl,
} from './payment-redirect';

@Injectable()
export class StripePaymentGateway implements PaymentGateway {
  private stripeClient: Stripe | undefined;

  constructor(private readonly config: ConfigService) {}

  async createCharge(request: ChargeRequest): Promise<ChargeResponse> {
    try {
      const successUrl = this.buildReturnUrl('success', request);
      const cancelUrl = this.buildReturnUrl('cancel', request);
      const expiresAt = Math.floor(request.expiresAt.getTime() / 1000) - 120;
      if (expiresAt < Math.floor(Date.now() / 1000) + 1800) {
        throw new ConflictException(
          'A reserva precisa ter ao menos 32 minutos restantes para o Checkout Stripe',
        );
      }

      const session = await this.client().checkout.sessions.create(
        {
          mode: 'payment',
          expires_at: expiresAt,
          customer_email: request.customerEmail,
          client_reference_id: request.orderId,
          metadata: { orderId: request.orderId },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: 'brl',
                unit_amount: request.amountCents,
                product_data: { name: request.description },
              },
            },
          ],
          success_url: successUrl,
          cancel_url: cancelUrl,
        },
        { idempotencyKey: `passflow-order-${request.orderId}` },
      );

      if (!session.url) throw new Error('Stripe não retornou a URL do Checkout');
      return { providerReference: session.id, paymentUrl: session.url };
    } catch (error) {
      if (error instanceof Stripe.errors.StripeError) {
        throw new ServiceUnavailableException('Stripe indisponível para criar a cobrança');
      }
      throw error;
    }
  }

  private buildReturnUrl(status: PaymentRedirectStatus, request: ChargeRequest): string {
    const customUrl = status === 'success' ? request.successRedirectUrl : request.cancelRedirectUrl;
    if (!customUrl) {
      if (status === 'success') {
        const successUrl = new URL(this.config.getOrThrow<string>('PAYMENT_SUCCESS_URL'));
        successUrl.searchParams.set('session_id', '{CHECKOUT_SESSION_ID}');
        return successUrl
          .toString()
          .replace(encodeURIComponent('{CHECKOUT_SESSION_ID}'), '{CHECKOUT_SESSION_ID}');
      }
      const cancelUrl = new URL(this.config.getOrThrow<string>('PAYMENT_CANCEL_URL'));
      cancelUrl.searchParams.set('order_id', request.orderId);
      return cancelUrl.toString();
    }

    const getOptional = (key: string) =>
      typeof this.config.get === 'function' ? this.config.get<string>(key) : undefined;
    const allowedHttpOrigins = parseAllowedHttpOrigins([
      getOptional('PAYMENT_SUCCESS_URL'),
      getOptional('PAYMENT_CANCEL_URL'),
      getOptional('CORS_ORIGINS'),
    ]);
    const parsedTarget = validatePaymentReturnUrl(customUrl, allowedHttpOrigins);

    if (!isAppDeepLinkProtocol(parsedTarget.protocol)) {
      parsedTarget.searchParams.set('orderId', request.orderId);
      if (status === 'success') {
        parsedTarget.searchParams.set('session_id', '{CHECKOUT_SESSION_ID}');
      }
      return parsedTarget
        .toString()
        .replace(encodeURIComponent('{CHECKOUT_SESSION_ID}'), '{CHECKOUT_SESSION_ID}');
    }

    const fallbackOrigin = new URL(this.config.getOrThrow<string>('PAYMENT_SUCCESS_URL')).origin;
    const bridgeOrigin = request.publicApiOrigin ?? fallbackOrigin;
    const bridgeUrl = new URL('/api/v1/payments/redirect', bridgeOrigin);
    bridgeUrl.searchParams.set('status', status);
    bridgeUrl.searchParams.set('orderId', request.orderId);
    bridgeUrl.searchParams.set('target', parsedTarget.toString());
    if (status === 'success') {
      bridgeUrl.searchParams.set('session_id', '{CHECKOUT_SESSION_ID}');
    }
    return bridgeUrl
      .toString()
      .replace(encodeURIComponent('{CHECKOUT_SESSION_ID}'), '{CHECKOUT_SESSION_ID}');
  }

  async getChargeStatus(providerReference: string): Promise<'paid' | 'pending' | 'expired'> {
    const session = await this.client().checkout.sessions.retrieve(providerReference);
    if (session.payment_status === 'paid') return 'paid';
    if (session.status === 'expired') return 'expired';
    return 'pending';
  }

  async refund(providerReference: string): Promise<void> {
    const session = await this.client().checkout.sessions.retrieve(providerReference);
    const paymentIntent = session.payment_intent;
    const paymentIntentId = typeof paymentIntent === 'string' ? paymentIntent : paymentIntent?.id;
    if (!paymentIntentId) return;
    await this.client().refunds.create(
      { payment_intent: paymentIntentId },
      { idempotencyKey: `passflow-refund-${providerReference}` },
    );
  }

  async getPaymentAnalytics(providerReference: string): Promise<PaymentAnalytics> {
    const session = await this.client().checkout.sessions.retrieve(providerReference, {
      expand: ['payment_intent.latest_charge.balance_transaction'],
    });
    const paymentIntent = session.payment_intent;
    if (!paymentIntent) return { paymentMethod: null, processingFeeCents: null };

    const intent = typeof paymentIntent === 'string'
      ? await this.client().paymentIntents.retrieve(paymentIntent, {
        expand: ['latest_charge.balance_transaction'],
      })
      : paymentIntent;
    const latestCharge = intent.latest_charge;
    if (!latestCharge) return { paymentMethod: null, processingFeeCents: null };

    const charge = typeof latestCharge === 'string'
      ? await this.client().charges.retrieve(latestCharge, { expand: ['balance_transaction'] })
      : latestCharge;
    const balanceTransaction = charge.balance_transaction;
    const balance = typeof balanceTransaction === 'string'
      ? await this.client().balanceTransactions.retrieve(balanceTransaction)
      : balanceTransaction;

    const methodDetails = charge.payment_method_details;
    const paymentMethod = methodDetails?.type === 'card' && methodDetails.card?.funding
      ? `card_${methodDetails.card.funding}`
      : methodDetails?.type ?? null;

    return {
      paymentMethod,
      processingFeeCents: balance?.fee ?? null,
    };
  }

  constructWebhookEvent(payload: Buffer, signature: string, secret: string): Stripe.Event {
    return this.client().webhooks.constructEvent(payload, signature, secret);
  }

  private client(): Stripe {
    if (!this.stripeClient) {
      this.stripeClient = new Stripe(this.config.getOrThrow<string>('STRIPE_SECRET_KEY'));
    }
    return this.stripeClient;
  }
}
