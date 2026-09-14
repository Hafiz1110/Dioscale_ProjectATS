import { Request, Response } from 'express';
import { ResultSetHeader } from 'mysql2';
import pool from '../anjay database/database.js';
import { CategoryRow } from '../types/category.types.js';

export const getAllCategories = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<CategoryRow[]>(
      'SELECT id, categories_name AS name, created_at, updated_at FROM categories ORDER BY id ASC'
    );
    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil data kategori',
      data: rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kategori',
    });
  }
};

export const getCategoryById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query<CategoryRow[]>(
      'SELECT id, categories_name AS name, created_at, updated_at FROM categories WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil detail kategori',
      data: rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kategori',
    });
  }
};

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO categories (categories_name) VALUES (?)',
      [name]
    );

    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan',
      data: {
        id: result.insertId,
        name,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan kategori',
    });
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const [check] = await pool.query<CategoryRow[]>(
      'SELECT id FROM categories WHERE id = ?',
      [id]
    );

    if (check.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    await pool.query(
      'UPDATE categories SET categories_name = ? WHERE id = ?',
      [name, id]
    );

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui',
      data: {
        id: Number(id),
        name,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui kategori',
    });
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [check] = await pool.query<CategoryRow[]>(
      'SELECT id FROM categories WHERE id = ?',
      [id]
    );

    if (check.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil dihapus',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus kategori',
    });
  }
};
