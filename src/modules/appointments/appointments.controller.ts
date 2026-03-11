import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import {
  CreateAppointmentDto,
  AppointmentFilterDto,
} from './dto/appointment.dto';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { User } from '../users/entities/user.entity';

@ApiTags('Appointments')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Create a new appointment (customer)' })
  create(@CurrentUser() user: User, @Body() dto: CreateAppointmentDto) {
    return this.appointmentsService.create(user.id, dto);
  }

  @Get('my')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get my appointments (customer)' })
  getMyAppointments(
    @CurrentUser() user: User,
    @Query() filters: AppointmentFilterDto,
  ) {
    return this.appointmentsService.findByCustomer(user.id, filters);
  }

  @Get('barbershop/:barbershopId')
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Get appointments for a barbershop (owner)' })
  getByBarbershop(
    @Param('barbershopId') barbershopId: string,
    @CurrentUser() user: User,
    @Query() filters: AppointmentFilterDto,
  ) {
    return this.appointmentsService.findByBarbershop(barbershopId, user.id, filters);
  }

  @Get('barbershop/:barbershopId/revenue')
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Get revenue statistics for a barbershop' })
  getRevenueStats(
    @Param('barbershopId') barbershopId: string,
    @CurrentUser() user: User,
  ) {
    return this.appointmentsService.getRevenueStats(barbershopId, user.id);
  }

  @Get('slots/:barberId')
  @ApiOperation({ summary: 'Get occupied slots for a barber on a date' })
  getOccupiedSlots(
    @Param('barberId') barberId: string,
    @Query('date') date: string,
  ) {
    return this.appointmentsService.getOccupiedSlots(barberId, date);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get appointment by ID' })
  findOne(@Param('id') id: string) {
    return this.appointmentsService.findOne(id);
  }

  @Patch(':id/cancel')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Cancel appointment (customer)' })
  cancelByCustomer(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('reason') reason?: string,
  ) {
    return this.appointmentsService.cancelByCustomer(id, user.id, reason);
  }

  @Patch(':id/barbershop-cancel')
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Cancel appointment (barbershop owner)' })
  cancelByBarbershop(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('reason') reason?: string,
  ) {
    return this.appointmentsService.cancelByBarbershop(id, user.id, reason);
  }

  @Patch(':id/complete')
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Mark appointment as completed' })
  complete(@Param('id') id: string, @CurrentUser() user: User) {
    return this.appointmentsService.complete(id, user.id);
  }

  @Patch(':id/no-show')
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Mark appointment as no-show' })
  markNoShow(@Param('id') id: string, @CurrentUser() user: User) {
    return this.appointmentsService.markNoShow(id, user.id);
  }
}
