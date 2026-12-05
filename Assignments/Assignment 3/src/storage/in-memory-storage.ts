import { Injectable } from '@nestjs/common';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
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

  findUserById(id: number): User | undefined {
    const user = this.users.get(id);
    if (!user) return undefined;
    return {
      ...user,
      ...(user.supportedCategoryIds
        ? { supportedCategoryIds: [...user.supportedCategoryIds] }
        : {}),
    };
  }

  findUserByEmail(email: string): User | undefined {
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

  createUser(data: Omit<User, 'id' | 'createdAt'>): User {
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

  getUsers(): User[] {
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

  findCategoryById(id: number): Category | undefined {
    const category = this.categories.get(id);
    return category ? { ...category } : undefined;
  }

  findCategoryByName(name: string): Category | undefined {
    const normalized = name.toLowerCase();
    for (const category of this.categories.values()) {
      if (category.name.toLowerCase() === normalized) {
        return { ...category };
      }
    }
    return undefined;
  }

  createCategory(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Category {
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

  updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Category | undefined {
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

  getCategories(): Category[] {
    return Array.from(this.categories.values()).map((category) => ({
      ...category,
    }));
  }

  // ==========================================
  // Service Request Operations
  // ==========================================

  findRequestById(id: number): ServiceRequest | undefined {
    const request = this.requests.get(id);
    return request ? { ...request } : undefined;
  }

  createRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): ServiceRequest {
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

  updateRequest(
    id: number,
    updates: Partial<ServiceRequest>,
  ): ServiceRequest | undefined {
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

  getRequests(): ServiceRequest[] {
    return Array.from(this.requests.values()).map((request) => ({
      ...request,
    }));
  }

  // ==========================================
  // Status History Operations
  // ==========================================

  createStatusHistory(entry: Omit<StatusHistory, 'id'>): StatusHistory {
    const history: StatusHistory = {
      ...entry,
      id: this.statusHistoryIdCounter++,
      timestamp: entry.timestamp ?? new Date(),
    };
    this.statusHistories.set(history.id, history);
    return { ...history };
  }

  getStatusHistoryByRequestId(requestId: number): StatusHistory[] {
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

  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Feedback {
    const feedback: Feedback = {
      ...data,
      id: this.feedbackIdCounter++,
      createdAt: new Date(),
    };
    this.feedbacks.set(feedback.id, feedback);
    return { ...feedback };
  }

  findFeedbackByRequestId(requestId: number): Feedback | undefined {
    for (const feedback of this.feedbacks.values()) {
      if (feedback.requestId === requestId) {
        return { ...feedback };
      }
    }
    return undefined;
  }

  getFeedbacks(): Feedback[] {
    return Array.from(this.feedbacks.values()).map((feedback) => ({
      ...feedback,
    }));
  }

  // ==========================================
  // Reset
  // ==========================================

  reset(): void {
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
