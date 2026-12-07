import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  RawBodyRequest,
  Req,
  Res,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { Public } from '@passflow/common';
import { Request, Response } from 'express';
import { OrdersService } from '../orders/orders.service';
import Stripe from 'stripe';
import {
  buildPaymentRedirectHtml,
  parseAllowedHttpOrigins,
  PaymentRedirectStatus,
  validatePaymentReturnUrl,
} from './payment-redirect';
import { StripePaymentGateway } from './stripe-payment-gateway';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly config: ConfigService,
    private readonly stripeGateway: StripePaymentGateway,
  ) {}

  /**
   * GET /api/v1/payments/redirect — ponte HTTP/HTTPS do Stripe Checkout para o deep link do app mobile.
   */
  @Public()
  @Get('redirect')
  redirect(
    @Query('target') target: string | undefined,
    @Query('status') status: string | undefined,
    @Query('orderId') orderId: string | undefined,
    @Query('session_id') sessionId: string | undefined,
    @Res() response: Response,
  ) {
    if (!target) {
      throw new BadRequestException('URL de retorno de pagamento ausente');
    }

    const allowedHttpOrigins = parseAllowedHttpOrigins([
      this.config.get<string>('PAYMENT_SUCCESS_URL'),
      this.config.get<string>('PAYMENT_CANCEL_URL'),
      this.config.get<string>('CORS_ORIGINS'),
    ]);
    const parsedTarget = validatePaymentReturnUrl(target, allowedHttpOrigins);

    if (orderId && /^[a-zA-Z0-9_-]{1,64}$/.test(orderId)) {
      parsedTarget.searchParams.set('orderId', orderId);
    }
    if (sessionId && /^[a-zA-Z0-9_-]{1,128}$/.test(sessionId)) {
      parsedTarget.searchParams.set('session_id', sessionId);
    }

    const resolvedStatus: PaymentRedirectStatus =
      status === 'cancel' ||
      parsedTarget.pathname.includes('cancelamento') ||
      parsedTarget.pathname.includes('cancel')
        ? 'cancel'
        : 'success';

    response
      .status(HttpStatus.OK)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .setHeader('Cache-Control', 'no-store')
      .send(buildPaymentRedirectHtml(parsedTarget.toString(), resolvedStatus));
  }

  /**
   * POST /api/v1/payments/webhook — eventos Stripe verificados pelo corpo original.
   */
  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiHeader({ name: 'stripe-signature', required: true })
  async webhook(
    @Headers('stripe-signature') signature: string,
    @Req() request: RawBodyRequest<Request>,
  ) {
    if (!signature || !request.rawBody) {
      throw new UnauthorizedException('Assinatura ou corpo do webhook ausente');
    }
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!secret) throw new ServiceUnavailableException('Webhook Stripe não configurado');

    let event: Stripe.Event;
    try {
      event = this.stripeGateway.constructWebhookEvent(request.rawBody, signature, secret);
    } catch {
      throw new UnauthorizedException('Assinatura do webhook Stripe inválida');
    }

    const paymentResult = this.paymentResult(event);
    if (!paymentResult) return;
    if (!paymentResult.orderId)
      throw new BadRequestException('Evento Stripe sem orderId nos metadados');

    await this.ordersService.handlePaymentResult(
      paymentResult.orderId,
      paymentResult.approved,
      paymentResult.providerReference,
    );
  }

  private paymentResult(event: Stripe.Event) {
    if (
      event.type !== 'checkout.session.completed' &&
      event.type !== 'checkout.session.async_payment_succeeded' &&
      event.type !== 'checkout.session.async_payment_failed' &&
      event.type !== 'checkout.session.expired'
    ) {
      return null;
    }

    const session = event.data.object as Stripe.Checkout.Session;
    if (event.type === 'checkout.session.completed' && session.payment_status !== 'paid') {
      return null;
    }
    const approved =
      event.type === 'checkout.session.async_payment_succeeded' ||
      event.type === 'checkout.session.completed';
    return {
      orderId: session.metadata?.orderId,
      approved,
      providerReference: session.id,
    };
  }
}
