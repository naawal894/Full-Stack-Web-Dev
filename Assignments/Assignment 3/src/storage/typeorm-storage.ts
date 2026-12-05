import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Not } from 'typeorm';
import { RequestStatus, Role } from '../common/constants';
import {
  Category,
  Feedback,
  ServiceRequest,
  StatusHistory,
  User,
} from '../common/interfaces/entities';
import {
  IFixFlowStore,
  RequestQueryFilters,
} from '../common/interfaces/storage.interface';
import { CategoryEntity } from '../categories/entities/category.entity';
import { UserEntity } from '../users/entities/user.entity';
import { ServiceRequestEntity } from '../requests/entities/service-request.entity';
import { StatusHistoryEntity } from '../requests/entities/status-history.entity';
import { FeedbackEntity } from '../requests/entities/feedback.entity';

@Injectable()
export class TypeOrmStorage implements IFixFlowStore {
  private txManager?: EntityManager;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  private static forTransaction(
    dataSource: DataSource,
    txManager: EntityManager,
  ): TypeOrmStorage {
    const store = new TypeOrmStorage(dataSource);
    store.txManager = txManager;
    return store;
  }

  private get em(): EntityManager {
    return this.txManager ?? this.dataSource.manager;
  }

  private mapUser(entity: UserEntity): User {
    const base: User = {
      id: entity.id,
      fullName: entity.fullName,
      email: entity.email,
      passwordHash: entity.passwordHash,
      role: entity.role,
      createdAt: entity.createdAt,
    };

    if (entity.supportedCategories) {
      if (
        entity.supportedCategories.length > 0 ||
        entity.role === Role.TECHNICIAN
      ) {
        base.supportedCategoryIds = entity.supportedCategories.map((c) => c.id);
      }
    } else if (entity.role === Role.TECHNICIAN) {
      base.supportedCategoryIds = [];
    }

    return base;
  }

  private mapCategory(entity: CategoryEntity): Category {
    return {
      id: entity.id,
      name: entity.name,
      description: entity.description,
      active: entity.active,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  private mapRequest(entity: ServiceRequestEntity): ServiceRequest {
    return {
      id: entity.id,
      title: entity.title,
      description: entity.description,
      categoryId: entity.categoryId,
      building: entity.building,
      room: entity.room,
      priority: entity.priority,
      status: entity.status,
      requesterId: entity.requesterId,
      assignedTechnicianId: entity.assignedTechnicianId,
      resolutionNote: entity.resolutionNote,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  private mapStatusHistory(entity: StatusHistoryEntity): StatusHistory {
    return {
      id: entity.id,
      requestId: entity.requestId,
      oldStatus: entity.oldStatus,
      newStatus: entity.newStatus,
      actorId: entity.actorId,
      note: entity.note,
      timestamp: entity.timestamp,
    };
  }

  private mapFeedback(entity: FeedbackEntity): Feedback {
    return {
      id: entity.id,
      requestId: entity.requestId,
      requesterId: entity.requesterId,
      technicianId: entity.technicianId,
      rating: entity.rating,
      comment: entity.comment,
      createdAt: entity.createdAt,
    };
  }

  // ==========================================
  // User Operations
  // ==========================================

  async findUserById(id: number, lock = false): Promise<User | undefined> {
    if (lock) {
      const locked = await this.em.findOne(UserEntity, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!locked) return undefined;
    }

    const entity = await this.em.findOne(UserEntity, {
      where: { id },
      relations: ['supportedCategories'],
    });
    return entity ? this.mapUser(entity) : undefined;
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const normalized = email.trim().toLowerCase();
    const entity = await this.em.findOne(UserEntity, {
      where: { email: normalized },
      relations: ['supportedCategories'],
    });
    return entity ? this.mapUser(entity) : undefined;
  }

  async createUser(data: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    let supportedCategories: CategoryEntity[] | undefined;
    if (data.supportedCategoryIds && data.supportedCategoryIds.length > 0) {
      supportedCategories = await this.em.findBy(CategoryEntity, {
        id: In(data.supportedCategoryIds),
      });
    }

    const entity = this.em.create(UserEntity, {
      fullName: data.fullName,
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
      role: data.role,
      ...(supportedCategories ? { supportedCategories } : {}),
    });

    const saved = await this.em.save(UserEntity, entity);
    return this.mapUser(saved);
  }

  async getUsers(): Promise<User[]> {
    const entities = await this.em.find(UserEntity, {
      relations: ['supportedCategories'],
      order: { id: 'ASC' },
    });
    return entities.map((u) => this.mapUser(u));
  }

  // ==========================================
  // Category Operations
  // ==========================================

  async findCategoryById(id: number): Promise<Category | undefined> {
    const entity = await this.em.findOne(CategoryEntity, { where: { id } });
    return entity ? this.mapCategory(entity) : undefined;
  }

  async findCategoryByName(name: string): Promise<Category | undefined> {
    const entity = await this.em
      .createQueryBuilder(CategoryEntity, 'category')
      .where('LOWER(category.name) = LOWER(:name)', { name: name.trim() })
      .getOne();
    return entity ? this.mapCategory(entity) : undefined;
  }

  async createCategory(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Category> {
    const entity = this.em.create(CategoryEntity, {
      name: data.name,
      description: data.description,
      active: data.active,
    });
    const saved = await this.em.save(CategoryEntity, entity);
    return this.mapCategory(saved);
  }

  async updateCategory(
    id: number,
    updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>,
  ): Promise<Category | undefined> {
    const existing = await this.em.findOne(CategoryEntity, { where: { id } });
    if (!existing) return undefined;

    this.em.merge(CategoryEntity, existing, updates);
    const saved = await this.em.save(CategoryEntity, existing);
    return this.mapCategory(saved);
  }

  async getCategories(): Promise<Category[]> {
    const entities = await this.em.find(CategoryEntity, {
      order: { id: 'ASC' },
    });
    return entities.map((c) => this.mapCategory(c));
  }

  // ==========================================
  // Service Request Operations
  // ==========================================

  async findRequestById(
    id: number,
    lock = false,
  ): Promise<ServiceRequest | undefined> {
    const entity = await this.em.findOne(ServiceRequestEntity, {
      where: { id },
      ...(lock ? { lock: { mode: 'pessimistic_write' } } : {}),
    });
    return entity ? this.mapRequest(entity) : undefined;
  }

  async createRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ServiceRequest> {
    const entity = this.em.create(ServiceRequestEntity, {
      title: data.title,
      description: data.description,
      categoryId: data.categoryId,
      building: data.building,
      room: data.room,
      priority: data.priority,
      status: data.status,
      requesterId: data.requesterId,
      assignedTechnicianId: data.assignedTechnicianId,
      resolutionNote: data.resolutionNote,
    });
    const saved = await this.em.save(ServiceRequestEntity, entity);
    return this.mapRequest(saved);
  }

  async updateRequest(
    id: number,
    updates: Partial<ServiceRequest>,
  ): Promise<ServiceRequest | undefined> {
    const existing = await this.em.findOne(ServiceRequestEntity, {
      where: { id },
    });
    if (!existing) return undefined;

    this.em.merge(ServiceRequestEntity, existing, updates);
    const saved = await this.em.save(ServiceRequestEntity, existing);
    return this.mapRequest(saved);
  }

  async getRequests(): Promise<ServiceRequest[]> {
    const entities = await this.em.find(ServiceRequestEntity, {
      order: { id: 'ASC' },
    });
    return entities.map((r) => this.mapRequest(r));
  }

  async countActiveRequestsByRequester(requesterId: number): Promise<number> {
    return this.em.count(ServiceRequestEntity, {
      where: {
        requesterId,
        status: Not(In([RequestStatus.CLOSED, RequestStatus.CANCELLED])),
      },
    });
  }

  async countActiveJobsByTechnician(technicianId: number): Promise<number> {
    return this.em.count(ServiceRequestEntity, {
      where: {
        assignedTechnicianId: technicianId,
        status: In([RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS]),
      },
    });
  }

  async queryRequests(
    filters: RequestQueryFilters,
  ): Promise<{ items: ServiceRequest[]; total: number }> {
    const qb = this.em.createQueryBuilder(ServiceRequestEntity, 'req');

    if (filters.requesterId !== undefined) {
      qb.andWhere('req.requesterId = :requesterId', {
        requesterId: filters.requesterId,
      });
    }

    if (filters.assignedTechnicianId !== undefined) {
      qb.andWhere('req.assignedTechnicianId = :assignedTechnicianId', {
        assignedTechnicianId: filters.assignedTechnicianId,
      });
    }

    if (filters.search) {
      qb.andWhere('req.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    if (filters.categoryId !== undefined) {
      qb.andWhere('req.categoryId = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    if (filters.status) {
      qb.andWhere('req.status = :status', { status: filters.status });
    }

    if (filters.priority) {
      qb.andWhere('req.priority = :priority', { priority: filters.priority });
    }

    qb.orderBy('req.id', 'DESC')
      .skip((filters.page - 1) * filters.limit)
      .take(filters.limit);

    const [entities, total] = await qb.getManyAndCount();
    return {
      items: entities.map((e) => this.mapRequest(e)),
      total,
    };
  }

  // ==========================================
  // Status History Operations
  // ==========================================

  async createStatusHistory(
    entry: Omit<StatusHistory, 'id'>,
  ): Promise<StatusHistory> {
    const entity = this.em.create(StatusHistoryEntity, {
      requestId: entry.requestId,
      oldStatus: entry.oldStatus,
      newStatus: entry.newStatus,
      actorId: entry.actorId,
      note: entry.note,
      timestamp: entry.timestamp ?? new Date(),
    });
    const saved = await this.em.save(StatusHistoryEntity, entity);
    return this.mapStatusHistory(saved);
  }

  async getStatusHistoryByRequestId(
    requestId: number,
  ): Promise<StatusHistory[]> {
    const entities = await this.em.find(StatusHistoryEntity, {
      where: { requestId },
      order: { timestamp: 'ASC', id: 'ASC' },
    });
    return entities.map((h) => this.mapStatusHistory(h));
  }

  // ==========================================
  // Feedback Operations
  // ==========================================

  async createFeedback(
    data: Omit<Feedback, 'id' | 'createdAt'>,
  ): Promise<Feedback> {
    const entity = this.em.create(FeedbackEntity, {
      requestId: data.requestId,
      requesterId: data.requesterId,
      technicianId: data.technicianId,
      rating: data.rating,
      comment: data.comment,
    });
    const saved = await this.em.save(FeedbackEntity, entity);
    return this.mapFeedback(saved);
  }

  async findFeedbackByRequestId(
    requestId: number,
  ): Promise<Feedback | undefined> {
    const entity = await this.em.findOne(FeedbackEntity, {
      where: { requestId },
    });
    return entity ? this.mapFeedback(entity) : undefined;
  }

  async getFeedbacks(): Promise<Feedback[]> {
    const entities = await this.em.find(FeedbackEntity, {
      order: { id: 'ASC' },
    });
    return entities.map((f) => this.mapFeedback(f));
  }

  // ==========================================
  // Transactions & Reset
  // ==========================================

  async runInTransaction<T>(
    work: (txStore: IFixFlowStore) => Promise<T>,
  ): Promise<T> {
    if (this.txManager) {
      return work(this);
    }

    return this.dataSource.transaction(async (txManager) => {
      const txStore = TypeOrmStorage.forTransaction(this.dataSource, txManager);
      return work(txStore);
    });
  }

  async reset(): Promise<void> {
    await this.em.query('CALL reset_fixflow_data()');
  }
}
