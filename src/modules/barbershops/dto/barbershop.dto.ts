import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsEmail,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MembershipPlan } from '../enums/barbershop.enum';
import { Type } from 'class-transformer';
import { PaymentMethod } from '../../appointments/enums/payment-method.enum';

export class PaymentSettingsDto {
  @ApiPropertyOptional({ enum: PaymentMethod, isArray: true })
  @IsArray()
  @IsEnum(PaymentMethod, { each: true })
  @IsOptional()
  acceptedMethods?: PaymentMethod[];

  @ApiPropertyOptional({ example: '+51987654321' })
  @IsString()
  @IsOptional()
  yapeNumber?: string;

  @ApiPropertyOptional({ example: '+51911222333' })
  @IsString()
  @IsOptional()
  plinNumber?: string;

  @ApiPropertyOptional({ example: 'stripe' })
  @IsString()
  @IsOptional()
  cardProcessor?: string;

  @ApiPropertyOptional({ example: 'Cuenta BCP: 191-1234567-0-12' })
  @IsString()
  @IsOptional()
  settlementAccount?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  cashEnabled?: boolean;

  @ApiPropertyOptional({ example: 'Pagar en caja al llegar.' })
  @IsString()
  @IsOptional()
  cashInstructions?: string;
}

export class BookingSettingsDto {
  @ApiPropertyOptional({ default: 2 })
  @IsInt()
  @Min(0)
  @Max(72)
  @IsOptional()
  minimumAdvanceHours?: number;

  @ApiPropertyOptional({ default: 24 })
  @IsInt()
  @Min(0)
  @Max(168)
  @IsOptional()
  cancellationLimitHours?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsInt()
  @Min(0)
  @Max(180)
  @IsOptional()
  noShowGraceMinutes?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  noShowEnabled?: boolean;
}

export class CreateBarbershopDto {
  @ApiProperty({ example: 'Urban Fade Studio' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Premium barbershop in Miraflores' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'Av. Larco 1234, Miraflores' })
  @IsString()
  @IsOptional()
  address: string;

  @ApiProperty({ example: 'Lima' })
  @IsString()
  @IsOptional()
  city: string;

  @ApiProperty({ example: 'Miraflores' })
  @IsString()
  @IsOptional()
  district: string;

  @ApiProperty({ example: -12.1191 })
  @IsOptional()
  latitude: number;

  @ApiProperty({ example: -77.0353 })
  @IsOptional()
  longitude: number;

  @ApiPropertyOptional({ example: '+51987654321' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: 'info@urbanfade.pe' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ enum: MembershipPlan })
  @IsEnum(MembershipPlan)
  @IsOptional()
  membershipPlan?: MembershipPlan;

  @ApiPropertyOptional()
  @IsOptional()
  businessHours?: Record<string, { open: string; close: string; isOpen: boolean }>;

  @ApiPropertyOptional({ type: PaymentSettingsDto })
  @ValidateNested()
  @Type(() => PaymentSettingsDto)
  @IsOptional()
  paymentSettings?: PaymentSettingsDto;

  @ApiPropertyOptional({ type: BookingSettingsDto })
  @ValidateNested()
  @Type(() => BookingSettingsDto)
  @IsOptional()
  bookingSettings?: BookingSettingsDto;
}

export class UpdateBarbershopDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ enum: MembershipPlan })
  @IsEnum(MembershipPlan)
  @IsOptional()
  membershipPlan?: MembershipPlan;
  
  @ApiProperty({ example: -12.1191 })
  @IsOptional()
  latitude: number;

  @ApiProperty({ example: -77.0353 })
  @IsOptional()
  longitude: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  district?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  businessHours?: Record<string, { open: string; close: string; isOpen: boolean }>;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  coverImageUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  instagramHandle?: string;

  @ApiPropertyOptional({ type: PaymentSettingsDto })
  @ValidateNested()
  @Type(() => PaymentSettingsDto)
  @IsOptional()
  paymentSettings?: PaymentSettingsDto;

  @ApiPropertyOptional({ type: BookingSettingsDto })
  @ValidateNested()
  @Type(() => BookingSettingsDto)
  @IsOptional()
  bookingSettings?: BookingSettingsDto;
}

export class BarbershopFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  minRating?: number;

  @ApiPropertyOptional()
  @IsOptional()
  maxDistance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number;
}
