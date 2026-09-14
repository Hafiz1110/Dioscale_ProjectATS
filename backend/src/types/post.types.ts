import { RowDataPacket } from 'mysql2';

export interface Post {
  id: number;
  title: string;
  content: string;
  category_id: number;
  category_name?: string;
  image_url?: string | null;
  author?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface PostRow extends RowDataPacket, Post {}

export interface CreatePostDto {
  title: string;
  content: string;
  category_id: number;
  author?: string;
}

export interface UpdatePostDto {
  title?: string;
  content?: string;
  category_id?: number;
  author?: string;
}
