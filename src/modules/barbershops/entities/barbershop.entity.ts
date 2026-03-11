import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { MembershipPlan, BarbershopStatus } from '../enums/barbershop.enum';
import { PaymentMethod } from '../../appointments/enums/payment-method.enum';

export interface BarbershopPaymentSettings {
  acceptedMethods: PaymentMethod[];
  yapeNumber?: string;
  plinNumber?: string;
  cardProcessor?: string;
  settlementAccount?: string;
  cashEnabled: boolean;
  cashInstructions?: string;
}

export interface BarbershopBookingSettings {
  minimumAdvanceHours: number;
  cancellationLimitHours: number;
  noShowGraceMinutes: number;
  noShowEnabled: boolean;
}

@Entity('barbershops')
export class Barbershop {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 500, nullable: true })
  coverImageUrl: string;

  @Column({ length: 500, nullable: true })
  logoUrl: string;

  @Column({ length: 255 })
  address: string;

  @Column({ length: 100 })
  city: string;

  @Column({ length: 100 })
  district: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true  })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ length: 20, nullable: true })
  phone: string;

  @Column({ length: 255, nullable: true })
  email: string;

  @Column({ length: 255, nullable: true })
  website: string;

  @Column({
    type: 'enum',
    enum: MembershipPlan,
    default: MembershipPlan.BASIC,
  })
  membershipPlan: MembershipPlan;

  @Column({
    type: 'enum',
    enum: BarbershopStatus,
    default: BarbershopStatus.PENDING,
  })
  status: BarbershopStatus;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0.0 })
  averageRating: number;

  @Column({ default: 0 })
  totalReviews: number;

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ nullable: true, type: 'date' })
  membershipExpiresAt: Date;

  @Column({ nullable: true, type: 'json' })
  businessHours: Record<string, { open: string; close: string; isOpen: boolean }>;

  @Column({ nullable: true, type: 'json' })
  paymentSettings: BarbershopPaymentSettings | null;

  @Column({ nullable: true, type: 'json' })
  bookingSettings: BarbershopBookingSettings | null;

  @Column({ nullable: true, length: 100 })
  instagramHandle: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column()
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
