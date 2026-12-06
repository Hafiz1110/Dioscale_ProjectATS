import { Request, Response } from 'express';
import { AuthUserDataRow } from '../types/auth.types.js';
import pool from '../database/database.js';

export const getUserById = async (req: Request, res: Response) => {
  try {
    const [users] = await pool.query<AuthUserDataRow[]>(
      `SELECT id, username AS name, email, role_as AS role
       FROM users WHERE id = ?`,
      [Number(req.params.id)]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil data pengguna',
      data: users[0],
    });
  } catch (error) {
    console.error('Gagal mengambil data pengguna:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data pengguna' });
  }
};
