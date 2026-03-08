import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Barbershop } from '../../barbershops/entities/barbershop.entity';

@Entity('favorites')
@Unique(['userId', 'barbershopId'])
export class Favorite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Barbershop, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'barbershopId' })
  barbershop: Barbershop;

  @Column()
  barbershopId: string;

  @CreateDateColumn()
  createdAt: Date;
}
