import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
};

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan pada server internal',
  });
};

const categoryNameMessage = 'Nama kategori wajib diisi';
const titleMessage = 'Judul artikel (title) wajib diisi';
const contentMessage = 'Konten artikel (content) wajib diisi';
const categoryIdMessage = 'Kategori (category_id) harus berupa angka valid';

export const categorySchema = z.object({
  name: z.string({ error: categoryNameMessage }).trim().min(1, { error: categoryNameMessage }),
});

export const postSchema = z.object({
  title: z.string({ error: titleMessage }).trim().min(1, { error: titleMessage }),
  content: z.string({ error: contentMessage }).trim().min(1, { error: contentMessage }),
  category_id: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : value),
    z.coerce.number({ error: categoryIdMessage }).refine(Number.isFinite, {
      error: categoryIdMessage,
    })
  ),
  author: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().optional()
  ),
});

export const validate = (schema: z.ZodType) => (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0]?.message || 'Data yang dikirim tidak valid',
    });
  }

  req.body = result.data;
  next();
};

export const validateCategory = validate(categorySchema);
export const validatePost = validate(postSchema);
