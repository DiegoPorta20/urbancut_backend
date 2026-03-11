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
import { BarbershopsService } from './barbershops.service';
import {
  CreateBarbershopDto,
  UpdateBarbershopDto,
  BarbershopFilterDto,
} from './dto/barbershop.dto';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { Public } from '../../core/decorators/public.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { User } from '../users/entities/user.entity';

@ApiTags('Barbershops')
@Controller('barbershops')
export class BarbershopsController {
  constructor(private readonly barbershopsService: BarbershopsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Register a new barbershop' })
  create(@CurrentUser() user: User, @Body() dto: CreateBarbershopDto) {
    return this.barbershopsService.create(user, dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'List all active barbershops with filters' })
  findAll(@Query() filters: BarbershopFilterDto) {
    return this.barbershopsService.findAll(filters);
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured barbershops' })
  getFeatured() {
    return this.barbershopsService.getFeatured();
  }

  @Get('nearby')
  @Public()
  @ApiOperation({ summary: 'Get barbershops near a location' })
  getNearby(
    @Query('lat') lat: number,
    @Query('lng') lng: number,
    @Query('radius') radius?: number,
  ) {
    return this.barbershopsService.findNearby(+lat, +lng, radius ? +radius : 10);
  }

  @Get('my')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Get barbershops owned by current user' })
  getMyBarbershops(@CurrentUser() user: User) {
    return this.barbershopsService.findByOwner(user.id);
  }

  @Get(':id/settings')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payment and booking settings for a barbershop' })
  getSettings(@Param('id') id: string) {
    return this.barbershopsService.getSettingsById(id);
  }

  @Get(':id/dashboard-owner')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER)
  @ApiOperation({ summary: 'Get mobile dashboard data for barbershop owner' })
  getOwnerDashboard(@Param('id') id: string, @CurrentUser() user: User) {
    return this.barbershopsService.getOwnerDashboard(id, user.id);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get barbershop details' })
  findOne(@Param('id') id: string) {
    return this.barbershopsService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.BARBERSHOP_OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update barbershop' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateBarbershopDto,
  ) {
    return this.barbershopsService.update(id, user.id, dto);
  }

  @Patch(':id/approve')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve a barbershop (admin only)' })
  approve(@Param('id') id: string) {
    return this.barbershopsService.approve(id);
  }

  @Patch(':id/suspend')
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Suspend a barbershop (admin only)' })
  suspend(@Param('id') id: string) {
    return this.barbershopsService.suspend(id);
  }
}
