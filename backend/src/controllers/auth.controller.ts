import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { ResultSetHeader } from 'mysql2';
import pool from '../database/database.js';
import { AuthUser, AuthUserDataRow, AuthUserRow } from '../types/auth.types.js';
import { createAccessToken } from '../middlewares/auth.middleware.js';

export const register = async (req: Request, res: Response) => {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET belum dikonfigurasi');
    return res.status(500).json({
      success: false,
      message: 'Konfigurasi autentikasi server belum lengkap',
    });
  }

  try {
    const { name, email, password } = req.body as {
      email: string;
      password: string;
      name: string;
    };
    const normalizedEmail = email.toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [name, normalizedEmail, passwordHash]
    );

    const user: AuthUser = {
      id: result.insertId,
      name,
      email: normalizedEmail,
      role: 'customer',
    };

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { user, token: createAccessToken(user.id, user.role) },
    });
  } catch (error) {
    if (isDuplicateEmail(error)) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
    }
    console.error(
      'Gagal mendaftarkan pengguna:',
      error instanceof Error ? error.message : 'Kesalahan tidak diketahui'
    );
    return res.status(500).json({ success: false, message: 'Gagal mendaftarkan pengguna' });
  }
};

export const login = async (req: Request, res: Response) => {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET belum dikonfigurasi');
    return res.status(500).json({
      success: false,
      message: 'Konfigurasi autentikasi server belum lengkap',
    });
  }

  try {
    const { email, password } = req.body as { email: string; password: string };
    const [users] = await pool.query<AuthUserRow[]>(
      `SELECT id, username AS name, email, role_as AS role,
              password_hash
       FROM users WHERE email = ?`,
      [email.toLowerCase()]
    );

    const user = users[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
      });
    }

    const publicUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return res.status(200).json({
      success: true,
      message: 'Login berhasil',
      data: { user: publicUser, token: createAccessToken(user.id, user.role) },
    });
  } catch (error) {
    console.error('Gagal login:', error);
    return res.status(500).json({ success: false, message: 'Gagal login' });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const [users] = await pool.query<AuthUserDataRow[]>(
      'SELECT id, username AS name, email, role_as AS role FROM users WHERE id = ?',
      [req.authUser?.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil profil',
      data: users[0],
    });
  } catch (error) {
    console.error('Gagal mengambil profil pengguna:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil profil pengguna' });
  }
};

const isDuplicateEmail = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'ER_DUP_ENTRY';