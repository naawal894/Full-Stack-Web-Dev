import { Role, Priority, RequestStatus } from '../constants';
import {
  User,
  Category,
  ServiceRequest,
  StatusHistory,
  Feedback,
} from './entities';

export interface IFixFlowStore {
  // Users
  findUserById(id: number): User | undefined;
  findUserByEmail(email: string): User | undefined;
  createUser(data: Omit<User, 'id' | 'createdAt'>): User;
  getUsers(): User[];

  // Categories
  findCategoryById(id: number): Category | undefined;
  findCategoryByName(name: string): Category | undefined;
  createCategory(data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Category;
  updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Category | undefined;
  getCategories(): Category[];

  // Requests
  findRequestById(id: number): ServiceRequest | undefined;
  createRequest(data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>): ServiceRequest;
  updateRequest(id: number, updates: Partial<ServiceRequest>): ServiceRequest | undefined;
  getRequests(): ServiceRequest[];

  // StatusHistory
  createStatusHistory(entry: Omit<StatusHistory, 'id'>): StatusHistory;
  getStatusHistoryByRequestId(requestId: number): StatusHistory[];

  // Feedback
  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Feedback;
  findFeedbackByRequestId(requestId: number): Feedback | undefined;
  getFeedbacks(): Feedback[];

  // Reset
  reset(): void;
}
