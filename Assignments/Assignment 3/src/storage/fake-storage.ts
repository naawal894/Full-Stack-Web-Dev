import { Injectable } from '@nestjs/common';
import { RequestStatus, Role } from '../common/constants';
import {
  IFixFlowStore,
  RequestQueryFilters,
} from '../common/interfaces/storage.interface';
import {
  User,
  Category,
  ServiceRequest,
  StatusHistory,
  Feedback,
} from '../common/interfaces/entities';

@Injectable()
export class FakeStorage implements IFixFlowStore {
  private users: User[] = [
    {
      id: 101,
      fullName: 'Fake Requester',
      email: 'requester@fake.com',
      passwordHash: 'fake-password-hash',
      role: Role.REQUESTER,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 102,
      fullName: 'Fake Technician',
      email: 'technician@fake.com',
      passwordHash: 'fake-password-hash',
      role: Role.TECHNICIAN,
      supportedCategoryIds: [201],
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 103,
      fullName: 'Fake Dispatcher',
      email: 'dispatcher@fake.com',
      passwordHash: 'fake-password-hash',
      role: Role.DISPATCHER,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  private categories: Category[] = [
    {
      id: 201,
      name: 'Fake Plumbing',
      description: 'Fake plumbing services for demonstration',
      active: true,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 202,
      name: 'Fake Electrical',
      description: 'Fake electrical services for demonstration',
      active: true,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ];

  private requests: ServiceRequest[] = [];
  private statusHistories: StatusHistory[] = [];
  private feedbacks: Feedback[] = [];

  constructor() {
    console.log('FakeStorage: Using fake storage implementation');
  }

  // ==========================================
  // Users
  // ==========================================

  async findUserById(id: number): Promise<User | undefined> {
    const user = this.users.find((u) => u.id === id);
    return user ? { ...user } : undefined;
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const normalized = email.toLowerCase();
    const user = this.users.find((u) => u.email.toLowerCase() === normalized);
    return user ? { ...user } : undefined;
  }

  async createUser(data: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    const user: User = {
      ...data,
      id: this.users.length + 100,
      createdAt: new Date(),
    };
    this.users.push(user);
    return { ...user };
  }

  async getUsers(): Promise<User[]> {
    return this.users.map((u) => ({ ...u }));
  }

  // ==========================================
  // Categories
  // ==========================================

  async findCategoryById(id: number): Promise<Category | undefined> {
    const category = this.categories.find((c) => c.id === id);
    return category ? { ...category } : undefined;
  }

  async findCategoryByName(name: string): Promise<Category | undefined> {
    const normalized = name.toLowerCase();
    const category = this.categories.find(
      (c) => c.name.toLowerCase() === normalized,
    );
    return category ? { ...category } : undefined;
  }

  async createCategory(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Category> {
    const now = new Date();
    const category: Category = {
      ...data,
      id: this.categories.length + 200,
      createdAt: now,
      updatedAt: now,
    };
    this.categories.push(category);
    return { ...category };
  }

  async updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Promise<Category | undefined> {
    const category = this.categories.find((c) => c.id === id);
    if (!category) return undefined;
    Object.assign(category, updates, { updatedAt: new Date() });
    return { ...category };
  }

  async getCategories(): Promise<Category[]> {
    return this.categories.map((c) => ({ ...c }));
  }

  // ==========================================
  // Requests
  // ==========================================

  async findRequestById(id: number): Promise<ServiceRequest | undefined> {
    const request = this.requests.find((r) => r.id === id);
    return request ? { ...request } : undefined;
  }

  async createRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ServiceRequest> {
    const now = new Date();
    const request: ServiceRequest = {
      ...data,
      id: this.requests.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    this.requests.push(request);
    return { ...request };
  }

  async updateRequest(
    id: number,
    updates: Partial<ServiceRequest>,
  ): Promise<ServiceRequest | undefined> {
    const request = this.requests.find((r) => r.id === id);
    if (!request) return undefined;
    Object.assign(request, updates, { updatedAt: new Date() });
    return { ...request };
  }

  async getRequests(): Promise<ServiceRequest[]> {
    return this.requests.map((r) => ({ ...r }));
  }

  async countActiveRequestsByRequester(requesterId: number): Promise<number> {
    return this.requests.filter(
      (r) =>
        r.requesterId === requesterId &&
        r.status !== RequestStatus.CLOSED &&
        r.status !== RequestStatus.CANCELLED,
    ).length;
  }

  async countActiveJobsByTechnician(technicianId: number): Promise<number> {
    return this.requests.filter(
      (r) =>
        r.assignedTechnicianId === technicianId &&
        (r.status === RequestStatus.ASSIGNED ||
          r.status === RequestStatus.IN_PROGRESS),
    ).length;
  }

  async queryRequests(
    filters: RequestQueryFilters,
  ): Promise<{ items: ServiceRequest[]; total: number }> {
    let list = [...this.requests];

    if (filters.requesterId !== undefined) {
      list = list.filter((r) => r.requesterId === filters.requesterId);
    }
    if (filters.assignedTechnicianId !== undefined) {
      list = list.filter(
        (r) => r.assignedTechnicianId === filters.assignedTechnicianId,
      );
    }
    if (filters.search) {
      const lower = filters.search.toLowerCase();
      list = list.filter((r) => r.title.toLowerCase().includes(lower));
    }
    if (filters.categoryId !== undefined) {
      list = list.filter((r) => r.categoryId === filters.categoryId);
    }
    if (filters.status) {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters.priority) {
      list = list.filter((r) => r.priority === filters.priority);
    }

    list.sort((a, b) => b.id - a.id);
    const total = list.length;
    const start = (filters.page - 1) * filters.limit;
    const items = list.slice(start, start + filters.limit).map((r) => ({ ...r }));

    return { items, total };
  }

  // ==========================================
  // StatusHistory
  // ==========================================

  async createStatusHistory(
    entry: Omit<StatusHistory, 'id'>,
  ): Promise<StatusHistory> {
    const history: StatusHistory = {
      ...entry,
      id: this.statusHistories.length + 1,
      timestamp: entry.timestamp ?? new Date(),
    };
    this.statusHistories.push(history);
    return { ...history };
  }

  async getStatusHistoryByRequestId(
    requestId: number,
  ): Promise<StatusHistory[]> {
    return this.statusHistories
      .filter((h) => h.requestId === requestId)
      .map((h) => ({ ...h }));
  }

  // ==========================================
  // Feedback
  // ==========================================

  async createFeedback(
    data: Omit<Feedback, 'id' | 'createdAt'>,
  ): Promise<Feedback> {
    const feedback: Feedback = {
      ...data,
      id: this.feedbacks.length + 1,
      createdAt: new Date(),
    };
    this.feedbacks.push(feedback);
    return { ...feedback };
  }

  async findFeedbackByRequestId(
    requestId: number,
  ): Promise<Feedback | undefined> {
    const feedback = this.feedbacks.find((f) => f.requestId === requestId);
    return feedback ? { ...feedback } : undefined;
  }

  async getFeedbacks(): Promise<Feedback[]> {
    return this.feedbacks.map((f) => ({ ...f }));
  }

  // ==========================================
  // Transactions & Reset
  // ==========================================

  async runInTransaction<T>(
    work: (txStore: IFixFlowStore) => Promise<T>,
  ): Promise<T> {
    return work(this);
  }

  async reset(): Promise<void> {
    this.users = [];
    this.categories = [];
    this.requests = [];
    this.statusHistories = [];
    this.feedbacks = [];
  }
}
