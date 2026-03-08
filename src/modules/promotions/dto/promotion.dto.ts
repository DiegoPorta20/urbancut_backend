import {
  IsBoolean, IsDateString, IsEnum, IsNotEmpty, IsNumber,
  IsOptional, IsPositive, IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DiscountType } from '../entities/promotion.entity';

export class CreatePromotionDto {
  @ApiProperty({ example: '20% OFF Classic Cut' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ enum: DiscountType })
  @IsEnum(DiscountType)
  discountType: DiscountType;

  @ApiProperty({ example: 20 })
  @IsNumber()
  @IsPositive()
  discountValue: number;

  @ApiPropertyOptional({ example: 'URBAN20' })
  @IsString()
  @IsOptional()
  promoCode?: string;

  @ApiProperty({ example: '2026-03-01T00:00:00Z' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: '2026-03-31T23:59:59Z' })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ example: 100 })
  @IsNumber()
  @IsOptional()
  maxUsage?: number;
}
