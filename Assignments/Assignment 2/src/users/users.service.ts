import { Injectable, Inject } from '@nestjs/common';
import { FIXFLOW_STORE, Role } from '../common/constants';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
import { User } from '../common/interfaces/entities';

@Injectable()
export class UsersService {
  constructor(
    @Inject(FIXFLOW_STORE) private readonly store: IFixFlowStore,
  ) {}

  findById(id: number): Omit<User, 'passwordHash'> | undefined {
    const user = this.store.findUserById(id);
    if (!user) {
      return undefined;
    }
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  findAll(): User[] {
    return this.store.getUsers();
  }

  getUsersByRole(role: Role): User[] {
    return this.store.getUsers().filter((user) => user.role === role);
  }
}
