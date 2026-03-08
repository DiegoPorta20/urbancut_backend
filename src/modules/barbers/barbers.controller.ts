import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BarbersService } from './barbers.service';
import { CreateBarberDto, UpdateBarberDto } from './dto/barber.dto';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { Public } from '../../core/decorators/public.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { User } from '../users/entities/user.entity';

@ApiTags('Barbers')
@Controller('barbershops/:barbershopId/barbers')
export class BarbersController {
  constructor(private readonly barbersService: BarbersService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Add a barber to barbershop' })
  create(
    @Param('barbershopId') barbershopId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateBarberDto,
  ) {
    return this.barbersService.create(barbershopId, user.id, dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'List barbers of a barbershop' })
  findAll(@Param('barbershopId') barbershopId: string) {
    return this.barbersService.findByBarbershop(barbershopId);
  }

  @Get(':id/slots')
  @Public()
  @ApiOperation({ summary: 'Get available time slots for a barber' })
  getSlots(
    @Param('id') id: string,
    @Query('date') date: string,
    @Query('duration') duration: number,
  ) {
    return this.barbersService.getAvailableSlots(id, date, +duration || 30);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Update barber info' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateBarberDto,
  ) {
    return this.barbersService.update(id, user.id, dto);
  }
}
