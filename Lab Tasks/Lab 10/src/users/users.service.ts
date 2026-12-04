import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/constants';
import { User } from './entities/user.entity';

export { User };

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  sanitizeUser(user: User): Omit<User, 'password'> {
    const { password, ...safeUser } = user;
    return safeUser;
  }

  async findAll(): Promise<Omit<User, 'password'>[]> {
    const users = await this.userRepository.find({ order: { id: 'ASC' } });
    return users.map((u) => this.sanitizeUser(u));
  }

  async findOne(id: number): Promise<Omit<User, 'password'>> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return this.sanitizeUser(user);
  }

  async findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    if (!email) return null;
    return this.userRepository.findOne({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async create(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role?: Role;
    address?: string;
    city?: string;
    province?: string;
  }): Promise<Omit<User, 'password'>> {
    if (!data.name || !data.email || !data.password) {
      throw new BadRequestException('Name, email, and password are required');
    }

    const trimmedEmail = data.email.toLowerCase().trim();
    const existing = await this.findByEmail(trimmedEmail);
    if (existing) {
      throw new ConflictException(`User with email "${data.email}" already exists`);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const assignedRole = data.role === Role.ADMIN ? Role.ADMIN : Role.CUSTOMER;

    const newUser = this.userRepository.create({
      name: data.name.trim(),
      email: trimmedEmail,
      phone: data.phone?.trim() || '',
      password: hashedPassword,
      role: assignedRole,
      address: data.address?.trim() || '',
      city: data.city?.trim() || 'Islamabad',
      province: data.province?.trim() || 'Federal Capital',
    });

    const saved = await this.userRepository.save(newUser);
    return this.sanitizeUser(saved);
  }

  async update(id: number, data: Partial<User>): Promise<Omit<User, 'password'>> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (data.name !== undefined) user.name = data.name.trim();
    if (data.phone !== undefined) user.phone = data.phone.trim();
    if (data.address !== undefined) user.address = data.address.trim();
    if (data.city !== undefined) user.city = data.city.trim();
    if (data.province !== undefined) user.province = data.province.trim();
    if (data.role !== undefined) user.role = data.role;

    if (data.password) {
      user.password = await bcrypt.hash(data.password, 10);
    }

    const saved = await this.userRepository.save(user);
    return this.sanitizeUser(saved);
  }

  async remove(id: number): Promise<{ success: boolean; message: string }> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    await this.userRepository.remove(user);
    return { success: true, message: `User ${id} deleted successfully` };
  }
}
