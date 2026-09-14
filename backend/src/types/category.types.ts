import { RowDataPacket } from 'mysql2';

export interface Category {
  id: number;
  name: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface CategoryRow extends RowDataPacket, Category {}

export interface CreateCategoryDto {
  name: string;
}

export interface UpdateCategoryDto {
  name: string;
}
