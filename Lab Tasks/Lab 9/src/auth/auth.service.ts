import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService, User } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role } from '../common/constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(
    dto: RegisterDto,
  ): Promise<{ access_token: string; user: Omit<User, 'password'>; message: string }> {
    if (!dto.email || !dto.password || !dto.name) {
      throw new BadRequestException('Name, email, and password are required');
    }

    const role = dto.role === Role.ADMIN ? Role.ADMIN : Role.CUSTOMER;

    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: dto.password,
      phone: dto.phone,
      role,
      address: dto.address,
      city: dto.city,
      province: dto.province,
    });

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    const access_token = this.jwtService.sign(payload);

    return {
      message: 'User registered successfully',
      access_token,
      user,
    };
  }

  async login(
    dto: LoginDto,
  ): Promise<{ access_token: string; token_type: string; expiresIn: string; user: Omit<User, 'password'> }> {
    if (!dto.email || !dto.password) {
      throw new BadRequestException('Email and password are required');
    }

    const trimmedEmail = dto.email.toLowerCase().trim();
    const user = this.usersService.findByEmail(trimmedEmail);

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(dto.password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      token_type: 'Bearer',
      expiresIn: '24h',
      user: this.usersService.sanitizeUser(user),
    };
  }

  async getProfile(userId: number): Promise<Omit<User, 'password'>> {
    return this.usersService.findOne(userId);
  }
}
