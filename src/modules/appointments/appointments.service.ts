import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment } from './entities/appointment.entity';
import {
  CreateAppointmentDto,
  AppointmentFilterDto,
} from './dto/appointment.dto';
import { AppointmentStatus } from './enums/appointment-status.enum';
import { ServicesService } from '../services/services.service';
import { BarbersService } from '../barbers/barbers.service';
import { ConfigService } from '@nestjs/config';
import { BarbershopsService } from '../barbershops/barbershops.service';
import { PaymentMethod } from './enums/payment-method.enum';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentsRepository: Repository<Appointment>,
    private readonly servicesService: ServicesService,
    private readonly barbersService: BarbersService,
    private readonly barbershopsService: BarbershopsService,
    private readonly configService: ConfigService,
  ) {}

  async create(customerId: string, dto: CreateAppointmentDto): Promise<Appointment> {
    const service = await this.servicesService.findOne(dto.serviceId);
    const barber = await this.barbersService.findOne(dto.barberId);
    const barbershop = await this.barbershopsService.findOne(dto.barbershopId);
    const bookingSettings = this.barbershopsService.getBookingSettings(barbershop);
    const paymentSettings = this.barbershopsService.getPaymentSettings(barbershop);

    if (barber.barbershopId !== dto.barbershopId) {
      throw new BadRequestException('Barber does not belong to this barbershop');
    }
    if (service.barbershopId !== dto.barbershopId) {
      throw new BadRequestException('Service does not belong to this barbershop');
    }
    if (
      service.assignedBarberIds?.length &&
      !service.assignedBarberIds.includes(dto.barberId)
    ) {
      throw new BadRequestException('This service is not assigned to the selected barber');
    }

    const selectedPaymentMethod = dto.paymentMethod ?? paymentSettings.acceptedMethods[0] ?? PaymentMethod.CASH;
    if (!paymentSettings.acceptedMethods.includes(selectedPaymentMethod)) {
      throw new BadRequestException('Selected payment method is not available for this barbershop');
    }
    if (selectedPaymentMethod === PaymentMethod.CASH && !paymentSettings.cashEnabled) {
      throw new BadRequestException('Cash payments are disabled for this barbershop');
    }

    const now = new Date();
    const appointmentDateTime = new Date(`${dto.appointmentDate}T${dto.startTime}:00`);
    const hoursUntilAppointment =
      (appointmentDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilAppointment < bookingSettings.minimumAdvanceHours) {
      throw new BadRequestException(
        `Appointments must be booked at least ${bookingSettings.minimumAdvanceHours} hour(s) in advance`,
      );
    }

    // Calculate end time
    const [startH, startM] = dto.startTime.split(':').map(Number);
    const endTotalMinutes = startH * 60 + startM + service.durationMinutes;
    const endH = Math.floor(endTotalMinutes / 60).toString().padStart(2, '0');
    const endM = (endTotalMinutes % 60).toString().padStart(2, '0');
    const endTime = `${endH}:${endM}`;

    // Check slot availability
    const conflict = await this.appointmentsRepository
      .createQueryBuilder('a')
      .where('a.barberId = :barberId', { barberId: dto.barberId })
      .andWhere('a.appointmentDate = :date', { date: dto.appointmentDate })
      .andWhere('a.status NOT IN (:...cancelled)', {
        cancelled: [
          AppointmentStatus.CANCELLED_BY_CUSTOMER,
          AppointmentStatus.CANCELLED_BY_BARBERSHOP,
        ],
      })
      .andWhere(
        '(a.startTime < :endTime AND a.endTime > :startTime)',
        { startTime: dto.startTime, endTime },
      )
      .getOne();

    if (conflict) {
      throw new BadRequestException('This time slot is already booked');
    }

    const commissionRate = (this.configService.get<number>('app.commissionRate') ?? 10) / 100;
    const commissionAmount = Number((service.price * commissionRate).toFixed(2));

    const appointment = this.appointmentsRepository.create({
      customerId,
      barbershopId: dto.barbershopId,
      barberId: dto.barberId,
      serviceId: dto.serviceId,
      appointmentDate: dto.appointmentDate,
      startTime: dto.startTime,
      endTime,
      price: service.price,
      commissionAmount,
      customerNotes: dto.customerNotes,
      paymentMethod: selectedPaymentMethod,
      status:
        selectedPaymentMethod === PaymentMethod.CASH
          ? AppointmentStatus.CONFIRMED
          : AppointmentStatus.PENDING_PAYMENT,
      confirmedAt: selectedPaymentMethod === PaymentMethod.CASH ? new Date() : undefined,
    });

    return this.appointmentsRepository.save(appointment);
  }

  async findByCustomer(
    customerId: string,
    filters: AppointmentFilterDto,
  ): Promise<{ data: Appointment[]; total: number }> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.appointmentsRepository
      .createQueryBuilder('a')
      .where('a.customerId = :customerId', { customerId })
      .orderBy('a.appointmentDate', 'DESC')
      .addOrderBy('a.startTime', 'DESC')
      .skip(skip)
      .take(limit);

    if (filters.status) {
      qb.andWhere('a.status = :status', { status: filters.status });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findByBarbershop(
    barbershopId: string,
    ownerId: string,
    filters: AppointmentFilterDto,
  ): Promise<{ data: Appointment[]; total: number }> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.appointmentsRepository
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.barbershop', 'bs')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere('bs.ownerId = :ownerId', { ownerId })
      .orderBy('a.appointmentDate', 'ASC')
      .addOrderBy('a.startTime', 'ASC')
      .skip(skip)
      .take(limit);

    if (filters.status) {
      qb.andWhere('a.status = :status', { status: filters.status });
    }
    if (filters.dateFrom) {
      qb.andWhere('a.appointmentDate >= :dateFrom', { dateFrom: filters.dateFrom });
    }
    if (filters.dateTo) {
      qb.andWhere('a.appointmentDate <= :dateTo', { dateTo: filters.dateTo });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findOne(id: string): Promise<Appointment> {
    const appointment = await this.appointmentsRepository.findOne({ where: { id } });
    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  async confirm(id: string, paymentIntentId: string, paymentMethod: string): Promise<Appointment> {
    const appointment = await this.findOne(id);
    appointment.status = AppointmentStatus.CONFIRMED;
    appointment.paymentIntentId = paymentIntentId;
    appointment.paymentMethod = paymentMethod;
    appointment.confirmedAt = new Date();
    return this.appointmentsRepository.save(appointment);
  }

  async cancelByCustomer(id: string, customerId: string, reason?: string): Promise<Appointment> {
    const appointment = await this.findOne(id);
    if (appointment.customerId !== customerId) {
      throw new ForbiddenException('This is not your appointment');
    }
    if (![AppointmentStatus.PENDING_PAYMENT, AppointmentStatus.CONFIRMED].includes(appointment.status)) {
      throw new BadRequestException('Cannot cancel this appointment');
    }
    const barbershop = await this.barbershopsService.findOne(appointment.barbershopId);
    const bookingSettings = this.barbershopsService.getBookingSettings(barbershop);

    const now = new Date();
    const appointmentDateTime = new Date(`${appointment.appointmentDate}T${appointment.startTime}`);
    const hoursUntil = (appointmentDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (hoursUntil < bookingSettings.cancellationLimitHours) {
      throw new BadRequestException(
        `Cancellations must be made at least ${bookingSettings.cancellationLimitHours} hour(s) in advance`,
      );
    }
    appointment.status = AppointmentStatus.CANCELLED_BY_CUSTOMER;
    appointment.cancellationReason = reason ?? null;
    appointment.cancelledAt = new Date();
    return this.appointmentsRepository.save(appointment);
  }

  async cancelByBarbershop(id: string, ownerId: string, reason?: string): Promise<Appointment> {
    const appointment = await this.findOne(id);
    if (appointment.barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own the barbershop for this appointment');
    }
    appointment.status = AppointmentStatus.CANCELLED_BY_BARBERSHOP;
    appointment.cancellationReason = reason ?? null;
    appointment.cancelledAt = new Date();
    return this.appointmentsRepository.save(appointment);
  }

  async complete(id: string, ownerId: string): Promise<Appointment> {
    const appointment = await this.findOne(id);
    if (appointment.barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own the barbershop for this appointment');
    }
    appointment.status = AppointmentStatus.COMPLETED;
    appointment.completedAt = new Date();
    return this.appointmentsRepository.save(appointment);
  }

  async markNoShow(id: string, ownerId: string): Promise<Appointment> {
    const appointment = await this.findOne(id);
    if (appointment.barbershop.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own the barbershop for this appointment');
    }

    if (![AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS].includes(appointment.status)) {
      throw new BadRequestException('Only active appointments can be marked as no-show');
    }

    const barbershop = await this.barbershopsService.findOne(appointment.barbershopId);
    const bookingSettings = this.barbershopsService.getBookingSettings(barbershop);
    if (!bookingSettings.noShowEnabled) {
      throw new BadRequestException('No-show logic is disabled for this barbershop');
    }

    const appointmentStart = new Date(`${appointment.appointmentDate}T${appointment.startTime}:00`);
    const minNoShowTime = new Date(
      appointmentStart.getTime() + bookingSettings.noShowGraceMinutes * 60 * 1000,
    );

    if (new Date() < minNoShowTime) {
      throw new BadRequestException(
        `No-show can be marked after ${bookingSettings.noShowGraceMinutes} minutes from start time`,
      );
    }

    appointment.status = AppointmentStatus.NO_SHOW;
    appointment.completedAt = new Date();
    return this.appointmentsRepository.save(appointment);
  }

  async getRevenueStats(barbershopId: string, ownerId: string) {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const result = await this.appointmentsRepository
      .createQueryBuilder('a')
      .select('SUM(a.price)', 'totalRevenue')
      .addSelect('SUM(a.commissionAmount)', 'totalCommission')
      .addSelect('COUNT(a.id)', 'totalAppointments')
      .leftJoin('a.barbershop', 'bs')
      .where('a.barbershopId = :barbershopId', { barbershopId })
      .andWhere('bs.ownerId = :ownerId', { ownerId })
      .andWhere('a.status = :status', { status: AppointmentStatus.COMPLETED })
      .andWhere('a.appointmentDate >= :startDate', {
        startDate: firstDayOfMonth.toISOString().split('T')[0],
      })
      .getRawOne();

    return {
      monthlyRevenue: parseFloat(result.totalRevenue) || 0,
      monthlyCommission: parseFloat(result.totalCommission) || 0,
      monthlyAppointments: parseInt(result.totalAppointments) || 0,
      netRevenue:
        (parseFloat(result.totalRevenue) || 0) -
        (parseFloat(result.totalCommission) || 0),
    };
  }

  async getOccupiedSlots(barberId: string, date: string): Promise<string[]> {
    const appointments = await this.appointmentsRepository.find({
      where: {
        barberId,
        appointmentDate: date,
      },
    });
    return appointments
      .filter((a) =>
        ![
          AppointmentStatus.CANCELLED_BY_CUSTOMER,
          AppointmentStatus.CANCELLED_BY_BARBERSHOP,
        ].includes(a.status),
      )
      .map((a) => a.startTime);
  }
}
