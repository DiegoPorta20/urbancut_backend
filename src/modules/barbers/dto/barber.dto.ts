import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBarberDto {
  @ApiProperty({ example: 'carlos@urbancut.pe' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Carlos' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Mendez' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  yearsExperience?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: ['monday', 'tuesday', 'wednesday'] })
  @IsArray()
  @IsOptional()
  workingDays?: string[];

  @ApiPropertyOptional({ example: { start: '09:00', end: '18:00' } })
  @IsOptional()
  workingHours?: { start: string; end: string };

  @ApiPropertyOptional({ example: 'uuid-of-barber-user' })
  @IsUUID()
  @IsOptional()
  userId?: string;
}

export class UpdateBarberDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  yearsExperience?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  avatarUrl?: string;

  @ApiPropertyOptional()
  @IsArray()
  @IsOptional()
  workingDays?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  workingHours?: { start: string; end: string };

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'uuid-of-barber-user' })
  @IsUUID()
  @IsOptional()
  userId?: string;
}
