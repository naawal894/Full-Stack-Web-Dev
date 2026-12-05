import {
  Injectable,
  Inject,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { FIXFLOW_STORE, Role } from '../common/constants';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
import { User } from '../common/interfaces/entities';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @Inject(FIXFLOW_STORE) private readonly store: IFixFlowStore,
    private readonly jwtService: JwtService,
  ) {}

  sanitizeUser(user: User): Omit<User, 'passwordHash'> {
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  async register(dto: RegisterDto): Promise<Omit<User, 'passwordHash'>> {
    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.store.findUserByEmail(email);
    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.store.createUser({
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role: Role.REQUESTER,
    });

    return this.sanitizeUser(user);
  }

  async login(
    dto: LoginDto,
  ): Promise<{ access_token: string; user: Omit<User, 'passwordHash'> }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.store.findUserByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: this.sanitizeUser(user),
    };
  }
}
