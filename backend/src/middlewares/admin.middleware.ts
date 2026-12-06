import { Request, Response, NextFunction } from 'express';

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.authUser) {
    return res.status(401).json({
      success: false,
      message: 'Silakan login terlebih dahulu',
    });
  }

  if (req.authUser.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Akses hanya untuk admin',
    });
  }

  return next();
};