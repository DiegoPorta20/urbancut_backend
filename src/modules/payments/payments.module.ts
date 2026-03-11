import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { Payment } from './entities/payment.entity';
import { AppointmentsModule } from '../appointments/appointments.module';
import { BarbershopsModule } from '../barbershops/barbershops.module';

@Module({
  imports: [TypeOrmModule.forFeature([Payment]), AppointmentsModule, BarbershopsModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
