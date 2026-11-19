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
  Priority,
  RequestStatus,
  Role,
} from '../common/constants';
import {
  Category,
  Feedback,
  ServiceRequest,
  StatusHistory,
  User,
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

  addHistory(
    requestId: number,
    oldStatus: RequestStatus | null,
    newStatus: RequestStatus,
    actorId: number,
    note: string | null = null,
  ): StatusHistory {
    return this.store.createStatusHistory({
      requestId,
      oldStatus,
      newStatus,
      actorId,
      note: note ?? null,
      timestamp: new Date(),
    });
  }

  create(userId: number, dto: CreateRequestDto): ServiceRequest {
    // Validate category exists and is active
    const category = this.store.findCategoryById(dto.categoryId);
    if (!category || !category.active) {
      throw new BadRequestException('Category does not exist or is inactive');
    }

    // Count user's active requests (status not CLOSED/CANCELLED) — max 5
    const activeRequests = this.store
      .getRequests()
      .filter(
        (r) =>
          r.requesterId === userId &&
          r.status !== RequestStatus.CLOSED &&
          r.status !== RequestStatus.CANCELLED,
      );

    if (activeRequests.length >= 5) {
      throw new ConflictException('User already has maximum active requests (5)');
    }

    // Create request with status OPEN, requesterId=userId, assignedTechnicianId=null, resolutionNote=null
    const newRequest = this.store.createRequest({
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

    // Create status history entry
    this.addHistory(
      newRequest.id,
      null,
      RequestStatus.OPEN,
      userId,
      'Request created',
    );

    return newRequest;
  }

  findAll(
    userId: number,
    userRole: Role,
    query?: QueryRequestsDto,
  ): {
    items: ServiceRequest[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } {
    let requests = this.store.getRequests();

    // Role-based scoping
    if (userRole === Role.REQUESTER) {
      requests = requests.filter((r) => r.requesterId === userId);
    } else if (userRole === Role.TECHNICIAN) {
      requests = requests.filter((r) => r.assignedTechnicianId === userId);
    } else if (userRole === Role.DISPATCHER) {
      // DISPATCHER sees all
    } else {
      throw new ForbiddenException('Access denied');
    }

    // Filters
    if (query?.search) {
      const searchLower = query.search.toLowerCase();
      requests = requests.filter((r) =>
        r.title.toLowerCase().includes(searchLower),
      );
    }

    if (query?.categoryId !== undefined && query?.categoryId !== null) {
      requests = requests.filter(
        (r) => r.categoryId === Number(query.categoryId),
      );
    }

    if (query?.status) {
      requests = requests.filter((r) => r.status === query.status);
    }

    if (query?.priority) {
      requests = requests.filter((r) => r.priority === query.priority);
    }

    // Sort by id descending (newest first)
    requests.sort((a, b) => b.id - a.id);

    // Paginate
    const page = query?.page ? Number(query.page) : 1;
    const limit = query?.limit ? Number(query.limit) : 10;
    const total = requests.length;
    const totalPages = Math.ceil(total / limit) || 0;
    const startIndex = (page - 1) * limit;
    const items = requests.slice(startIndex, startIndex + limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  findOne(
    id: number,
    userId: number,
    userRole: Role,
  ): ServiceRequest & {
    assignedTechnician: { id: number; fullName: string; email: string } | null;
    history: StatusHistory[];
    statusHistory: StatusHistory[];
  } {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Access control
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

    const history = this.store.getStatusHistoryByRequestId(id);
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
      const tech = this.store.findUserById(request.assignedTechnicianId);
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
      statusHistory: history,
    };
  }

  update(
    id: number,
    userId: number,
    dto: UpdateRequestDto,
  ): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be owner
    if (request.requesterId !== userId) {
      throw new ForbiddenException('Only the requester can edit this request');
    }

    // Must be OPEN status
    if (request.status !== RequestStatus.OPEN) {
      throw new ConflictException('Can only edit OPEN requests');
    }

    // Check if dto is empty (no valid fields after whitelist)
    const allowedKeys = [
      'title',
      'description',
      'categoryId',
      'building',
      'room',
      'priority',
    ] as const;

    const updates: Partial<Pick<ServiceRequest, (typeof allowedKeys)[number]>> =
      {};
    for (const key of allowedKeys) {
      if (dto && dto[key] !== undefined) {
        (updates as any)[key] = dto[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new BadRequestException('Update payload cannot be empty');
    }

    // If categoryId changed, validate new category exists and is active
    if (updates.categoryId !== undefined) {
      const category = this.store.findCategoryById(updates.categoryId);
      if (!category || !category.active) {
        throw new BadRequestException('Category does not exist or is inactive');
      }
    }

    const updated = this.store.updateRequest(id, updates);
    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    return updated;
  }

  cancel(id: number, userId: number): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be owner
    if (request.requesterId !== userId) {
      throw new ForbiddenException('Only the requester can cancel this request');
    }

    // Must be OPEN
    if (request.status !== RequestStatus.OPEN) {
      throw new ConflictException('Can only cancel OPEN requests');
    }

    const updated = this.store.updateRequest(id, {
      status: RequestStatus.CANCELLED,
    });

    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    this.addHistory(
      id,
      RequestStatus.OPEN,
      RequestStatus.CANCELLED,
      userId,
      'Request cancelled by requester',
    );

    return updated;
  }

  assign(
    id: number,
    dto: AssignRequestDto,
    dispatcherId: number,
  ): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be OPEN
    if (request.status !== RequestStatus.OPEN) {
      throw new ConflictException('Can only assign OPEN requests');
    }

    // Find technician user
    const technician = this.store.findUserById(dto.technicianId);
    if (!technician) {
      throw new NotFoundException('Technician not found');
    }

    // Must have role TECHNICIAN
    if (technician.role !== Role.TECHNICIAN) {
      throw new BadRequestException('User is not a technician');
    }

    // Must have request's categoryId in supportedCategoryIds
    if (
      !technician.supportedCategoryIds ||
      !technician.supportedCategoryIds.includes(request.categoryId)
    ) {
      throw new BadRequestException(
        'Technician does not support this category',
      );
    }

    // Count technician's active jobs (ASSIGNED or IN_PROGRESS) — max 3
    const techActiveJobs = this.store
      .getRequests()
      .filter(
        (r) =>
          r.assignedTechnicianId === dto.technicianId &&
          (r.status === RequestStatus.ASSIGNED ||
            r.status === RequestStatus.IN_PROGRESS),
      );

    if (techActiveJobs.length >= 3) {
      throw new ConflictException('Technician already has 3 active jobs');
    }

    const updated = this.store.updateRequest(id, {
      status: RequestStatus.ASSIGNED,
      assignedTechnicianId: dto.technicianId,
    });

    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    this.addHistory(
      id,
      RequestStatus.OPEN,
      RequestStatus.ASSIGNED,
      dispatcherId,
      `Assigned to technician ${technician.id}`,
    );

    return updated;
  }

  start(id: number, userId: number): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be assigned to this technician
    if (request.assignedTechnicianId !== userId) {
      throw new ForbiddenException('Not assigned to this technician');
    }

    // Must be ASSIGNED
    if (request.status !== RequestStatus.ASSIGNED) {
      throw new ConflictException('Can only start ASSIGNED requests');
    }

    const updated = this.store.updateRequest(id, {
      status: RequestStatus.IN_PROGRESS,
    });

    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    this.addHistory(
      id,
      RequestStatus.ASSIGNED,
      RequestStatus.IN_PROGRESS,
      userId,
      'Work started',
    );

    return updated;
  }

  resolve(
    id: number,
    userId: number,
    dto: ResolveRequestDto,
  ): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be assigned to this technician
    if (request.assignedTechnicianId !== userId) {
      throw new ForbiddenException('Not assigned to this technician');
    }

    // Must be IN_PROGRESS
    if (request.status !== RequestStatus.IN_PROGRESS) {
      throw new ConflictException('Can only resolve IN_PROGRESS requests');
    }

    const updated = this.store.updateRequest(id, {
      status: RequestStatus.RESOLVED,
      resolutionNote: dto.resolutionNote,
    });

    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    this.addHistory(
      id,
      RequestStatus.IN_PROGRESS,
      RequestStatus.RESOLVED,
      userId,
      dto.resolutionNote,
    );

    return updated;
  }

  close(id: number, userId: number): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be owner
    if (request.requesterId !== userId) {
      throw new ForbiddenException('Only the requester can close this request');
    }

    // Must be RESOLVED
    if (request.status !== RequestStatus.RESOLVED) {
      throw new ConflictException('Can only close RESOLVED requests');
    }

    const updated = this.store.updateRequest(id, {
      status: RequestStatus.CLOSED,
    });

    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    this.addHistory(
      id,
      RequestStatus.RESOLVED,
      RequestStatus.CLOSED,
      userId,
      'Request confirmed and closed by requester',
    );

    return updated;
  }

  reopen(
    id: number,
    userId: number,
    dto: ReopenRequestDto,
  ): ServiceRequest {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be owner
    if (request.requesterId !== userId) {
      throw new ForbiddenException('Only the requester can reopen this request');
    }

    // Must be RESOLVED
    if (request.status !== RequestStatus.RESOLVED) {
      throw new ConflictException('Can only reopen RESOLVED requests');
    }

    // Check active request count for this user — max 5
    const activeRequests = this.store
      .getRequests()
      .filter(
        (r) =>
          r.requesterId === userId &&
          r.status !== RequestStatus.CLOSED &&
          r.status !== RequestStatus.CANCELLED,
      );

    if (activeRequests.length >= 5) {
      throw new ConflictException('User already has maximum active requests (5)');
    }

    // Set status OPEN, clear assignedTechnicianId (set to null), clear resolutionNote (set to null)
    const updated = this.store.updateRequest(id, {
      status: RequestStatus.OPEN,
      assignedTechnicianId: null,
      resolutionNote: null,
    });

    if (!updated) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    this.addHistory(
      id,
      RequestStatus.RESOLVED,
      RequestStatus.OPEN,
      userId,
      dto.reason,
    );

    return updated;
  }

  submitFeedback(
    id: number,
    userId: number,
    dto: FeedbackDto,
  ): Feedback {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Must be owner
    if (request.requesterId !== userId) {
      throw new ForbiddenException('Only the requester can submit feedback');
    }

    // Must be CLOSED
    if (request.status !== RequestStatus.CLOSED) {
      throw new ConflictException('Can only submit feedback for closed requests');
    }

    // Check no existing feedback
    const existingFeedback = this.store.findFeedbackByRequestId(id);
    if (existingFeedback) {
      throw new ConflictException('Feedback already submitted');
    }

    // Technician assigned to this request
    if (!request.assignedTechnicianId) {
      throw new BadRequestException('No technician was assigned to this request');
    }

    const feedback = this.store.createFeedback({
      requestId: id,
      requesterId: userId,
      technicianId: request.assignedTechnicianId,
      rating: dto.rating,
      comment: dto.comment ? dto.comment.trim() : null,
    });

    return feedback;
  }
}
