/**
 * Porta de integração com o parceiro de pagamento (RF-111).
 *
 * O OrdersService depende só desta interface; Stripe é a implementação concreta
 * registrada no OrdersModule:
 *
 *   { provide: PAYMENT_GATEWAY, useClass: StripePaymentGateway }
 *
 * TODO(RNF-205): timeout + retentativa; se o parceiro cair, não travar a venda.
 */
export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface ChargeRequest {
  orderId: string;
  amountCents: number;
  description: string;
  customerEmail: string;
  expiresAt: Date;
  successRedirectUrl?: string;
  cancelRedirectUrl?: string;
  publicApiOrigin?: string;
}

export interface ChargeResponse {
  /** id da cobrança no parceiro */
  providerReference: string;
  /** URL/QR para o cliente pagar (checkout do parceiro, Pix, etc.) */
  paymentUrl: string;
}

export interface PaymentAnalytics {
  paymentMethod: string | null;
  processingFeeCents: number | null;
}

export interface PaymentGateway {
  createCharge(request: ChargeRequest): Promise<ChargeResponse>;
  refund(providerReference: string): Promise<void>;
  getPaymentAnalytics?(providerReference: string): Promise<PaymentAnalytics>;
  getChargeStatus?(providerReference: string): Promise<'paid' | 'pending' | 'expired'>;
}
