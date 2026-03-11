import {
  Injectable,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Payment, PaymentStatus } from './entities/payment.entity';
import {
  InitiatePaymentDto,
  PaymentProvider,
} from './dto/payment.dto';
import { AppointmentsService } from '../appointments/appointments.service';
import { BarbershopsService } from '../barbershops/barbershops.service';
import { PaymentMethod } from '../appointments/enums/payment-method.enum';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    private readonly appointmentsService: AppointmentsService,
    private readonly barbershopsService: BarbershopsService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY') ?? '',
    );
  }

  async initiatePayment(userId: string, dto: InitiatePaymentDto) {
    const appointment = await this.appointmentsService.findOne(dto.appointmentId);
    const barbershop = await this.barbershopsService.findOne(appointment.barbershopId);
    const paymentSettings = this.barbershopsService.getPaymentSettings(barbershop);

    if (appointment.customerId !== userId) {
      throw new BadRequestException('This is not your appointment');
    }

    const selectedMethod = dto.provider as unknown as PaymentMethod;
    if (!paymentSettings.acceptedMethods.includes(selectedMethod)) {
      throw new BadRequestException('This payment method is not enabled for this barbershop');
    }

    switch (dto.provider) {
      case PaymentProvider.STRIPE:
        return this.initiateStripePayment(userId, appointment, dto.paymentMethodId);
      case PaymentProvider.MERCADOPAGO:
        return this.initiateMercadoPagoPayment(userId, appointment);
      case PaymentProvider.YAPE:
      case PaymentProvider.PLIN:
        return this.initiateManualPayment(userId, appointment, dto.provider, paymentSettings);
      case PaymentProvider.CASH:
        return this.initiateCashPayment(userId, appointment, paymentSettings);
      default:
        throw new BadRequestException('Payment provider not supported');
    }
  }

  private async initiateStripePayment(
    userId: string,
    appointment: any,
    paymentMethodId?: string,
  ) {
    const amountInCents = Math.round(appointment.price * 100);

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'pen',
      metadata: {
        appointmentId: appointment.id,
        userId,
        barbershopId: appointment.barbershopId,
      },
      ...(paymentMethodId && {
        payment_method: paymentMethodId,
        confirm: true,
      }),
    });

    const payment = this.paymentsRepository.create({
      appointmentId: appointment.id,
      userId,
      amount: appointment.price,
      currency: 'PEN',
      provider: PaymentProvider.STRIPE,
      providerPaymentId: paymentIntent.id,
      status: PaymentStatus.PENDING,
    });
    await this.paymentsRepository.save(payment);

    return {
      provider: 'stripe',
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      amount: appointment.price,
    };
  }

  private async initiateMercadoPagoPayment(userId: string, appointment: any) {
    // MercadoPago Preference creation
    const accessToken = this.configService.get<string>('MERCADOPAGO_ACCESS_TOKEN');
    const appUrl = this.configService.get<string>('app.url');

    const preference = {
      items: [
        {
          title: `URBANCUT - ${appointment.service?.name || 'Barbería'}`,
          unit_price: Number(appointment.price),
          quantity: 1,
          currency_id: 'PEN',
        },
      ],
      external_reference: appointment.id,
      back_urls: {
        success: `${appUrl}/payments/mercadopago/success`,
        failure: `${appUrl}/payments/mercadopago/failure`,
        pending: `${appUrl}/payments/mercadopago/pending`,
      },
      auto_return: 'approved',
      notification_url: `${appUrl}/payments/mercadopago/webhook`,
    };

    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(preference),
    });

    if (!response.ok) {
      throw new BadRequestException('Failed to create MercadoPago preference');
    }

    const data = await response.json();

    const payment = this.paymentsRepository.create({
      appointmentId: appointment.id,
      userId,
      amount: appointment.price,
      currency: 'PEN',
      provider: PaymentProvider.MERCADOPAGO,
      providerOrderId: data.id,
      status: PaymentStatus.PENDING,
      metadata: { initPoint: data.init_point },
    });
    await this.paymentsRepository.save(payment);

    return {
      provider: 'mercadopago',
      preferenceId: data.id,
      initPoint: data.init_point,
      sandboxInitPoint: data.sandbox_init_point,
      amount: appointment.price,
    };
  }

  private async initiateManualPayment(
    userId: string,
    appointment: any,
    provider: string,
    paymentSettings: {
      yapeNumber?: string;
      plinNumber?: string;
      settlementAccount?: string;
    },
  ) {
    const destination = {
      yape: paymentSettings.yapeNumber,
      plin: paymentSettings.plinNumber,
    }[provider.toLowerCase()];

    if (!destination) {
      throw new BadRequestException(`No destination configured for ${provider.toUpperCase()}`);
    }

    const payment = this.paymentsRepository.create({
      appointmentId: appointment.id,
      userId,
      amount: appointment.price,
      currency: 'PEN',
      provider,
      status: PaymentStatus.PENDING,
    });
    await this.paymentsRepository.save(payment);

    return {
      provider,
      message: `Please complete payment via ${provider.toUpperCase()}`,
      amount: appointment.price,
      destination,
      instructions: {
        yape: `Envia el monto a ${destination} y comparte el comprobante para confirmar la reserva.`,
        plin: `Envia el monto a ${destination} y comparte el comprobante para confirmar la reserva.`,
      }[provider.toLowerCase()],
      settlementAccount: paymentSettings.settlementAccount ?? null,
    };
  }

  private async initiateCashPayment(
    userId: string,
    appointment: any,
    paymentSettings: {
      cashEnabled: boolean;
      cashInstructions?: string;
      settlementAccount?: string;
    },
  ) {
    if (!paymentSettings.cashEnabled) {
      throw new BadRequestException('Cash payments are disabled for this barbershop');
    }

    const payment = this.paymentsRepository.create({
      appointmentId: appointment.id,
      userId,
      amount: appointment.price,
      currency: 'PEN',
      provider: PaymentProvider.CASH,
      status: PaymentStatus.PENDING,
      metadata: { payAtShop: true },
    });
    await this.paymentsRepository.save(payment);

    await this.appointmentsService.confirm(
      appointment.id,
      `cash-${Date.now()}`,
      PaymentProvider.CASH,
    );

    return {
      provider: PaymentProvider.CASH,
      amount: appointment.price,
      message: 'Appointment confirmed. Payment will be collected in cash at the barbershop.',
      instructions:
        paymentSettings.cashInstructions ??
        'Paga en efectivo al llegar y valida el pago con el barbero o en caja.',
      settlementAccount: paymentSettings.settlementAccount ?? null,
    };
  }

  async handleStripeWebhook(payload: Buffer, signature: string): Promise<void> {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET') ?? '';
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (err) {
      this.logger.error('Stripe webhook signature verification failed');
      throw new BadRequestException('Invalid webhook signature');
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const appointmentId = paymentIntent.metadata.appointmentId;

      await this.paymentsRepository.update(
        { providerPaymentId: paymentIntent.id },
        { status: PaymentStatus.COMPLETED },
      );

      await this.appointmentsService.confirm(
        appointmentId,
        paymentIntent.id,
        'stripe',
      );

      this.logger.log(`Payment confirmed for appointment ${appointmentId}`);
    }

    if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      await this.paymentsRepository.update(
        { providerPaymentId: paymentIntent.id },
        { status: PaymentStatus.FAILED },
      );
    }
  }

  async handleMercadoPagoWebhook(body: any): Promise<void> {
    if (body.type === 'payment') {
      const accessToken = this.configService.get<string>('MERCADOPAGO_ACCESS_TOKEN');
      const response = await fetch(
        `https://api.mercadopago.com/v1/payments/${body.data.id}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      const payment = await response.json();

      if (payment.status === 'approved') {
        const appointmentId = payment.external_reference;
        await this.paymentsRepository.update(
          { providerOrderId: payment.order?.id?.toString() },
          { status: PaymentStatus.COMPLETED, providerPaymentId: payment.id.toString() },
        );
        await this.appointmentsService.confirm(
          appointmentId,
          payment.id.toString(),
          'mercadopago',
        );
      }
    }
  }

  async findByAppointment(appointmentId: string): Promise<Payment[]> {
    return this.paymentsRepository.find({ where: { appointmentId } });
  }
}
