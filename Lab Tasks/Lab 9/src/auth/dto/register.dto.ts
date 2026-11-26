export interface RegisterDto {
  name: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  role?: string;
}
