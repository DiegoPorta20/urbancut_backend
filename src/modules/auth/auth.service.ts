import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import {
  RegisterDto,
  LoginDto,
  AuthResponseDto,
  RefreshTokenDto,
  BarberSetupPasswordDto,
} from './dto/auth.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    if (!registerDto.acceptedTerms) {
      throw new BadRequestException('You must accept the terms and conditions');
    }
    const user = await this.usersService.create(registerDto);
    return this.generateAuthResponse(user);
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user || !(await user.validatePassword(loginDto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }
    await this.usersService.updateLastLogin(user.id);
    return this.generateAuthResponse(user);
  }

  async googleLogin(googleProfile: {
    googleId: string;
    email: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string;
  }): Promise<AuthResponseDto> {
    const user = await this.usersService.createOrUpdateFromGoogle(googleProfile);
    await this.usersService.updateLastLogin(user.id);
    return this.generateAuthResponse(user);
  }

  async refreshToken(dto: RefreshTokenDto): Promise<{ accessToken: string }> {
    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });
      const user = await this.usersService.findOne(payload.sub);
      if (!user || user.refreshToken !== dto.refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const accessToken = this.generateAccessToken(user);
      return { accessToken };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }

  async barberSetupPassword(dto: any): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Email not found');
    }
    if (user.role !== 'barber') {
      throw new ForbiddenException('This account is not a barber account');
    }
    if (user.password) {
      throw new BadRequestException('Password already set. Use login instead.');
    }
    
    // Update password
    user.password = dto.password;
    await this.usersService.update(user.id, user);
    
    // Generate auth response
    await this.usersService.updateLastLogin(user.id);
    return this.generateAuthResponse(user);
  }

  async checkBarberSetupStatus(email: string): Promise<{ setupRequired: boolean; message: string }> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Email not found');
    }
    if (user.role !== 'barber') {
      throw new ForbiddenException('This account is not a barber account');
    }

    // If no password, setup is required
    if (!user.password) {
      return {
        setupRequired: true,
        message: 'Please set your password to continue',
      };
    }

    // Password is set, user can login normally
    return {
      setupRequired: false,
      message: 'You can login with your credentials',
    };
  }

  private generateAccessToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: this.configService.get<string>('jwt.secret') ?? 'urbancut_secret',
        expiresIn: (this.configService.get<string>('jwt.expiresIn') ?? '7d') as any,
      },
    );
  }

  private generateRefreshToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id },
      {
        secret: this.configService.get<string>('jwt.refreshSecret') ?? 'urbancut_refresh_secret',
        expiresIn: (this.configService.get<string>('jwt.refreshExpiresIn') ?? '30d') as any,
      },
    );
  }

  private async generateAuthResponse(user: User): Promise<AuthResponseDto> {
    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);
    await this.usersService.updateRefreshToken(user.id, refreshToken);
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    };
  }
}
