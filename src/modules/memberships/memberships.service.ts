import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Membership, MembershipStatus } from './entities/membership.entity';
import { MembershipPlan } from '../barbershops/enums/barbershop.enum';

export const MEMBERSHIP_PRICES: Record<MembershipPlan, number> = {
  [MembershipPlan.BASIC]: 29,
  [MembershipPlan.PRO]: 59,
  [MembershipPlan.PREMIUM]: 99,
};

export const MEMBERSHIP_FEATURES: Record<MembershipPlan, string[]> = {
  [MembershipPlan.BASIC]: [
    'Up to 3 barbers',
    'Digital appointment calendar',
    'Basic analytics',
    'Customer management',
  ],
  [MembershipPlan.PRO]: [
    'Unlimited barbers',
    'Digital appointment calendar',
    'Promotions management',
    'Advanced analytics',
    'Priority listing',
  ],
  [MembershipPlan.PREMIUM]: [
    'Multi-branch support',
    'Everything in Pro',
    'Featured in app',
    'Advanced analytics & reports',
    'Dedicated support',
    'Custom branding',
  ],
};

@Injectable()
export class MembershipsService {
  constructor(
    @InjectRepository(Membership)
    private readonly membershipsRepository: Repository<Membership>,
  ) {}

  getPlans() {
    return Object.values(MembershipPlan).map((plan) => ({
      plan,
      price: MEMBERSHIP_PRICES[plan],
      currency: 'PEN',
      billingCycle: 'monthly',
      features: MEMBERSHIP_FEATURES[plan],
    }));
  }

  async createMembership(
    barbershopId: string,
    plan: MembershipPlan,
    paymentReference?: string,
  ): Promise<Membership> {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    const membership = this.membershipsRepository.create({
      barbershopId,
      plan,
      price: MEMBERSHIP_PRICES[plan],
      currency: 'PEN',
      status: MembershipStatus.ACTIVE,
      startDate,
      endDate,
      paymentReference,
    });

    return this.membershipsRepository.save(membership);
  }

  async findByBarbershop(barbershopId: string): Promise<Membership[]> {
    return this.membershipsRepository.find({
      where: { barbershopId },
      order: { createdAt: 'DESC' },
    });
  }

  async getActiveMembership(barbershopId: string): Promise<Membership | null> {
    return this.membershipsRepository.findOne({
      where: { barbershopId, status: MembershipStatus.ACTIVE },
      order: { endDate: 'DESC' },
    });
  }
}
