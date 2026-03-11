import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Barbershop,
  BarbershopBookingSettings,
  BarbershopPaymentSettings,
} from './entities/barbershop.entity';
import {
  CreateBarbershopDto,
  UpdateBarbershopDto,
  BarbershopFilterDto,
} from './dto/barbershop.dto';
import { BarbershopStatus } from './enums/barbershop.enum';
import { User } from '../users/entities/user.entity';
import { PaymentMethod } from '../appointments/enums/payment-method.enum';
import { Appointment } from '../appointments/entities/appointment.entity';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';
import { Service } from '../services/entities/service.entity';

@Injectable()
export class BarbershopsService {
  constructor(
    @InjectRepository(Barbershop)
    private readonly barbershopsRepository: Repository<Barbershop>,
    @InjectRepository(Appointment)
    private readonly appointmentsRepository: Repository<Appointment>,
  ) {}

  private getDefaultPaymentSettings(): BarbershopPaymentSettings {
    return {
      acceptedMethods: [PaymentMethod.CASH],
      cashEnabled: true,
      cardProcessor: 'stripe',
      cashInstructions: 'Paga en caja al llegar al local.',
    };
  }

  private getDefaultBookingSettings(): BarbershopBookingSettings {
    return {
      minimumAdvanceHours: 2,
      cancellationLimitHours: 24,
      noShowGraceMinutes: 20,
      noShowEnabled: true,
    };
  }

  getPaymentSettings(barbershop: Barbershop): BarbershopPaymentSettings {
    return {
      ...this.getDefaultPaymentSettings(),
      ...(barbershop.paymentSettings ?? {}),
    };
  }

  getBookingSettings(barbershop: Barbershop): BarbershopBookingSettings {
    return {
      ...this.getDefaultBookingSettings(),
      ...(barbershop.bookingSettings ?? {}),
    };
  }

  async getSettingsById(barbershopId: string): Promise<{
    paymentSettings: BarbershopPaymentSettings;
    bookingSettings: BarbershopBookingSettings;
  }> {
    const barbershop = await this.findOne(barbershopId);
    return {
      paymentSettings: this.getPaymentSettings(barbershop),
      bookingSettings: this.getBookingSettings(barbershop),
    };
  }

  async create(owner: User, dto: CreateBarbershopDto): Promise<Barbershop> {
    const defaultPaymentSettings = this.getDefaultPaymentSettings();
    const defaultBookingSettings = this.getDefaultBookingSettings();

    const barbershop = this.barbershopsRepository.create({
      ...dto,
      ownerId: owner.id,
      status: BarbershopStatus.PENDING,
      paymentSettings: {
        ...defaultPaymentSettings,
        ...(dto.paymentSettings ?? {}),
      },
      bookingSettings: {
        ...defaultBookingSettings,
        ...(dto.bookingSettings ?? {}),
      },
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

    const nextPaymentSettings = dto.paymentSettings
      ? {
          ...this.getPaymentSettings(barbershop),
          ...dto.paymentSettings,
        }
      : barbershop.paymentSettings;

    const nextBookingSettings = dto.bookingSettings
      ? {
          ...this.getBookingSettings(barbershop),
          ...dto.bookingSettings,
        }
      : barbershop.bookingSettings;

    Object.assign(barbershop, {
      ...dto,
      paymentSettings: nextPaymentSettings,
      bookingSettings: nextBookingSettings,
    });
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

  async getOwnerDashboard(barbershopId: string, ownerId: string) {
    const barbershop = await this.findOne(barbershopId);
    if (barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this barbershop');
    }

    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const day = now.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);
    monday.setHours(0, 0, 0, 0);

    const weekDates = Array.from({ length: 7 }).map((_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return date.toISOString().slice(0, 10);
    });

    const appointmentsToday = await this.appointmentsRepository.count({
      where: {
        barbershopId,
        appointmentDate: today,
      },
    });

    const todayIncomeRaw = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('SUM(a.price)', 'total')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere('a.appointmentDate = :today', { today })
      .andWhere('a.status = :status', { status: AppointmentStatus.COMPLETED })
      .getRawOne<{ total: string | null }>();

    const totalClientsRaw = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('COUNT(DISTINCT a.customerId)', 'total')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .getRawOne<{ total: string | null }>();

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1)
      .toISOString()
      .slice(0, 10);

    const monthlySummaryRaw = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('COUNT(a.id)', 'total')
      .addSelect(
        'SUM(CASE WHEN a.status = :completed THEN 1 ELSE 0 END)',
        'completed',
      )
      .addSelect(
        'SUM(CASE WHEN a.status IN (:...cancelled) THEN 1 ELSE 0 END)',
        'cancelled',
      )
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere('a.appointmentDate >= :monthStart', { monthStart })
      .andWhere('a.appointmentDate < :nextMonthStart', { nextMonthStart })
      .setParameters({
        completed: AppointmentStatus.COMPLETED,
        cancelled: [
          AppointmentStatus.CANCELLED_BY_CUSTOMER,
          AppointmentStatus.CANCELLED_BY_BARBERSHOP,
          AppointmentStatus.NO_SHOW,
        ],
      })
      .getRawOne<{ total: string | null; completed: string | null; cancelled: string | null }>();

    const newClientsRaw = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('COUNT(*)', 'total')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere(
        `a.customerId IN (
          SELECT firstAppointments.customerId
          FROM (
            SELECT customerId, MIN(appointmentDate) AS firstDate
            FROM appointments
            WHERE barbershopId = :barbershopId
            GROUP BY customerId
          ) firstAppointments
          WHERE firstAppointments.firstDate >= :monthStart
            AND firstAppointments.firstDate < :nextMonthStart
        )`,
      )
      .setParameters({ monthStart, nextMonthStart })
      .getRawOne<{ total: string | null }>();

    const weeklyIncomeRows = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('a.appointmentDate', 'date')
      .addSelect('SUM(a.price)', 'income')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere('a.appointmentDate IN (:...weekDates)', { weekDates })
      .andWhere('a.status = :status', { status: AppointmentStatus.COMPLETED })
      .groupBy('a.appointmentDate')
      .getRawMany<{ date: string; income: string }>();

    const weeklyIncomeMap = new Map(weeklyIncomeRows.map((row) => [row.date, Number(row.income)]));
    const dayLabels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    const weeklyIncome = weekDates.map((date, index) => ({
      day: dayLabels[index],
      date,
      income: weeklyIncomeMap.get(date) ?? 0,
    }));

    const popularServicesRows = await this.appointmentsRepository
      .createQueryBuilder('a')
      .leftJoin(Service, 's', 's.id = a.serviceId')
      .select('a.serviceId', 'serviceId')
      .addSelect('s.name', 'serviceName')
      .addSelect('COUNT(a.id)', 'appointments')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere('a.status = :status', { status: AppointmentStatus.COMPLETED })
      .groupBy('a.serviceId')
      .addGroupBy('s.name')
      .orderBy('appointments', 'DESC')
      .limit(5)
      .getRawMany<{ serviceId: string; serviceName: string; appointments: string }>();

    return {
      cards: {
        appointmentsToday,
        todayIncome: Number(todayIncomeRaw?.total ?? 0),
        totalClients: Number(totalClientsRaw?.total ?? 0),
        rating: Number(barbershop.averageRating ?? 0),
      },
      weeklyIncome,
      monthlySummary: {
        totalAppointments: Number(monthlySummaryRaw?.total ?? 0),
        completed: Number(monthlySummaryRaw?.completed ?? 0),
        cancelled: Number(monthlySummaryRaw?.cancelled ?? 0),
        newClients: Number(newClientsRaw?.total ?? 0),
      },
      popularServices: popularServicesRows.map((row) => ({
        serviceId: row.serviceId,
        name: row.serviceName,
        appointments: Number(row.appointments),
      })),
    };
  }
}
