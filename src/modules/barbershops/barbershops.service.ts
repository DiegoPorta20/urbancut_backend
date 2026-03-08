import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Barbershop } from './entities/barbershop.entity';
import {
  CreateBarbershopDto,
  UpdateBarbershopDto,
  BarbershopFilterDto,
} from './dto/barbershop.dto';
import { BarbershopStatus } from './enums/barbershop.enum';
import { User } from '../users/entities/user.entity';

@Injectable()
export class BarbershopsService {
  constructor(
    @InjectRepository(Barbershop)
    private readonly barbershopsRepository: Repository<Barbershop>,
  ) {}

  async create(owner: User, dto: CreateBarbershopDto): Promise<Barbershop> {
    const barbershop = this.barbershopsRepository.create({
      ...dto,
      ownerId: owner.id,
      status: BarbershopStatus.PENDING,
    });
    return this.barbershopsRepository.save(barbershop);
  }

  async findAll(filters: BarbershopFilterDto): Promise<{
    data: Barbershop[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.barbershopsRepository
      .createQueryBuilder('b')
      .where('b.status = :status', { status: BarbershopStatus.ACTIVE });

    if (filters.search) {
      qb.andWhere(
        '(b.name LIKE :search OR b.address LIKE :search OR b.district LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }
    if (filters.city) {
      qb.andWhere('b.city = :city', { city: filters.city });
    }
    if (filters.district) {
      qb.andWhere('b.district = :district', { district: filters.district });
    }
    if (filters.minRating) {
      qb.andWhere('b.averageRating >= :minRating', { minRating: filters.minRating });
    }

    // Distance filter using Haversine formula
    if (filters.latitude && filters.longitude && filters.maxDistance) {
      qb.andWhere(
        `(6371 * acos(cos(radians(:lat)) * cos(radians(b.latitude)) * cos(radians(b.longitude) - radians(:lng)) + sin(radians(:lat)) * sin(radians(b.latitude)))) < :distance`,
        {
          lat: filters.latitude,
          lng: filters.longitude,
          distance: filters.maxDistance,
        },
      );
    }

    if (filters.latitude && filters.longitude) {
      qb.addSelect(
        `(6371 * acos(cos(radians(${filters.latitude})) * cos(radians(b.latitude)) * cos(radians(b.longitude) - radians(${filters.longitude})) + sin(radians(${filters.latitude})) * sin(radians(b.latitude))))`,
        'distance_km',
      ).orderBy('distance_km', 'ASC');
    } else {
      qb.orderBy('b.isFeatured', 'DESC').addOrderBy('b.averageRating', 'DESC');
    }

    qb.skip(skip).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findNearby(lat: number, lng: number, radiusKm = 10): Promise<Barbershop[]> {
    return this.barbershopsRepository
      .createQueryBuilder('b')
      .where('b.status = :status', { status: BarbershopStatus.ACTIVE })
      .addSelect(
        `(6371 * acos(cos(radians(${lat})) * cos(radians(b.latitude)) * cos(radians(b.longitude) - radians(${lng})) + sin(radians(${lat})) * sin(radians(b.latitude))))`,
        'distance_km',
      )
      .having('distance_km < :radius', { radius: radiusKm })
      .orderBy('distance_km', 'ASC')
      .limit(20)
      .getMany();
  }

  async findOne(id: string): Promise<Barbershop> {
    const barbershop = await this.barbershopsRepository.findOne({
      where: { id },
    });
    if (!barbershop) throw new NotFoundException('Barbershop not found');
    return barbershop;
  }

  async findByOwner(ownerId: string): Promise<Barbershop[]> {
    return this.barbershopsRepository.find({ where: { ownerId } });
  }

  async update(id: string, ownerId: string, dto: UpdateBarbershopDto): Promise<Barbershop> {
    const barbershop = await this.findOne(id);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    Object.assign(barbershop, dto);
    return this.barbershopsRepository.save(barbershop);
  }

  async updateRating(id: string, avgRating: number, totalReviews: number): Promise<void> {
    await this.barbershopsRepository.update(id, { averageRating: avgRating, totalReviews });
  }

  async approve(id: string): Promise<Barbershop> {
    const barbershop = await this.findOne(id);
    barbershop.status = BarbershopStatus.ACTIVE;
    return this.barbershopsRepository.save(barbershop);
  }

  async suspend(id: string): Promise<Barbershop> {
    const barbershop = await this.findOne(id);
    barbershop.status = BarbershopStatus.SUSPENDED;
    return this.barbershopsRepository.save(barbershop);
  }

  async getFeatured(): Promise<Barbershop[]> {
    return this.barbershopsRepository.find({
      where: { isFeatured: true, status: BarbershopStatus.ACTIVE },
      order: { averageRating: 'DESC' },
      take: 10,
    });
  }
}
