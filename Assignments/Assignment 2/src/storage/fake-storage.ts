import { Injectable } from '@nestjs/common';
import { Role, Priority, RequestStatus } from '../common/constants';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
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

  findUserById(id: number): User | undefined {
    const user = this.users.find((u) => u.id === id);
    return user ? { ...user } : undefined;
  }

  findUserByEmail(email: string): User | undefined {
    const normalized = email.toLowerCase();
    const user = this.users.find((u) => u.email.toLowerCase() === normalized);
    return user ? { ...user } : undefined;
  }

  createUser(data: Omit<User, 'id' | 'createdAt'>): User {
    const user: User = {
      ...data,
      id: this.users.length + 100,
      createdAt: new Date(),
    };
    this.users.push(user);
    return { ...user };
  }

  getUsers(): User[] {
    return this.users.map((u) => ({ ...u }));
  }

  // ==========================================
  // Categories
  // ==========================================

  findCategoryById(id: number): Category | undefined {
    const category = this.categories.find((c) => c.id === id);
    return category ? { ...category } : undefined;
  }

  findCategoryByName(name: string): Category | undefined {
    const normalized = name.toLowerCase();
    const category = this.categories.find(
      (c) => c.name.toLowerCase() === normalized,
    );
    return category ? { ...category } : undefined;
  }

  createCategory(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Category {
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

  updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Category | undefined {
    const category = this.categories.find((c) => c.id === id);
    if (!category) return undefined;
    Object.assign(category, updates, { updatedAt: new Date() });
    return { ...category };
  }

  getCategories(): Category[] {
    return this.categories.map((c) => ({ ...c }));
  }

  // ==========================================
  // Requests
  // ==========================================

  findRequestById(id: number): ServiceRequest | undefined {
    const request = this.requests.find((r) => r.id === id);
    return request ? { ...request } : undefined;
  }

  createRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): ServiceRequest {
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

  updateRequest(
    id: number,
    updates: Partial<ServiceRequest>,
  ): ServiceRequest | undefined {
    const request = this.requests.find((r) => r.id === id);
    if (!request) return undefined;
    Object.assign(request, updates, { updatedAt: new Date() });
    return { ...request };
  }

  getRequests(): ServiceRequest[] {
    return this.requests.map((r) => ({ ...r }));
  }

  // ==========================================
  // StatusHistory
  // ==========================================

  createStatusHistory(entry: Omit<StatusHistory, 'id'>): StatusHistory {
    const history: StatusHistory = {
      ...entry,
      id: this.statusHistories.length + 1,
      timestamp: entry.timestamp ?? new Date(),
    };
    this.statusHistories.push(history);
    return { ...history };
  }

  getStatusHistoryByRequestId(requestId: number): StatusHistory[] {
    return this.statusHistories
      .filter((h) => h.requestId === requestId)
      .map((h) => ({ ...h }));
  }

  // ==========================================
  // Feedback
  // ==========================================

  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Feedback {
    const feedback: Feedback = {
      ...data,
      id: this.feedbacks.length + 1,
      createdAt: new Date(),
    };
    this.feedbacks.push(feedback);
    return { ...feedback };
  }

  findFeedbackByRequestId(requestId: number): Feedback | undefined {
    const feedback = this.feedbacks.find((f) => f.requestId === requestId);
    return feedback ? { ...feedback } : undefined;
  }

  getFeedbacks(): Feedback[] {
    return this.feedbacks.map((f) => ({ ...f }));
  }

  // ==========================================
  // Reset
  // ==========================================

  reset(): void {
    this.users = [];
    this.categories = [];
    this.requests = [];
    this.statusHistories = [];
    this.feedbacks = [];
  }
}
