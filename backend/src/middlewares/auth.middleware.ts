import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { UserRole } from '../types/auth.types.js';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('JWT_SECRET belum dikonfigurasi');
    return res.status(500).json({
      success: false,
      message: 'Konfigurasi autentikasi server belum lengkap',
    });
  }

  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Token Bearer diperlukan',
    });
  }

  const token = authorization.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ success: false, message: 'Token tidak valid' });
  }

  try {
    const payload = jwt.verify(token, secret);
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      !/^[1-9]\d*$/.test(payload.sub) ||
      (payload.role !== 'customer' && payload.role !== 'admin')
    ) {
      return res.status(401).json({ success: false, message: 'Token tidak valid' });
    }

    req.authUser = {
      id: Number(payload.sub),
      role: payload.role as UserRole,
    };
    return next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: error instanceof jwt.TokenExpiredError
          ? 'Token sudah kedaluwarsa, silakan login kembali'
          : 'Token tidak valid',
      });
    }

    return next(error);
  }
};

export const createAccessToken = (id: number, role: UserRole): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET belum dikonfigurasi');
  }

  const payload: JwtPayload = { role };
  return jwt.sign(payload, secret, {
    subject: String(id),
    expiresIn: '1d',
  });
};