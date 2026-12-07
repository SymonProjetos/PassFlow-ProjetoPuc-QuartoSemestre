import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import {
  AuthUser,
  EVENTS,
  OrderCancelledEvent,
  OrderPaidEvent,
  isDuplicateKeyError,
  publishEvent,
  QUEUES,
  UserRole,
} from '@passflow/common';
import { Model } from 'mongoose';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderDocument, OrderStatus } from './order.schema';
import { ChargeRequest, PAYMENT_GATEWAY, PaymentGateway } from '../payments/payment-gateway';

interface ReservationResponse {
  id: string;
  userId: string;
  eventId: string;
  status: string;
  expiresAt: string;
  items: { sectorId: string; seatId: string | null; quantity: number }[];
}

interface EventResponse {
  id: string;
  title: string;
  status: string;
  kind: 'seated' | 'sectored';
  startsAt: string;
  sectors: {
    id: string;
    priceCents: number;
    seats: { code: string; available?: boolean }[];
  }[];
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<Order>,
    @Inject(QUEUES.TICKETS) private readonly ticketsQueue: ClientProxy,
    @Inject(QUEUES.INVENTORY) private readonly inventoryQueue: ClientProxy,
    @Inject(QUEUES.NOTIFICATIONS) private readonly notificationsQueue: ClientProxy,
    @Inject(PAYMENT_GATEWAY) private readonly paymentGateway: PaymentGateway,
    private readonly config: ConfigService,
  ) {}

  /** Cria o pedido a partir de uma reserva e solicita uma sessão de pagamento. */
  async create(
    dto: CreateOrderDto,
    user: AuthUser,
    authorization: string,
    publicApiOrigin?: string,
  ): Promise<OrderDocument> {
    const inventoryUrl = this.config.getOrThrow<string>('INVENTORY_SERVICE_URL');
    const catalogUrl = this.config.getOrThrow<string>('CATALOG_SERVICE_URL');
    const reservation = await this.getServiceData<ReservationResponse>(
      `${inventoryUrl}/api/v1/reservations/${dto.reservationId}`,
      authorization,
    );

    if (reservation.userId !== user.id) throw new ForbiddenException();
    if (reservation.status !== 'pending' || new Date(reservation.expiresAt) <= new Date()) {
      throw new ConflictException('A reserva não está mais disponível para pagamento');
    }

    const event = await this.getServiceData<EventResponse>(
      `${catalogUrl}/api/v1/events/${reservation.eventId}`,
      authorization,
    );
    if (event.status !== 'published') {
      throw new ConflictException('O evento não está disponível para venda');
    }

    const items = reservation.items.map((item) => {
      const sector = event.sectors.find(({ id }) => id === item.sectorId);
      if (!sector) throw new BadRequestException('A reserva contém um setor inválido');
      if ((event.kind === 'seated' && (!item.seatId || item.quantity !== 1)) ||
          (event.kind === 'sectored' && item.seatId) ||
          (item.seatId && !sector.seats.some(({ code, available }) => code === item.seatId && available !== false))) {
        throw new BadRequestException('A reserva contém um assento inválido');
      }
      if (!Number.isInteger(sector.priceCents) || sector.priceCents < 0) {
        throw new BadGatewayException('O evento possui um preço inválido');
      }
      return {
        eventId: event.id,
        sectorId: item.sectorId,
        seatId: item.seatId,
        quantity: item.quantity,
        unitPriceCents: sector.priceCents,
      };
    });
    const totalCents = items.reduce(
      (total, item) => total + item.unitPriceCents * item.quantity,
      0,
    );

    let order = await this.orders.findOne({ reservationId: reservation.id });
    if (order) {
      if (order.userId !== user.id) throw new ForbiddenException();
      if (order.status !== OrderStatus.PENDING_PAYMENT) {
        throw new ConflictException('Essa reserva já foi processada');
      }
      if (order.paymentReference && order.paymentUrl) return order;
    } else {
      try {
        order = await this.orders.create({
          userId: user.id,
          reservationId: reservation.id,
          status: OrderStatus.PENDING_PAYMENT,
          totalCents,
          items,
        });
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
        order = await this.orders.findOne({ reservationId: reservation.id });
        if (!order || order.userId !== user.id) throw new ConflictException('Pedido já criado');
        if (order.paymentReference && order.paymentUrl) return order;
      }
    }

    const charge: ChargeRequest = {
      orderId: order.id,
      amountCents: order.totalCents,
      description: `Ingresso para ${event.title}`,
      customerEmail: user.email,
      expiresAt: new Date(reservation.expiresAt),
      successRedirectUrl: dto.successRedirectUrl,
      cancelRedirectUrl: dto.cancelRedirectUrl,
      publicApiOrigin,
    };
    const payment = await this.paymentGateway.createCharge(charge);
    const updated = await this.orders.findOneAndUpdate(
      { _id: order.id, status: OrderStatus.PENDING_PAYMENT },
      { $set: { paymentReference: payment.providerReference, paymentUrl: payment.paymentUrl } },
      { new: true },
    );
    if (updated) return updated;

    const current = await this.orders.findById(order.id);
    if (!current) throw new ServiceUnavailableException('Não foi possível confirmar o pedido');
    return current;
  }

  private async getServiceData<T>(url: string, authorization: string): Promise<T> {
    let response: Response;
    try {
      response = await fetch(url, { headers: { authorization } });
    } catch {
      throw new ServiceUnavailableException('Um serviço necessário ao checkout está indisponível');
    }
    if (!response.ok) {
      if (response.status === 403) throw new ForbiddenException();
      if (response.status === 404) throw new NotFoundException('Reserva ou evento não encontrado');
      throw new BadGatewayException('Não foi possível consultar os dados do checkout');
    }
    return (await response.json()) as T;
  }

  async listByUser(userId: string): Promise<OrderDocument[]> {
    const userOrders = await this.orders.find({ userId }).sort({ createdAt: -1 });
    return Promise.all(userOrders.map((order) => this.syncPendingOrder(order)));
  }

  private async syncPendingOrder(order: OrderDocument): Promise<OrderDocument> {
    if (
      order.status !== OrderStatus.PENDING_PAYMENT ||
      !order.paymentReference ||
      !this.paymentGateway.getChargeStatus
    ) {
      return order;
    }

    try {
      const status = await this.paymentGateway.getChargeStatus(order.paymentReference);
      if (status === 'paid') {
        await this.handlePaymentResult(order.id, true, order.paymentReference);
        return (await this.orders.findById(order.id)) ?? order;
      }
      if (status === 'expired') {
        await this.handlePaymentResult(order.id, false, order.paymentReference);
        return (await this.orders.findById(order.id)) ?? order;
      }
    } catch {
      this.logger.warn(`Não foi possível sincronizar o status do pedido ${order.id} no Stripe`);
    }

    return order;
  }

  async listByEvent(eventId: string): Promise<OrderDocument[]> {
    return this.orders.find({ 'items.eventId': eventId }).sort({ createdAt: -1 });
  }

  async salesByEvent(eventId: string) {
    return this.orders.aggregate([
      { $match: { status: OrderStatus.PAID, 'items.eventId': eventId } },

      { $unwind: '$items' },

      { $match: { 'items.eventId': eventId } },

      {
        $group: {
          _id: '$items.sectorId',
          sold: { $sum: '$items.quantity' },
          revenueCents: {
            $sum: { $multiply: ['$items.quantity', '$items.unitPriceCents'] },
          },
        },
      },

      {
        $project: {
          _id: 0,
          sectorId: '$_id',
          sold: 1,
          revenueCents: 1,
        },
      },
    ]);
  }

  async financialAnalyticsByEvent(eventId: string) {
    const dateKey = (field: string) => ({
      $dateToString: {
        format: '%Y-%m-%d',
        date: field,
        timezone: 'America/Sao_Paulo',
      },
    });
    const eventMatch = { 'items.eventId': eventId };
    const completedSalesMatch = {
      ...eventMatch,
      status: { $in: [OrderStatus.PAID, OrderStatus.REFUNDED] },
      paidAt: { $type: 'date' },
    };

    const [dailySales, dailyPaymentMethods, dailySectorSales, dailyRefunds, dailyPendingReservations] = await Promise.all([
      this.orders.aggregate([
        { $match: completedSalesMatch },
        { $unwind: '$items' },
        { $match: { 'items.eventId': eventId } },
        {
          $group: {
            _id: { date: dateKey('$paidAt'), orderId: '$_id' },
            sold: { $sum: '$items.quantity' },
            revenueCents: {
              $sum: { $multiply: ['$items.quantity', '$items.unitPriceCents'] },
            },
            processingFeeCents: { $first: '$processingFeeCents' },
          },
        },
        {
          $group: {
            _id: '$_id.date',
            sold: { $sum: '$sold' },
            revenueCents: { $sum: '$revenueCents' },
            saleOrders: { $sum: 1 },
            processingFeesCents: { $sum: { $ifNull: ['$processingFeeCents', 0] } },
            feeOrders: {
              $sum: {
                $cond: [
                  { $ne: [{ $ifNull: ['$processingFeeCents', null] }, null] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id',
            sold: 1,
            revenueCents: 1,
            saleOrders: 1,
            processingFeesCents: 1,
            feeOrders: 1,
          },
        },
      ]),
      this.orders.aggregate([
        { $match: completedSalesMatch },
        { $unwind: '$items' },
        { $match: { 'items.eventId': eventId } },
        {
          $group: {
            _id: {
              date: dateKey('$paidAt'),
              orderId: '$_id',
              method: { $ifNull: ['$paymentMethod', 'unknown'] },
            },
            revenueCents: {
              $sum: { $multiply: ['$items.quantity', '$items.unitPriceCents'] },
            },
          },
        },
        {
          $group: {
            _id: { date: '$_id.date', method: '$_id.method' },
            orders: { $sum: 1 },
            revenueCents: { $sum: '$revenueCents' },
          },
        },
        { $sort: { '_id.date': 1, '_id.method': 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id.date',
            method: '$_id.method',
            orders: 1,
            revenueCents: 1,
          },
        },
      ]),
      this.orders.aggregate([
        { $match: completedSalesMatch },
        { $unwind: '$items' },
        { $match: { 'items.eventId': eventId } },
        {
          $group: {
            _id: { date: dateKey('$paidAt'), sectorId: '$items.sectorId' },
            sold: { $sum: '$items.quantity' },
            revenueCents: {
              $sum: { $multiply: ['$items.quantity', '$items.unitPriceCents'] },
            },
          },
        },
        { $sort: { '_id.date': 1, '_id.sectorId': 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id.date',
            sectorId: '$_id.sectorId',
            sold: 1,
            revenueCents: 1,
          },
        },
      ]),
      this.orders.aggregate([
        { $match: { ...eventMatch, status: OrderStatus.REFUNDED } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: { $ifNull: ['$refundedAt', '$updatedAt'] },
                timezone: 'America/Sao_Paulo',
              },
            },
            refundedOrders: { $sum: 1 },
            refundedCents: { $sum: { $ifNull: ['$refundedCents', '$totalCents'] } },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id',
            refundedOrders: 1,
            refundedCents: 1,
          },
        },
      ]),
      this.orders.aggregate([
        { $match: { ...eventMatch, status: OrderStatus.PENDING_PAYMENT } },
        {
          $group: {
            _id: dateKey('$createdAt'),
            pendingOrders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id',
            pendingOrders: 1,
          },
        },
      ]),
    ]);

    return {
      dailySales,
      dailyPaymentMethods,
      dailySectorSales,
      dailyRefunds,
      dailyPendingReservations,
    };
  }

  async findOne(id: string, user: AuthUser): Promise<OrderDocument> {
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundException('Pedido não encontrado');
    if (order.userId !== user.id && user.role !== UserRole.ADMIN) throw new ForbiddenException();
    return this.syncPendingOrder(order);
  }

  async requestRefund(id: string, user: AuthUser, authorization: string): Promise<OrderDocument> {
    let order = await this.orders.findById(id);
    if (!order) {
      throw new NotFoundException('Pedido não encontrado');
    }

    if (order.userId !== user.id) {
      throw new ForbiddenException('Você não pode cancelar o pedido de outra pessoa');
    }

    order = await this.syncPendingOrder(order);

    if (order.status !== OrderStatus.PAID) {
      throw new BadRequestException('Apenas pedidos pagos podem ser reembolsados');
    }

    const catalogUrl = this.config.getOrThrow<string>('CATALOG_SERVICE_URL');
    const eventId = order.items[0].eventId;

    const event = await this.getServiceData<EventResponse>(
      `${catalogUrl}/api/v1/events/${eventId}`,
      authorization,
    );

    const eventDate = new Date(event.startsAt);
    const hoursDifference = (eventDate.getTime() - Date.now()) / (1000 * 60 * 60);

    if (hoursDifference < 24) {
      throw new BadRequestException(
        'O cancelamento deve ser feito com pelo menos 24 horas de antecedência',
      );
    }

    if (!order.paymentReference) {
      throw new BadRequestException('Este pedido não possui um pagamento para ser estornado');
    }

    const ticketsUrl = this.config.getOrThrow<string>('TICKETS_SERVICE_URL');
    const ticketCheck = await this.getServiceData<{ canRefund: boolean }>(
      `${ticketsUrl}/api/v1/tickets/order/${id}/can-refund`,
      authorization,
    );
    if (!ticketCheck.canRefund) {
      throw new BadRequestException(
        'Não é possível estornar pois um ou mais ingressos já foram utilizados.',
      );
    }

    await this.paymentGateway.refund(order.paymentReference);

    order.status = OrderStatus.REFUNDED;
    order.refundedCents = order.totalCents;
    order.refundedAt = new Date();
    const updatedOrder = await order.save();

    const eventPayload: OrderCancelledEvent = {
      orderId: updatedOrder.id,
      reservationId: updatedOrder.reservationId,
      reason: 'refund',
    };

    await publishEvent(this.ticketsQueue, EVENTS.ORDER_CANCELLED, eventPayload);

    await publishEvent(this.notificationsQueue, EVENTS.ORDER_CANCELLED, eventPayload);

    return updatedOrder;
  }

  /**
   * Resultado do pagamento vindo do parceiro (RF-112). Idempotente: o parceiro pode
   * reenviar o webhook; só a primeira transição PENDING_PAYMENT → PAID/CANCELLED publica eventos.
   */
  async handlePaymentResult(
    orderId: string,
    approved: boolean,
    providerReference: string,
  ): Promise<void> {
    const order = await this.orders.findOneAndUpdate(
      { _id: orderId, status: OrderStatus.PENDING_PAYMENT },
      {
        status: approved ? OrderStatus.PAID : OrderStatus.CANCELLED,
        paymentReference: providerReference,
        paidAt: approved ? new Date() : null,
      },
      { new: true },
    );
    if (!order) {
      this.logger.warn(`Webhook ignorado: pedido ${orderId} não está aguardando pagamento`);
      return;
    }

    if (approved) {
      if (this.paymentGateway.getPaymentAnalytics) {
        try {
          const analytics = await this.paymentGateway.getPaymentAnalytics(providerReference);
          await this.orders.updateOne(
            { _id: order.id, status: OrderStatus.PAID },
            { $set: analytics },
          );
        } catch {
          this.logger.warn(`Dados financeiros do pedido ${order.id} não foram sincronizados com Stripe`);
        }
      }

      const event: OrderPaidEvent = {
        orderId: order.id,
        userId: order.userId,
        reservationId: order.reservationId,
        paidAt: order.paidAt!.toISOString(),
        items: order.items.map(({ eventId, sectorId, seatId, quantity }) => ({
          eventId,
          sectorId,
          seatId,
          quantity,
        })),
      };
      await publishEvent(this.ticketsQueue, EVENTS.ORDER_PAID, event);
      await publishEvent(this.inventoryQueue, EVENTS.ORDER_PAID, event);
      await publishEvent(this.notificationsQueue, EVENTS.ORDER_PAID, event);
    } else {
      await publishEvent<OrderCancelledEvent>(this.inventoryQueue, EVENTS.ORDER_CANCELLED, {
        orderId: order.id,
        reservationId: order.reservationId,
        reason: 'payment_refused',
      });
    }
  }

  /** RF-110: a reserva expirou antes do pagamento → cancela o pedido pendente. */
  async cancelByReservation(reservationId: string): Promise<void> {
    const result = await this.orders.updateOne(
      { reservationId, status: OrderStatus.PENDING_PAYMENT },
      { status: OrderStatus.CANCELLED },
    );
    if (result.modifiedCount) this.logger.log(`Pedido da reserva ${reservationId} cancelado`);
  }
}
