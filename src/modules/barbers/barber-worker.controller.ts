import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BarbersService } from './barbers.service';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { User } from '../users/entities/user.entity';
import { CreateServiceDto } from '../services/dto/service.dto';

@ApiTags('Barber Worker')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.BARBER)
@Controller('barbers/me')
export class BarberWorkerController {
  constructor(private readonly barbersService: BarbersService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get worker mobile dashboard (rating, clients, today appointments)' })
  getMyDashboard(
    @CurrentUser() user: User,
    @Query('date') date?: string,
  ) {
    return this.barbersService.getMyDashboard(user.id, date);
  }

  @Get('agenda')
  @ApiOperation({ summary: 'Get worker agenda by date' })
  getMyAgenda(@CurrentUser() user: User, @Query('date') date?: string) {
    return this.barbersService.getMyAgenda(user.id, date);
  }

  @Get('clients')
  @ApiOperation({ summary: 'Get clients linked to worker appointments' })
  getMyClients(@CurrentUser() user: User) {
    return this.barbersService.getMyClients(user.id);
  }

  @Post('services')
  @ApiOperation({ summary: 'Create a service assigned to current worker' })
  createMyService(@CurrentUser() user: User, @Body() dto: CreateServiceDto) {
    return this.barbersService.createServiceForMe(user.id, dto);
  }
}
