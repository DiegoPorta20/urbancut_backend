import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/review.dto';
import { AppointmentsService } from '../appointments/appointments.service';
import { BarbershopsService } from '../barbershops/barbershops.service';
import { BarbersService } from '../barbers/barbers.service';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewsRepository: Repository<Review>,
    private readonly appointmentsService: AppointmentsService,
    private readonly barbershopsService: BarbershopsService,
    private readonly barbersService: BarbersService,
  ) {}

  async create(customerId: string, dto: CreateReviewDto): Promise<Review> {
    const appointment = await this.appointmentsService.findOne(dto.appointmentId);

    if (appointment.customerId !== customerId) {
      throw new BadRequestException('This is not your appointment');
    }
    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException('You can only review completed appointments');
    }

    const existing = await this.reviewsRepository.findOne({
      where: { customerId, appointmentId: dto.appointmentId },
    });
    if (existing) {
      throw new ConflictException('You have already reviewed this appointment');
    }

    const review = this.reviewsRepository.create({
      customerId,
      appointmentId: dto.appointmentId,
      barbershopId: appointment.barbershopId,
      barberId: appointment.barberId,
      rating: dto.rating,
      comment: dto.comment,
      images: dto.images,
    });

    const saved = await this.reviewsRepository.save(review);
    await this.recalculateRatings(appointment.barbershopId, appointment.barberId);
    return saved;
  }

  async findByBarbershop(barbershopId: string): Promise<Review[]> {
    return this.reviewsRepository.find({
      where: { barbershopId, isPublic: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  private async recalculateRatings(barbershopId: string, barberId: string): Promise<void> {
    const bsStats = await this.reviewsRepository
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .addSelect('COUNT(r.id)', 'count')
      .where('r.barbershopId = :barbershopId', { barbershopId })
      .getRawOne();

    await this.barbershopsService.updateRating(
      barbershopId,
      parseFloat(bsStats.avg) || 0,
      parseInt(bsStats.count) || 0,
    );

    if (barberId) {
      const barberStats = await this.reviewsRepository
        .createQueryBuilder('r')
        .select('AVG(r.rating)', 'avg')
        .addSelect('COUNT(r.id)', 'count')
        .where('r.barberId = :barberId', { barberId })
        .getRawOne();

      await this.barbersService.updateRating(
        barberId,
        parseFloat(barberStats.avg) || 0,
        parseInt(barberStats.count) || 0,
      );
    }
  }
}
