import { ErrorRequestHandler, RequestHandler } from 'express';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  console.error('Error:', error);
  const status = typeof error.status === 'number' ? error.status : 500;
  res.status(status).json({
    success: false,
    message: typeof error.message === 'string'
      ? error.message
      : 'Terjadi kesalahan pada server internal',
  });
};