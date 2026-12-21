export enum Role {
  ADMIN = 'admin',
  CUSTOMER = 'customer',
}

export enum OrderStatus {
  CONFIRMED = 'Confirmed',
  PROCESSING = 'Processing',
  SHIPPED = 'Shipped',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled',
}

export const JWT_SECRET = process.env.JWT_SECRET || 'ethnc-secret-jwt-key-2026';
export const JWT_EXPIRY = process.env.JWT_EXPIRY || '24h';

export const REQUEST_ID_HEADER = 'x-request-id';
export const PIPELINE_TRACE_HEADER = 'x-pipeline-trace';
export const RESPONSE_TIME_HEADER = 'x-response-time';
export const AUTH_STATUS_HEADER = 'x-auth-status';
