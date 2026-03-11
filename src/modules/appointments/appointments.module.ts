import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { Appointment } from './entities/appointment.entity';
import { ServicesModule } from '../services/services.module';
import { BarbersModule } from '../barbers/barbers.module';
import { BarbershopsModule } from '../barbershops/barbershops.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Appointment]),
    ServicesModule,
    BarbersModule,
    BarbershopsModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
