import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../database/database.js';

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  description_text: string;
  created_at: Date;
}

const categoryColumns: Record<string, string> = {
  name: 'categories_name',
  description_text: 'description_text',
};

export const getCategories = async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<CategoryRow[]>(
      `SELECT id, categories_name AS name, description_text, created_at
       FROM categories ORDER BY id DESC`
    );
    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    console.error('Gagal mengambil kategori:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil kategori' });
  }
};

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name, description_text } = req.body as {
      name: string;
      description_text: string;
    };
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO categories (categories_name, description_text) VALUES (?, ?)',
      [name, description_text]
    );
    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil dibuat',
      data: { id: result.insertId, name, description_text },
    });
  } catch (error) {
    console.error('Gagal membuat kategori:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat kategori' });
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const fields = req.body as Record<string, string>;
    const assignments = Object.keys(fields).map((field) => `${categoryColumns[field]} = ?`);
    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE categories SET ${assignments.join(', ')} WHERE id = ?`,
      [...Object.values(fields), id]
    );
    if (result.affectedRows === 0) {
      const [rows] = await pool.query<CategoryRow[]>('SELECT id FROM categories WHERE id = ?', [id]);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan' });
      }
    }

    const [rows] = await pool.query<CategoryRow[]>(
      `SELECT id, categories_name AS name, description_text, created_at
       FROM categories WHERE id = ?`,
      [id]
    );
    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui',
      data: rows[0],
    });
  } catch (error) {
    console.error('Gagal memperbarui kategori:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui kategori' });
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM categories WHERE id = ?',
      [Number(req.params.id)]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan' });
    }
    return res.status(200).json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (error) {
    if (hasErrorCode(error, 'ER_ROW_IS_REFERENCED_2')) {
      return res.status(409).json({
        success: false,
        message: 'Kategori masih digunakan oleh produk',
      });
    }
    console.error('Gagal menghapus kategori:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kategori' });
  }
};

const hasErrorCode = (error: unknown, code: string): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === code;
