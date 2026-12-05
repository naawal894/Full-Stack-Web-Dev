import { Injectable } from '@nestjs/common';
import { RequestStatus } from '../common/constants';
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
export class InMemoryStorage implements IFixFlowStore {
  private users = new Map<number, User>();
  private categories = new Map<number, Category>();
  private requests = new Map<number, ServiceRequest>();
  private statusHistories = new Map<number, StatusHistory>();
  private feedbacks = new Map<number, Feedback>();

  private userIdCounter = 1;
  private categoryIdCounter = 1;
  private requestIdCounter = 1;
  private statusHistoryIdCounter = 1;
  private feedbackIdCounter = 1;

  // ==========================================
  // User Operations
  // ==========================================

  async findUserById(id: number): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    return {
      ...user,
      ...(user.supportedCategoryIds
        ? { supportedCategoryIds: [...user.supportedCategoryIds] }
        : {}),
    };
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const normalized = email.toLowerCase();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return {
          ...user,
          ...(user.supportedCategoryIds
            ? { supportedCategoryIds: [...user.supportedCategoryIds] }
            : {}),
        };
      }
    }
    return undefined;
  }

  async createUser(data: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    const user: User = {
      ...data,
      id: this.userIdCounter++,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return {
      ...user,
      ...(user.supportedCategoryIds
        ? { supportedCategoryIds: [...user.supportedCategoryIds] }
        : {}),
    };
  }

  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values()).map((user) => ({
      ...user,
      ...(user.supportedCategoryIds
        ? { supportedCategoryIds: [...user.supportedCategoryIds] }
        : {}),
    }));
  }

  // ==========================================
  // Category Operations
  // ==========================================

  async findCategoryById(id: number): Promise<Category | undefined> {
    const category = this.categories.get(id);
    return category ? { ...category } : undefined;
  }

  async findCategoryByName(name: string): Promise<Category | undefined> {
    const normalized = name.toLowerCase();
    for (const category of this.categories.values()) {
      if (category.name.toLowerCase() === normalized) {
        return { ...category };
      }
    }
    return undefined;
  }

  async createCategory(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Category> {
    const now = new Date();
    const category: Category = {
      ...data,
      id: this.categoryIdCounter++,
      createdAt: now,
      updatedAt: now,
    };
    this.categories.set(category.id, category);
    return { ...category };
  }

  async updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Promise<Category | undefined> {
    const existing = this.categories.get(id);
    if (!existing) {
      return undefined;
    }
    const updated: Category = {
      ...existing,
      ...updates,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    };
    this.categories.set(id, updated);
    return { ...updated };
  }

  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values()).map((category) => ({
      ...category,
    }));
  }

  // ==========================================
  // Service Request Operations
  // ==========================================

  async findRequestById(id: number): Promise<ServiceRequest | undefined> {
    const request = this.requests.get(id);
    return request ? { ...request } : undefined;
  }

  async createRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ServiceRequest> {
    const now = new Date();
    const request: ServiceRequest = {
      ...data,
      id: this.requestIdCounter++,
      createdAt: now,
      updatedAt: now,
    };
    this.requests.set(request.id, request);
    return { ...request };
  }

  async updateRequest(
    id: number,
    updates: Partial<ServiceRequest>,
  ): Promise<ServiceRequest | undefined> {
    const existing = this.requests.get(id);
    if (!existing) {
      return undefined;
    }
    const updated: ServiceRequest = {
      ...existing,
      ...updates,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    };
    this.requests.set(id, updated);
    return { ...updated };
  }

  async getRequests(): Promise<ServiceRequest[]> {
    return Array.from(this.requests.values()).map((request) => ({
      ...request,
    }));
  }

  async countActiveRequestsByRequester(requesterId: number): Promise<number> {
    let count = 0;
    for (const r of this.requests.values()) {
      if (
        r.requesterId === requesterId &&
        r.status !== RequestStatus.CLOSED &&
        r.status !== RequestStatus.CANCELLED
      ) {
        count++;
      }
    }
    return count;
  }

  async countActiveJobsByTechnician(technicianId: number): Promise<number> {
    let count = 0;
    for (const r of this.requests.values()) {
      if (
        r.assignedTechnicianId === technicianId &&
        (r.status === RequestStatus.ASSIGNED ||
          r.status === RequestStatus.IN_PROGRESS)
      ) {
        count++;
      }
    }
    return count;
  }

  async queryRequests(
    filters: RequestQueryFilters,
  ): Promise<{ items: ServiceRequest[]; total: number }> {
    let list = Array.from(this.requests.values());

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
  // Status History Operations
  // ==========================================

  async createStatusHistory(
    entry: Omit<StatusHistory, 'id'>,
  ): Promise<StatusHistory> {
    const history: StatusHistory = {
      ...entry,
      id: this.statusHistoryIdCounter++,
      timestamp: entry.timestamp ?? new Date(),
    };
    this.statusHistories.set(history.id, history);
    return { ...history };
  }

  async getStatusHistoryByRequestId(
    requestId: number,
  ): Promise<StatusHistory[]> {
    const results: StatusHistory[] = [];
    for (const history of this.statusHistories.values()) {
      if (history.requestId === requestId) {
        results.push({ ...history });
      }
    }
    return results;
  }

  // ==========================================
  // Feedback Operations
  // ==========================================

  async createFeedback(
    data: Omit<Feedback, 'id' | 'createdAt'>,
  ): Promise<Feedback> {
    const feedback: Feedback = {
      ...data,
      id: this.feedbackIdCounter++,
      createdAt: new Date(),
    };
    this.feedbacks.set(feedback.id, feedback);
    return { ...feedback };
  }

  async findFeedbackByRequestId(
    requestId: number,
  ): Promise<Feedback | undefined> {
    for (const feedback of this.feedbacks.values()) {
      if (feedback.requestId === requestId) {
        return { ...feedback };
      }
    }
    return undefined;
  }

  async getFeedbacks(): Promise<Feedback[]> {
    return Array.from(this.feedbacks.values()).map((feedback) => ({
      ...feedback,
    }));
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
    this.users.clear();
    this.categories.clear();
    this.requests.clear();
    this.statusHistories.clear();
    this.feedbacks.clear();

    this.userIdCounter = 1;
    this.categoryIdCounter = 1;
    this.requestIdCounter = 1;
    this.statusHistoryIdCounter = 1;
    this.feedbackIdCounter = 1;
  }
}
