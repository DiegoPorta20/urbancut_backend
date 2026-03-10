import {
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsEmail,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MembershipPlan } from '../enums/barbershop.enum';
import { Type } from 'class-transformer';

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
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 'Lima' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Miraflores' })
  @IsString()
  @IsNotEmpty()
  district: string;

  @ApiProperty({ example: -12.1191 })
  latitude: number;

  @ApiProperty({ example: -77.0353 })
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
