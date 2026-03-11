import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto, UpdateUserDto, UpdateLocationDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }
    const user = this.usersRepository.create({
      firstName: createUserDto.firstName,
      lastName: createUserDto.lastName,
      email: createUserDto.email,
      password: createUserDto.password ?? undefined,
      role: createUserDto.role,
      phone: createUserDto.phone,
    });
    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({ where: { isActive: true } });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { googleId } });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, updateUserDto);
    return this.usersRepository.save(user);
  }

  async updateLocation(id: string, dto: UpdateLocationDto): Promise<User> {
    const user = await this.findOne(id);
    user.lastLatitude = dto.latitude;
    user.lastLongitude = dto.longitude;
    return this.usersRepository.save(user);
  }

  async updateRefreshToken(id: string, token: string | null): Promise<void> {
    await this.usersRepository.update(id, { refreshToken: token ?? undefined });
  }

  async updateFcmToken(id: string, fcmToken: string): Promise<void> {
    await this.usersRepository.update(id, { fcmToken });
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.usersRepository.update(id, { lastLoginAt: new Date() });
  }

  async deactivate(id: string): Promise<void> {
    await this.findOne(id);
    await this.usersRepository.update(id, { isActive: false });
  }

  async createOrUpdateFromGoogle(profile: {
    googleId: string;
    email: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string;
  }): Promise<User> {
    let user = await this.findByGoogleId(profile.googleId);
    if (!user) {
      user = await this.findByEmail(profile.email);
    }
    if (user) {
      user.googleId = profile.googleId;
      if (profile.avatarUrl) user.avatarUrl = profile.avatarUrl;
      user.isEmailVerified = true;
      return this.usersRepository.save(user);
    }
    const newUser = this.usersRepository.create({
      ...profile,
      isEmailVerified: true,
    });
    return this.usersRepository.save(newUser);
  }
}
