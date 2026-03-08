import {
  Controller, Post, Delete, Get, Param, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Favorites')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post(':barbershopId')
  @ApiOperation({ summary: 'Add barbershop to favorites' })
  add(@CurrentUser() user: User, @Param('barbershopId') barbershopId: string) {
    return this.favoritesService.add(user.id, barbershopId);
  }

  @Delete(':barbershopId')
  @ApiOperation({ summary: 'Remove barbershop from favorites' })
  remove(@CurrentUser() user: User, @Param('barbershopId') barbershopId: string) {
    return this.favoritesService.remove(user.id, barbershopId);
  }

  @Get()
  @ApiOperation({ summary: 'Get my favorite barbershops' })
  findAll(@CurrentUser() user: User) {
    return this.favoritesService.findByUser(user.id);
  }

  @Get(':barbershopId/check')
  @ApiOperation({ summary: 'Check if barbershop is in favorites' })
  check(@CurrentUser() user: User, @Param('barbershopId') barbershopId: string) {
    return this.favoritesService.isFavorite(user.id, barbershopId);
  }
}
