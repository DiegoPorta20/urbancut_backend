import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Promotion } from './entities/promotion.entity';
import { CreatePromotionDto } from './dto/promotion.dto';
import { BarbershopsService } from '../barbershops/barbershops.service';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotionsRepository: Repository<Promotion>,
    private readonly barbershopsService: BarbershopsService,
  ) {}

  async create(barbershopId: string, ownerId: string, dto: CreatePromotionDto): Promise<Promotion> {
    const barbershop = await this.barbershopsService.findOne(barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    const promotion = this.promotionsRepository.create({ ...dto, barbershopId });
    return this.promotionsRepository.save(promotion);
  }

  async findActive(): Promise<Promotion[]> {
    const now = new Date();
    return this.promotionsRepository.find({
      where: {
        isActive: true,
        startDate: LessThanOrEqual(now),
        endDate: MoreThanOrEqual(now),
      },
      order: { createdAt: 'DESC' },
      take: 20,
    });
  }

  async findByBarbershop(barbershopId: string): Promise<Promotion[]> {
    return this.promotionsRepository.find({
      where: { barbershopId },
      order: { createdAt: 'DESC' },
    });
  }

  async deactivate(id: string, ownerId: string): Promise<void> {
    const promotion = await this.promotionsRepository.findOne({ where: { id } });
    if (!promotion) throw new NotFoundException('Promotion not found');
    const barbershop = await this.barbershopsService.findOne(promotion.barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    await this.promotionsRepository.update(id, { isActive: false });
  }
}
