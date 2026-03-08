import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAppointmentDto {
  @ApiProperty({ example: 'uuid-of-barbershop' })
  @IsUUID()
  barbershopId: string;

  @ApiProperty({ example: 'uuid-of-barber' })
  @IsUUID()
  barberId: string;

  @ApiProperty({ example: 'uuid-of-service' })
  @IsUUID()
  serviceId: string;

  @ApiProperty({ example: '2026-03-15' })
  @IsDateString()
  appointmentDate: string;

  @ApiProperty({ example: '10:00' })
  @Matches(/^\d{2}:\d{2}$/)
  startTime: string;

  @ApiPropertyOptional({ example: 'Quiero el corte clásico' })
  @IsString()
  @IsOptional()
  customerNotes?: string;
}

export class UpdateAppointmentStatusDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  cancellationReason?: string;
}

export class AppointmentFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  barbershopId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number;
}
