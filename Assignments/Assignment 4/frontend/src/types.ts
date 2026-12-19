export type Role = 'REQUESTER' | 'TECHNICIAN' | 'DISPATCHER';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type RequestStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  supportedCategoryIds?: number[];
}

export interface Category {
  id: number;
  name: string;
  description: string;
  active: boolean;
}

export interface ServiceRequest {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  building: string;
  room: string;
  priority: Priority;
  status: RequestStatus;
  requesterId: number;
  assignedTechnicianId: number | null;
  assignedTechnician?: Pick<User, 'id' | 'fullName' | 'email'> | null;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
  history?: StatusHistory[];
  feedbackSubmitted?: boolean;
}

export interface StatusHistory {
  id: number;
  requestId: number;
  oldStatus: RequestStatus | null;
  newStatus: RequestStatus;
  actorId: number;
  note: string | null;
  timestamp: string;
}

export interface RequestPage {
  items: ServiceRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DashboardData {
  role: Role;
  requestCounts?: Record<RequestStatus, number>;
  assignedJobCounts?: Partial<Record<RequestStatus, number>>;
  currentWorkload?: number;
  systemCounts?: Record<RequestStatus, number>;
  categoryCounts?: Record<string, number>;
  technicianWorkloads?: Array<{
    technicianId: number;
    fullName: string;
    activeJobs: number;
    feedbackCount: number;
    averageRating: number | null;
  }>;
}
