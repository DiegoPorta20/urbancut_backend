import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Barber } from './entities/barber.entity';
import { CreateBarberDto, UpdateBarberDto } from './dto/barber.dto';
import { BarbershopsService } from '../barbershops/barbershops.service';
import { UsersService } from '../users/users.service';
import { Appointment } from '../appointments/entities/appointment.entity';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';
import { Service } from '../services/entities/service.entity';
import { CreateServiceDto } from '../services/dto/service.dto';
import { UserRole } from '../users/enums/user-role.enum';

@Injectable()
export class BarbersService {
  constructor(
    @InjectRepository(Barber)
    private readonly barbersRepository: Repository<Barber>,
    private readonly barbershopsService: BarbershopsService,
    private readonly usersService: UsersService,
    @InjectRepository(Appointment)
    private readonly appointmentsRepository: Repository<Appointment>,
    @InjectRepository(Service)
    private readonly servicesRepository: Repository<Service>,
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

    // Check if email is already registered
    const existingUser = await this.usersService.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Create user with password null (will be set by barber later)
    const user = await this.usersService.create({
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      password: null,
      role: UserRole.BARBER,
    });

    // Create barber linked to this user
    const barber = this.barbersRepository.create({
      ...dto,
      barbershopId,
      userId: user.id,
    });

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

    if (dto.userId && dto.userId !== barber.userId) {
      const existingLinkedBarber = await this.barbersRepository.findOne({ where: { userId: dto.userId } });
      if (existingLinkedBarber) {
        throw new BadRequestException('This user is already assigned to another barber profile');
      }
    }

    Object.assign(barber, dto);
    return this.barbersRepository.save(barber);
  }

  async findByUserId(userId: string): Promise<Barber> {
    const barber = await this.barbersRepository.findOne({ where: { userId, isActive: true } });
    if (!barber) {
      throw new NotFoundException('Barber profile not found for this user');
    }
    return barber;
  }

  async getMyAgenda(userId: string, date?: string): Promise<Appointment[]> {
    const barber = await this.findByUserId(userId);
    const selectedDate = date ?? new Date().toISOString().slice(0, 10);

    return this.appointmentsRepository
      .createQueryBuilder('a')
      .where('a.barberId = :barberId', { barberId: barber.id })
      .andWhere('a.appointmentDate = :selectedDate', { selectedDate })
      .andWhere('a.status NOT IN (:...excluded)', {
        excluded: [
          AppointmentStatus.CANCELLED_BY_CUSTOMER,
          AppointmentStatus.CANCELLED_BY_BARBERSHOP,
        ],
      })
      .orderBy('a.startTime', 'ASC')
      .getMany();
  }

  async getMyClients(userId: string) {
    const barber = await this.findByUserId(userId);

    return this.appointmentsRepository
      .createQueryBuilder('a')
      .leftJoin('a.customer', 'c')
      .select('c.id', 'id')
      .addSelect('c.firstName', 'firstName')
      .addSelect('c.lastName', 'lastName')
      .addSelect('c.email', 'email')
      .addSelect('c.phone', 'phone')
      .addSelect('MAX(a.appointmentDate)', 'lastAppointmentDate')
      .where('a.barberId = :barberId', { barberId: barber.id })
      .andWhere('a.status NOT IN (:...excluded)', {
        excluded: [
          AppointmentStatus.CANCELLED_BY_CUSTOMER,
          AppointmentStatus.CANCELLED_BY_BARBERSHOP,
        ],
      })
      .groupBy('c.id')
      .addGroupBy('c.firstName')
      .addGroupBy('c.lastName')
      .addGroupBy('c.email')
      .addGroupBy('c.phone')
      .orderBy('lastAppointmentDate', 'DESC')
      .getRawMany();
  }

  async getMyDashboard(userId: string, date?: string) {
    const barber = await this.findByUserId(userId);
    const selectedDate = date ?? new Date().toISOString().slice(0, 10);

    const todaysAppointments = await this.appointmentsRepository.count({
      where: {
        barberId: barber.id,
        appointmentDate: selectedDate,
      },
    });

    const totalClientsRaw = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('COUNT(DISTINCT a.customerId)', 'total')
      .where('a.barberId = :barberId', { barberId: barber.id })
      .andWhere('a.status NOT IN (:...excluded)', {
        excluded: [
          AppointmentStatus.CANCELLED_BY_CUSTOMER,
          AppointmentStatus.CANCELLED_BY_BARBERSHOP,
        ],
      })
      .getRawOne<{ total: string | null }>();

    const agenda = await this.getMyAgenda(userId, selectedDate);
    const recentClients = await this.getMyClients(userId);

    return {
      barber: {
        id: barber.id,
        firstName: barber.firstName,
        lastName: barber.lastName,
      },
      cards: {
        rating: Number(barber.averageRating ?? 0),
        totalReviews: Number(barber.totalReviews ?? 0),
        todayAppointments: todaysAppointments,
        totalClients: Number(totalClientsRaw?.total ?? 0),
      },
      agenda,
      clients: recentClients,
    };
  }

  async createServiceForMe(userId: string, dto: CreateServiceDto): Promise<Service> {
    const barber = await this.findByUserId(userId);
    const service = this.servicesRepository.create({
      ...dto,
      barbershopId: barber.barbershopId,
      assignedBarberIds: [barber.id],
    });

    return this.servicesRepository.save(service);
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
