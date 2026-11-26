export enum Role {
  ADMIN = 'admin',
  CUSTOMER = 'customer',
}

export const JWT_SECRET = process.env.JWT_SECRET || 'ethnc-secret-jwt-key-2026';
export const JWT_EXPIRY = process.env.JWT_EXPIRY || '24h';
