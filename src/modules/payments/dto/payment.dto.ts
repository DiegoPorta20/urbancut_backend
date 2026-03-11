import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum PaymentProvider {
  STRIPE = 'stripe',
  MERCADOPAGO = 'mercadopago',
  YAPE = 'yape',
  PLIN = 'plin',
  CASH = 'cash',
}

export class InitiatePaymentDto {
  @ApiProperty({ example: 'uuid-of-appointment' })
  @IsUUID()
  appointmentId: string;

  @ApiProperty({ enum: PaymentProvider })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider;

  @ApiPropertyOptional({ example: 'card' })
  @IsString()
  @IsOptional()
  paymentMethodId?: string;
}

export class ConfirmPaymentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  paymentIntentId: string;

  @ApiProperty({ example: 'uuid-of-appointment' })
  @IsUUID()
  appointmentId: string;
}

export class MercadoPagoWebhookDto {
  type: string;
  data: { id: string };
}
