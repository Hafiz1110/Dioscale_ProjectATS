import { Request, Response } from 'express';
import { ResultSetHeader } from 'mysql2';
import pool from '../anjay database/database.js';
import { PostRow } from '../types/post.types.js';
import { CategoryRow } from '../types/category.types.js';

export const getAllPosts = async (req: Request, res: Response) => {
  try {
    const { category_id, search } = req.query;

    let query = `
      SELECT 
        p.id, 
        p.title, 
        p.content, 
        p.category_id, 
        c.categories_name AS category_name, 
        p.author, 
        p.created_at, 
        p.updated_at
      FROM posts p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (category_id) {
      query += ' AND p.category_id = ?';
      params.push(category_id);
    }

    if (search) {
      query += ' AND (p.title LIKE ? OR p.content LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY p.created_at ASC';

    const [rows] = await pool.query<PostRow[]>(query, params);

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil daftar artikel',
      total: rows.length,
      data: rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data artikel',
    });
  }
};

export const getPostById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT 
        p.id, 
        p.title, 
        p.content, 
        p.category_id, 
        c.categories_name AS category_name, 
        p.author, 
        p.created_at, 
        p.updated_at
      FROM posts p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `;

    const [rows] = await pool.query<PostRow[]>(query, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Artikel tidak ditemukan',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil detail artikel',
      data: rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail artikel',
    });
  }
};

export const createPost = async (req: Request, res: Response) => {
  try {
    const { title, content, category_id, author } = req.body;

    const [categoryCheck] = await pool.query<CategoryRow[]>(
      'SELECT id FROM categories WHERE id = ?',
      [category_id]
    );

    if (categoryCheck.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Kategori yang dipilih tidak valid atau tidak ditemukan',
      });
    }

    const postAuthor = author?.trim() || 'Admin';


    const insertQuery = `
      INSERT INTO posts (title, content, category_id, author) 
      VALUES (?, ?, ?, ?)
    `;

    const [result] = await pool.query<ResultSetHeader>(insertQuery, [
      title,
      content,
      category_id,
      postAuthor,
    ]);

    return res.status(201).json({
      success: true,
      message: 'Artikel berhasil dibuat',
      data: {
        id: result.insertId,
        title,
        content,
        category_id,
        author: postAuthor,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat artikel baru',
    });
  }
};

export const updatePost = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, content, category_id, author } = req.body;

    const [postCheck] = await pool.query<PostRow[]>(
      'SELECT id FROM posts WHERE id = ?',
      [id]
    );

    if (postCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Artikel tidak ditemukan',
      });
    }

    if (category_id) {
      const [categoryCheck] = await pool.query<CategoryRow[]>(
        'SELECT id FROM categories WHERE id = ?',
        [category_id]
      );

      if (categoryCheck.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Kategori yang dipilih tidak valid',
        });
      }
    }

    const updateQuery = `
      UPDATE posts 
      SET 
        title = COALESCE(?, title),
        content = COALESCE(?, content),
        category_id = COALESCE(?, category_id),
        author = COALESCE(?, author)
      WHERE id = ?
    `;

    await pool.query(updateQuery, [
      title?.trim() || null,
      content?.trim() || null,
      category_id || null,
      author?.trim() || null,
      id,
    ]);

    return res.status(200).json({
      success: true,
      message: 'Artikel berhasil diperbarui',
      data: {
        id: Number(id),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui artikel',
    });
  }
};

export const deletePost = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [postCheck] = await pool.query<PostRow[]>(
      'SELECT id FROM posts WHERE id = ?',
      [id]
    );

    if (postCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Artikel tidak ditemukan',
      });
    }

    await pool.query('DELETE FROM posts WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Artikel berhasil dihapus',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus artikel',
    });
  }
};
