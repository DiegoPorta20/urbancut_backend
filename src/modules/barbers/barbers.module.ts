import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BarbersService } from './barbers.service';
import { BarbersController } from './barbers.controller';
import { BarberWorkerController } from './barber-worker.controller';
import { Barber } from './entities/barber.entity';
import { BarbershopsModule } from '../barbershops/barbershops.module';
import { UsersModule } from '../users/users.module';
import { Appointment } from '../appointments/entities/appointment.entity';
import { Service } from '../services/entities/service.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Barber, Appointment, Service]), BarbershopsModule, UsersModule],
  controllers: [BarbersController, BarberWorkerController],
  providers: [BarbersService],
  exports: [BarbersService],
})
export class BarbersModule {}
