import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter').optional(),
  username: z.string().trim().min(1, 'Username wajib diisi').max(100, 'Username maksimal 100 karakter').optional(),
  email: z.string().trim().email('Format email tidak valid').max(100),
  password: z.string().min(8, 'Password minimal 8 karakter').max(72, 'Password maksimal 72 karakter'),
}).refine((data) => Boolean(data.name || data.username), {
  path: ['name'],
  message: 'Field name atau username wajib diisi',
}).transform(({ name, username, ...data }) => ({
  ...data,
  name: name ?? username ?? '',
}));

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid').max(100),
  password: z.string().min(1, 'Password wajib diisi').max(72),
});

const validate = (schema: z.ZodType) => (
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
  return next();
};

export const validateRegister = validate(registerSchema);
export const validateLogin = validate(loginSchema);
