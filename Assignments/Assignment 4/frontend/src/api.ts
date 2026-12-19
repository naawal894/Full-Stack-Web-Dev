import type {
  Category,
  DashboardData,
  RequestPage,
  ServiceRequest,
  User,
} from './types';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(
  /\/$/,
  '',
);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = localStorage.getItem('fixflow_token');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const rawMessage =
      typeof body === 'object' && body !== null && 'message' in body
        ? body.message
        : response.statusText;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join('. ')
      : String(rawMessage || 'The request could not be completed.');
    throw new ApiError(message, response.status);
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('success' in body) ||
    !body.success ||
    !('data' in body)
  ) {
    throw new Error('The server returned an unexpected response.');
  }

  return body.data as T;
}

export const api = {
  login: (email: string, password: string) =>
    call<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (fullName: string, email: string, password: string) =>
    call<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),
  dashboard: () => call<DashboardData>('/dashboard'),
  categories: () => call<Category[]>('/categories'),
  requests: (query = '') =>
    call<RequestPage>(`/requests?limit=50${query ? `&${query}` : ''}`),
  request: (id: number) => call<ServiceRequest>(`/requests/${id}`),
  technicians: () => call<User[]>('/users/technicians'),
  createRequest: (data: {
    title: string;
    description: string;
    categoryId: number;
    building: string;
    room: string;
    priority: string;
  }) =>
    call<ServiceRequest>('/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateRequest: (id: number, data: Record<string, unknown>) =>
    call<ServiceRequest>(`/requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  action: <T = ServiceRequest>(
    id: number,
    action: string,
    data?: Record<string, unknown>,
  ) =>
    call<T>(`/requests/${id}/${action}`, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
};
