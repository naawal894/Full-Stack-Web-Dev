import { Injectable, Inject } from '@nestjs/common';
import { FIXFLOW_STORE, Role } from '../common/constants';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
import { User } from '../common/interfaces/entities';

@Injectable()
export class UsersService {
  constructor(
    @Inject(FIXFLOW_STORE) private readonly store: IFixFlowStore,
  ) {}

  async findById(
    id: number,
  ): Promise<Omit<User, 'passwordHash'> | undefined> {
    const user = await this.store.findUserById(id);
    if (!user) {
      return undefined;
    }
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  async findAll(): Promise<User[]> {
    return this.store.getUsers();
  }

  async getUsersByRole(role: Role): Promise<User[]> {
    const users = await this.store.getUsers();
    return users.filter((user) => user.role === role);
  }
}
