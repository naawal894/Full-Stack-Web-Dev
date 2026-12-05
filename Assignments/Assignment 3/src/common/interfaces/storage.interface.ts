import { Priority, RequestStatus } from '../constants';
import {
  User,
  Category,
  ServiceRequest,
  StatusHistory,
  Feedback,
} from './entities';

export interface RequestQueryFilters {
  requesterId?: number;
  assignedTechnicianId?: number;
  search?: string;
  categoryId?: number;
  status?: RequestStatus;
  priority?: Priority;
  page: number;
  limit: number;
}

export interface IFixFlowStore {
  // Users
  findUserById(id: number, lock?: boolean): Promise<User | undefined>;
  findUserByEmail(email: string): Promise<User | undefined>;
  createUser(data: Omit<User, 'id' | 'createdAt'>): Promise<User>;
  getUsers(): Promise<User[]>;

  // Categories
  findCategoryById(id: number): Promise<Category | undefined>;
  findCategoryByName(name: string): Promise<Category | undefined>;
  createCategory(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Category>;
  updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Promise<Category | undefined>;
  getCategories(): Promise<Category[]>;

  // Requests
  findRequestById(
    id: number,
    lock?: boolean,
  ): Promise<ServiceRequest | undefined>;
  createRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ServiceRequest>;
  updateRequest(
    id: number,
    updates: Partial<ServiceRequest>,
  ): Promise<ServiceRequest | undefined>;
  getRequests(): Promise<ServiceRequest[]>;
  countActiveRequestsByRequester(requesterId: number): Promise<number>;
  countActiveJobsByTechnician(technicianId: number): Promise<number>;
  queryRequests(
    filters: RequestQueryFilters,
  ): Promise<{ items: ServiceRequest[]; total: number }>;

  // StatusHistory
  createStatusHistory(entry: Omit<StatusHistory, 'id'>): Promise<StatusHistory>;
  getStatusHistoryByRequestId(requestId: number): Promise<StatusHistory[]>;

  // Feedback
  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Promise<Feedback>;
  findFeedbackByRequestId(requestId: number): Promise<Feedback | undefined>;
  getFeedbacks(): Promise<Feedback[]>;

  // Transactions & Reset
  runInTransaction<T>(
    work: (txStore: IFixFlowStore) => Promise<T>,
  ): Promise<T>;
  reset(): Promise<void>;
}
