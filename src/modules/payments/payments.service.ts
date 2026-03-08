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
  ConfirmPaymentDto,
  PaymentProvider,
} from './dto/payment.dto';
import { AppointmentsService } from '../appointments/appointments.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    private readonly appointmentsService: AppointmentsService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY') ?? '',
    );
  }

  async initiatePayment(userId: string, dto: InitiatePaymentDto) {
    const appointment = await this.appointmentsService.findOne(dto.appointmentId);

    if (appointment.customerId !== userId) {
      throw new BadRequestException('This is not your appointment');
    }

    switch (dto.provider) {
      case PaymentProvider.STRIPE:
        return this.initiateStripePayment(userId, appointment, dto.paymentMethodId);
      case PaymentProvider.MERCADOPAGO:
        return this.initiateMercadoPagoPayment(userId, appointment);
      case PaymentProvider.YAPE:
      case PaymentProvider.PLIN:
        return this.initiateManualPayment(userId, appointment, dto.provider);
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
  ) {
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
      instructions: {
        yape: 'Envía el monto al número 987654321 y envía captura al WhatsApp',
        plin: 'Envía el monto al número 987654321 y envía captura al WhatsApp',
      }[provider.toLowerCase()],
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
