import { RowDataPacket } from 'mysql2';

export type UserRole = 'admin' | 'customer';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthUserRow extends RowDataPacket, AuthUser {
  password_hash: string;
}

export interface AuthUserDataRow extends RowDataPacket, AuthUser {}

export interface JwtUser {
  id: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: JwtUser;
    }
  }
}
