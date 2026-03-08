import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Barber } from './entities/barber.entity';
import { CreateBarberDto, UpdateBarberDto } from './dto/barber.dto';
import { BarbershopsService } from '../barbershops/barbershops.service';

@Injectable()
export class BarbersService {
  constructor(
    @InjectRepository(Barber)
    private readonly barbersRepository: Repository<Barber>,
    private readonly barbershopsService: BarbershopsService,
  ) {}

  async create(
    barbershopId: string,
    ownerId: string,
    dto: CreateBarberDto,
  ): Promise<Barber> {
    const barbershop = await this.barbershopsService.findOne(barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    const barber = this.barbersRepository.create({ ...dto, barbershopId });
    return this.barbersRepository.save(barber);
  }

  async findByBarbershop(barbershopId: string): Promise<Barber[]> {
    return this.barbersRepository.find({
      where: { barbershopId, isActive: true },
      order: { averageRating: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Barber> {
    const barber = await this.barbersRepository.findOne({ where: { id } });
    if (!barber) throw new NotFoundException('Barber not found');
    return barber;
  }

  async update(
    id: string,
    ownerId: string,
    dto: UpdateBarberDto,
  ): Promise<Barber> {
    const barber = await this.findOne(id);
    const barbershop = await this.barbershopsService.findOne(barber.barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    Object.assign(barber, dto);
    return this.barbersRepository.save(barber);
  }

  async updateRating(id: string, avgRating: number, totalReviews: number): Promise<void> {
    await this.barbersRepository.update(id, { averageRating: avgRating, totalReviews });
  }

  async getAvailableSlots(
    barberId: string,
    date: string,
    durationMinutes: number,
  ): Promise<string[]> {
    const barber = await this.findOne(barberId);
    if (!barber.workingHours) return [];

    const slots: string[] = [];
    const [startHour, startMin] = barber.workingHours.start.split(':').map(Number);
    const [endHour, endMin] = barber.workingHours.end.split(':').map(Number);

    let currentMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    while (currentMinutes + durationMinutes <= endMinutes) {
      const hours = Math.floor(currentMinutes / 60)
        .toString()
        .padStart(2, '0');
      const mins = (currentMinutes % 60).toString().padStart(2, '0');
      slots.push(`${hours}:${mins}`);
      currentMinutes += durationMinutes;
    }

    return slots;
  }
}
