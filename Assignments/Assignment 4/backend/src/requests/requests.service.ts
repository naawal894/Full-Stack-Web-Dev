import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FIXFLOW_STORE,
  RequestStatus,
  Role,
} from '../common/constants';
import {
  Feedback,
  ServiceRequest,
  StatusHistory,
} from '../common/interfaces/entities';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
import { AssignRequestDto } from './dto/assign-request.dto';
import { CreateRequestDto } from './dto/create-request.dto';
import { FeedbackDto } from './dto/feedback.dto';
import { QueryRequestsDto } from './dto/query-requests.dto';
import { ReopenRequestDto } from './dto/reopen-request.dto';
import { ResolveRequestDto } from './dto/resolve-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';

@Injectable()
export class RequestsService {
  constructor(
    @Inject(FIXFLOW_STORE)
    private readonly store: IFixFlowStore,
  ) {}

  async addHistory(
    requestId: number,
    oldStatus: RequestStatus | null,
    newStatus: RequestStatus,
    actorId: number,
    note: string | null = null,
    store: IFixFlowStore = this.store,
  ): Promise<StatusHistory> {
    return store.createStatusHistory({
      requestId,
      oldStatus,
      newStatus,
      actorId,
      note: note ?? null,
      timestamp: new Date(),
    });
  }

  async create(
    userId: number,
    dto: CreateRequestDto,
  ): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      // Lock requester row to serialize concurrent creations per user
      await tx.findUserById(userId, true);

      // Validate category exists and is active
      const category = await tx.findCategoryById(dto.categoryId);
      if (!category || !category.active) {
        throw new BadRequestException('Category does not exist or is inactive');
      }

      // Count user's active requests (status not CLOSED/CANCELLED) — max 5
      const activeCount = await tx.countActiveRequestsByRequester(userId);
      if (activeCount >= 5) {
        throw new ConflictException(
          'User already has maximum active requests (5)',
        );
      }

      const newRequest = await tx.createRequest({
        title: dto.title,
        description: dto.description,
        categoryId: dto.categoryId,
        building: dto.building,
        room: dto.room,
        priority: dto.priority,
        status: RequestStatus.OPEN,
        requesterId: userId,
        assignedTechnicianId: null,
        resolutionNote: null,
      });

      await this.addHistory(
        newRequest.id,
        null,
        RequestStatus.OPEN,
        userId,
        'Request created',
        tx,
      );

      return newRequest;
    });
  }

  async findAll(
    userId: number,
    userRole: Role,
    query?: QueryRequestsDto,
  ): Promise<{
    items: ServiceRequest[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    let requesterId: number | undefined;
    let assignedTechnicianId: number | undefined;

    if (userRole === Role.REQUESTER) {
      requesterId = userId;
    } else if (userRole === Role.TECHNICIAN) {
      assignedTechnicianId = userId;
    } else if (userRole !== Role.DISPATCHER) {
      throw new ForbiddenException('Access denied');
    }

    const page = query?.page ? Number(query.page) : 1;
    const limit = query?.limit ? Number(query.limit) : 10;

    const { items, total } = await this.store.queryRequests({
      requesterId,
      assignedTechnicianId,
      search: query?.search,
      categoryId:
        query?.categoryId !== undefined && query?.categoryId !== null
          ? Number(query.categoryId)
          : undefined,
      status: query?.status,
      priority: query?.priority,
      page,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 0;

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async findOne(
    id: number,
    userId: number,
    userRole: Role,
  ): Promise<
    ServiceRequest & {
      assignedTechnician: { id: number; fullName: string; email: string } | null;
      history: StatusHistory[];
      feedbackSubmitted: boolean;
    }
  > {
    const request = await this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    if (userRole === Role.REQUESTER && request.requesterId !== userId) {
      throw new ForbiddenException('Access denied to this request');
    }

    if (
      userRole === Role.TECHNICIAN &&
      request.assignedTechnicianId !== userId
    ) {
      throw new ForbiddenException('Access denied to this request');
    }

    if (
      userRole !== Role.DISPATCHER &&
      userRole !== Role.REQUESTER &&
      userRole !== Role.TECHNICIAN
    ) {
      throw new ForbiddenException('Access denied');
    }

    const history = await this.store.getStatusHistoryByRequestId(id);
    const feedback = await this.store.findFeedbackByRequestId(id);
    history.sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return timeA === timeB ? a.id - b.id : timeA - timeB;
    });

    let assignedTechnician: {
      id: number;
      fullName: string;
      email: string;
    } | null = null;

    if (request.assignedTechnicianId) {
      const tech = await this.store.findUserById(request.assignedTechnicianId);
      if (tech) {
        assignedTechnician = {
          id: tech.id,
          fullName: tech.fullName,
          email: tech.email,
        };
      }
    }

    return {
      ...request,
      assignedTechnician,
      history,
      feedbackSubmitted: Boolean(feedback),
    };
  }

  async update(
    id: number,
    userId: number,
    dto: UpdateRequestDto,
  ): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.requesterId !== userId) {
        throw new ForbiddenException(
          'Only the requester can edit this request',
        );
      }

      if (request.status !== RequestStatus.OPEN) {
        throw new ConflictException('Can only edit OPEN requests');
      }

      const allowedKeys = [
        'title',
        'description',
        'categoryId',
        'building',
        'room',
        'priority',
      ] as const;

      const updates: Partial<
        Pick<ServiceRequest, (typeof allowedKeys)[number]>
      > = {};
      for (const key of allowedKeys) {
        if (dto && dto[key] !== undefined) {
          (updates as any)[key] = dto[key];
        }
      }

      if (Object.keys(updates).length === 0) {
        throw new BadRequestException('Update payload cannot be empty');
      }

      if (updates.categoryId !== undefined) {
        const category = await tx.findCategoryById(updates.categoryId);
        if (!category || !category.active) {
          throw new BadRequestException(
            'Category does not exist or is inactive',
          );
        }
      }

      const updated = await tx.updateRequest(id, updates);
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      return updated;
    });
  }

  async cancel(id: number, userId: number): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.requesterId !== userId) {
        throw new ForbiddenException(
          'Only the requester can cancel this request',
        );
      }

      if (request.status !== RequestStatus.OPEN) {
        throw new ConflictException('Can only cancel OPEN requests');
      }

      const updated = await tx.updateRequest(id, {
        status: RequestStatus.CANCELLED,
      });
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      await this.addHistory(
        id,
        RequestStatus.OPEN,
        RequestStatus.CANCELLED,
        userId,
        'Request cancelled by requester',
        tx,
      );

      return updated;
    });
  }

  async assign(
    id: number,
    dto: AssignRequestDto,
    dispatcherId: number,
  ): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.status !== RequestStatus.OPEN) {
        throw new ConflictException('Can only assign OPEN requests');
      }

      // Lock technician row to serialize concurrent assignments to the same technician
      const technician = await tx.findUserById(dto.technicianId, true);
      if (!technician) {
        throw new NotFoundException('Technician not found');
      }

      if (technician.role !== Role.TECHNICIAN) {
        throw new BadRequestException('User is not a technician');
      }

      if (
        !technician.supportedCategoryIds ||
        !technician.supportedCategoryIds.includes(request.categoryId)
      ) {
        throw new BadRequestException(
          'Technician does not support this category',
        );
      }

      const techActiveCount = await tx.countActiveJobsByTechnician(
        dto.technicianId,
      );
      if (techActiveCount >= 3) {
        throw new ConflictException('Technician already has 3 active jobs');
      }

      const updated = await tx.updateRequest(id, {
        status: RequestStatus.ASSIGNED,
        assignedTechnicianId: dto.technicianId,
      });
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      await this.addHistory(
        id,
        RequestStatus.OPEN,
        RequestStatus.ASSIGNED,
        dispatcherId,
        `Assigned to technician ${technician.id}`,
        tx,
      );

      return updated;
    });
  }

  async start(id: number, userId: number): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.assignedTechnicianId !== userId) {
        throw new ForbiddenException('Not assigned to this technician');
      }

      if (request.status !== RequestStatus.ASSIGNED) {
        throw new ConflictException('Can only start ASSIGNED requests');
      }

      const updated = await tx.updateRequest(id, {
        status: RequestStatus.IN_PROGRESS,
      });
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      await this.addHistory(
        id,
        RequestStatus.ASSIGNED,
        RequestStatus.IN_PROGRESS,
        userId,
        'Work started',
        tx,
      );

      return updated;
    });
  }

  async resolve(
    id: number,
    userId: number,
    dto: ResolveRequestDto,
  ): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.assignedTechnicianId !== userId) {
        throw new ForbiddenException('Not assigned to this technician');
      }

      if (request.status !== RequestStatus.IN_PROGRESS) {
        throw new ConflictException('Can only resolve IN_PROGRESS requests');
      }

      const updated = await tx.updateRequest(id, {
        status: RequestStatus.RESOLVED,
        resolutionNote: dto.resolutionNote,
      });
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      await this.addHistory(
        id,
        RequestStatus.IN_PROGRESS,
        RequestStatus.RESOLVED,
        userId,
        dto.resolutionNote,
        tx,
      );

      return updated;
    });
  }

  async close(id: number, userId: number): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.requesterId !== userId) {
        throw new ForbiddenException(
          'Only the requester can close this request',
        );
      }

      if (request.status !== RequestStatus.RESOLVED) {
        throw new ConflictException('Can only close RESOLVED requests');
      }

      const updated = await tx.updateRequest(id, {
        status: RequestStatus.CLOSED,
      });
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      await this.addHistory(
        id,
        RequestStatus.RESOLVED,
        RequestStatus.CLOSED,
        userId,
        'Request confirmed and closed by requester',
        tx,
      );

      return updated;
    });
  }

  async reopen(
    id: number,
    userId: number,
    dto: ReopenRequestDto,
  ): Promise<ServiceRequest> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.requesterId !== userId) {
        throw new ForbiddenException(
          'Only the requester can reopen this request',
        );
      }

      if (request.status !== RequestStatus.RESOLVED) {
        throw new ConflictException('Can only reopen RESOLVED requests');
      }

      await tx.findUserById(userId, true);
      const activeCount = await tx.countActiveRequestsByRequester(userId);
      if (activeCount >= 5) {
        throw new ConflictException(
          'User already has maximum active requests (5)',
        );
      }

      const updated = await tx.updateRequest(id, {
        status: RequestStatus.OPEN,
        assignedTechnicianId: null,
        resolutionNote: null,
      });
      if (!updated) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      await this.addHistory(
        id,
        RequestStatus.RESOLVED,
        RequestStatus.OPEN,
        userId,
        dto.reason,
        tx,
      );

      return updated;
    });
  }

  async submitFeedback(
    id: number,
    userId: number,
    dto: FeedbackDto,
  ): Promise<Feedback> {
    return this.store.runInTransaction(async (tx) => {
      const request = await tx.findRequestById(id, true);
      if (!request) {
        throw new NotFoundException(`Request with ID ${id} not found`);
      }

      if (request.requesterId !== userId) {
        throw new ForbiddenException(
          'Only the requester can submit feedback',
        );
      }

      if (request.status !== RequestStatus.CLOSED) {
        throw new ConflictException(
          'Can only submit feedback for closed requests',
        );
      }

      const existingFeedback = await tx.findFeedbackByRequestId(id);
      if (existingFeedback) {
        throw new ConflictException('Feedback already submitted');
      }

      if (!request.assignedTechnicianId) {
        throw new BadRequestException(
          'No technician was assigned to this request',
        );
      }

      return tx.createFeedback({
        requestId: id,
        requesterId: userId,
        technicianId: request.assignedTechnicianId,
        rating: dto.rating,
        comment: dto.comment ? dto.comment.trim() : null,
      });
    });
  }
}
