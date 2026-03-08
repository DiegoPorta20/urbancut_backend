import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Service } from './entities/service.entity';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';
import { BarbershopsService } from '../barbershops/barbershops.service';

@Injectable()
export class ServicesService {
  constructor(
    @InjectRepository(Service)
    private readonly servicesRepository: Repository<Service>,
    private readonly barbershopsService: BarbershopsService,
  ) {}

  async create(
    barbershopId: string,
    ownerId: string,
    dto: CreateServiceDto,
  ): Promise<Service> {
    const barbershop = await this.barbershopsService.findOne(barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    const service = this.servicesRepository.create({ ...dto, barbershopId });
    return this.servicesRepository.save(service);
  }

  async findByBarbershop(barbershopId: string): Promise<Service[]> {
    return this.servicesRepository.find({
      where: { barbershopId, isActive: true },
      order: { category: 'ASC', price: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Service> {
    const service = await this.servicesRepository.findOne({ where: { id } });
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  async update(
    id: string,
    ownerId: string,
    dto: UpdateServiceDto,
  ): Promise<Service> {
    const service = await this.findOne(id);
    const barbershop = await this.barbershopsService.findOne(service.barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    Object.assign(service, dto);
    return this.servicesRepository.save(service);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const service = await this.findOne(id);
    const barbershop = await this.barbershopsService.findOne(service.barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }
    await this.servicesRepository.update(id, { isActive: false });
  }
}
