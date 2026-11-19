import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { FIXFLOW_STORE, Role, RequestStatus } from '../common/constants';
import { IFixFlowStore } from '../common/interfaces/storage.interface';

export interface RequesterDashboard {
  role: 'REQUESTER';
  requestCounts: {
    OPEN: number;
    ASSIGNED: number;
    IN_PROGRESS: number;
    RESOLVED: number;
    CLOSED: number;
    CANCELLED: number;
  };
}

export interface TechnicianDashboard {
  role: 'TECHNICIAN';
  assignedJobCounts: {
    ASSIGNED: number;
    IN_PROGRESS: number;
    RESOLVED: number;
    CLOSED: number;
  };
  currentWorkload: number;
}

export interface TechnicianWorkload {
  technicianId: number;
  fullName: string;
  activeJobs: number;
  feedbackCount: number;
  averageRating: number | null;
}

export interface DispatcherDashboard {
  role: 'DISPATCHER';
  systemCounts: {
    OPEN: number;
    ASSIGNED: number;
    IN_PROGRESS: number;
    RESOLVED: number;
    CLOSED: number;
    CANCELLED: number;
  };
  categoryCounts: Record<string, number>;
  technicianWorkloads: TechnicianWorkload[];
}

export type DashboardResponse =
  | RequesterDashboard
  | TechnicianDashboard
  | DispatcherDashboard;

@Injectable()
export class DashboardService {
  constructor(
    @Inject(FIXFLOW_STORE)
    private readonly store: IFixFlowStore,
  ) {}

  getDashboard(userId: number, userRole: Role | string): DashboardResponse {
    const roleUpper = String(userRole).toUpperCase();

    if (roleUpper === Role.REQUESTER) {
      return this.getRequesterDashboard(Number(userId));
    }

    if (roleUpper === Role.TECHNICIAN) {
      return this.getTechnicianDashboard(Number(userId));
    }

    if (roleUpper === Role.DISPATCHER) {
      return this.getDispatcherDashboard();
    }

    throw new BadRequestException(`Unsupported role: ${userRole}`);
  }

  private getRequesterDashboard(userId: number): RequesterDashboard {
    const requests = this.store.getRequests() || [];
    const userRequests = requests.filter(
      (r) => Number(r.requesterId) === Number(userId),
    );

    const counts = {
      OPEN: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
      CANCELLED: 0,
    };

    for (const req of userRequests) {
      if (req.status in counts) {
        counts[req.status as keyof typeof counts]++;
      }
    }

    return {
      role: 'REQUESTER',
      requestCounts: counts,
    };
  }

  private getTechnicianDashboard(userId: number): TechnicianDashboard {
    const requests = this.store.getRequests() || [];
    const techRequests = requests.filter(
      (r) =>
        r.assignedTechnicianId != null &&
        Number(r.assignedTechnicianId) === Number(userId),
    );

    const assignedJobCounts = {
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
    };

    for (const req of techRequests) {
      if (req.status in assignedJobCounts) {
        assignedJobCounts[req.status as keyof typeof assignedJobCounts]++;
      }
    }

    const currentWorkload =
      assignedJobCounts.ASSIGNED + assignedJobCounts.IN_PROGRESS;

    return {
      role: 'TECHNICIAN',
      assignedJobCounts,
      currentWorkload,
    };
  }

  private getDispatcherDashboard(): DispatcherDashboard {
    const requests = this.store.getRequests() || [];
    const categories = this.store.getCategories() || [];
    const users = this.store.getUsers() || [];
    const feedbacks = this.store.getFeedbacks() || [];

    // System-wide counts by status
    const systemCounts = {
      OPEN: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CLOSED: 0,
      CANCELLED: 0,
    };

    for (const req of requests) {
      if (req.status in systemCounts) {
        systemCounts[req.status as keyof typeof systemCounts]++;
      }
    }

    // Counts by category (category name -> count)
    const categoryCounts: Record<string, number> = {};
    const categoryNameMap = new Map<number, string>();

    for (const cat of categories) {
      categoryCounts[cat.name] = 0;
      categoryNameMap.set(cat.id, cat.name);
    }

    for (const req of requests) {
      let catName = categoryNameMap.get(req.categoryId);
      if (!catName) {
        const found = this.store.findCategoryById(req.categoryId);
        if (found) {
          catName = found.name;
          categoryNameMap.set(found.id, found.name);
        }
      }
      if (catName) {
        categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
      }
    }

    // Workload per technician
    const technicians = users.filter((u) => u.role === Role.TECHNICIAN);

    const technicianWorkloads: TechnicianWorkload[] = technicians.map(
      (tech) => {
        const activeJobs = requests.filter(
          (r) =>
            r.assignedTechnicianId != null &&
            Number(r.assignedTechnicianId) === Number(tech.id) &&
            (r.status === RequestStatus.ASSIGNED ||
              r.status === RequestStatus.IN_PROGRESS),
        ).length;

        const techFeedbacks = feedbacks.filter(
          (f) => Number(f.technicianId) === Number(tech.id),
        );
        const feedbackCount = techFeedbacks.length;
        let averageRating: number | null = null;

        if (feedbackCount > 0) {
          const sumRating = techFeedbacks.reduce(
            (sum, f) => sum + f.rating,
            0,
          );
          averageRating = Number((sumRating / feedbackCount).toFixed(2));
        }

        return {
          technicianId: tech.id,
          fullName: tech.fullName,
          activeJobs,
          feedbackCount,
          averageRating,
        };
      },
    );

    return {
      role: 'DISPATCHER',
      systemCounts,
      categoryCounts,
      technicianWorkloads,
    };
  }
}
