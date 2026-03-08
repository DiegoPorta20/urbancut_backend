import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from './entities/favorite.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private readonly favoritesRepository: Repository<Favorite>,
  ) {}

  async add(userId: string, barbershopId: string): Promise<Favorite> {
    const existing = await this.favoritesRepository.findOne({
      where: { userId, barbershopId },
    });
    if (existing) throw new ConflictException('Already added to favorites');
    const favorite = this.favoritesRepository.create({ userId, barbershopId });
    return this.favoritesRepository.save(favorite);
  }

  async remove(userId: string, barbershopId: string): Promise<void> {
    const favorite = await this.favoritesRepository.findOne({
      where: { userId, barbershopId },
    });
    if (!favorite) throw new NotFoundException('Not in favorites');
    await this.favoritesRepository.remove(favorite);
  }

  async findByUser(userId: string): Promise<Favorite[]> {
    return this.favoritesRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async isFavorite(userId: string, barbershopId: string): Promise<boolean> {
    const count = await this.favoritesRepository.count({
      where: { userId, barbershopId },
    });
    return count > 0;
  }
}
