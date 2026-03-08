import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { Review } from './entities/review.entity';
import { AppointmentsModule } from '../appointments/appointments.module';
import { BarbershopsModule } from '../barbershops/barbershops.module';
import { BarbersModule } from '../barbers/barbers.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Review]),
    AppointmentsModule,
    BarbershopsModule,
    BarbersModule,
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}
