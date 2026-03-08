import {
  Controller, Post, Get, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PromotionsService } from './promotions.service';
import { CreatePromotionDto } from './dto/promotion.dto';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { Public } from '../../core/decorators/public.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { User } from '../users/entities/user.entity';

@ApiTags('Promotions')
@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Post('barbershop/:barbershopId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Create a promotion for a barbershop' })
  create(
    @Param('barbershopId') barbershopId: string,
    @CurrentUser() user: User,
    @Body() dto: CreatePromotionDto,
  ) {
    return this.promotionsService.create(barbershopId, user.id, dto);
  }

  @Get('active')
  @Public()
  @ApiOperation({ summary: 'Get all active promotions' })
  findActive() {
    return this.promotionsService.findActive();
  }

  @Get('barbershop/:barbershopId')
  @Public()
  @ApiOperation({ summary: 'Get promotions by barbershop' })
  findByBarbershop(@Param('barbershopId') barbershopId: string) {
    return this.promotionsService.findByBarbershop(barbershopId);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Deactivate a promotion' })
  deactivate(@Param('id') id: string, @CurrentUser() user: User) {
    return this.promotionsService.deactivate(id, user.id);
  }
}
