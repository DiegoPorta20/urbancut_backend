import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MembershipsService } from './memberships.service';
import { Public } from '../../core/decorators/public.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { MembershipPlan } from '../barbershops/enums/barbershop.enum';

@ApiTags('Memberships')
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get('plans')
  @Public()
  @ApiOperation({ summary: 'Get all available membership plans' })
  getPlans() {
    return this.membershipsService.getPlans();
  }

  @Get('barbershop/:barbershopId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Get membership history for a barbershop' })
  findByBarbershop(@Param('barbershopId') barbershopId: string) {
    return this.membershipsService.findByBarbershop(barbershopId);
  }

  @Get('barbershop/:barbershopId/active')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Get active membership for a barbershop' })
  getActive(@Param('barbershopId') barbershopId: string) {
    return this.membershipsService.getActiveMembership(barbershopId);
  }

  @Post('barbershop/:barbershopId/subscribe')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Subscribe barbershop to a plan' })
  subscribe(
    @Param('barbershopId') barbershopId: string,
    @Body('plan') plan: MembershipPlan,
    @Body('paymentReference') paymentReference?: string,
  ) {
    return this.membershipsService.createMembership(barbershopId, plan, paymentReference);
  }
}
