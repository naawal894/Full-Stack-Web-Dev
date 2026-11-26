import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/constants';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  password?: string;
  role: Role;
  address?: string;
  city?: string;
  province?: string;
  createdAt: string;
}

@Injectable()
export class UsersService {
  private users: User[] = [
    {
      id: 1,
      name: 'Store Administrator',
      email: 'admin@ethnc.com',
      phone: '+92 300 0000000',
      password: bcrypt.hashSync('Admin123!', 10),
      role: Role.ADMIN,
      address: 'ETHNC Flagship Store, Blue Area',
      city: 'Islamabad',
      province: 'Federal Capital',
      createdAt: '2026-10-01T08:00:00.000Z',
    },
    {
      id: 2,
      name: 'Nawal Fateh',
      email: 'nawal@example.com',
      phone: '+92 300 1234567',
      password: bcrypt.hashSync('Password123!', 10),
      role: Role.CUSTOMER,
      address: 'Sector E-9, Air University',
      city: 'Islamabad',
      province: 'Federal Capital',
      createdAt: '2026-10-25T10:00:00.000Z',
    },
    {
      id: 3,
      name: 'Hamza Khan',
      email: 'hamza@example.com',
      phone: '+92 333 7654321',
      password: bcrypt.hashSync('Customer123!', 10),
      role: Role.CUSTOMER,
      address: 'House 14, Street 25, F-7/2',
      city: 'Islamabad',
      province: 'Federal Capital',
      createdAt: '2026-11-01T12:00:00.000Z',
    },
  ];

  sanitizeUser(user: User): Omit<User, 'password'> {
    const { password, ...safeUser } = user;
    return safeUser;
  }

  findAll(): Omit<User, 'password'>[] {
    return this.users.map((u) => this.sanitizeUser(u));
  }

  findOne(id: number): Omit<User, 'password'> {
    const user = this.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return this.sanitizeUser(user);
  }

  findById(id: number): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  findByEmail(email: string): User | undefined {
    if (!email) return undefined;
    return this.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim(),
    );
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
    if (this.findByEmail(trimmedEmail)) {
      throw new ConflictException(`User with email "${data.email}" already exists`);
    }

    const nextId =
      this.users.length > 0 ? Math.max(...this.users.map((u) => u.id)) + 1 : 1;

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const assignedRole = data.role === Role.ADMIN ? Role.ADMIN : Role.CUSTOMER;

    const newUser: User = {
      id: nextId,
      name: data.name.trim(),
      email: trimmedEmail,
      phone: data.phone?.trim() || '',
      password: hashedPassword,
      role: assignedRole,
      address: data.address?.trim() || '',
      city: data.city?.trim() || 'Islamabad',
      province: data.province?.trim() || 'Federal Capital',
      createdAt: new Date().toISOString(),
    };

    this.users.push(newUser);
    return this.sanitizeUser(newUser);
  }

  async update(id: number, data: Partial<User>): Promise<Omit<User, 'password'>> {
    const user = this.findById(id);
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

    return this.sanitizeUser(user);
  }

  remove(id: number): { success: boolean; message: string } {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    this.users.splice(index, 1);
    return { success: true, message: `User ${id} deleted successfully` };
  }
}
