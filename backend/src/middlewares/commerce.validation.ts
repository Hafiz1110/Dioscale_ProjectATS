import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const positiveId = z.coerce.number().int().positive();
const nonNegativeInteger = z.coerce.number().int().min(0);

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(100),
  description_text: z.string().trim().min(1, 'Deskripsi kategori wajib diisi').max(255),
});

const productSchema = z.object({
  category_id: positiveId,
  product_name: z.string().trim().min(1, 'Nama produk wajib diisi').max(150),
  description_text: optionalText(255),
  price: nonNegativeInteger,
  image_url: z.string().trim().url().max(255).nullable().optional(),
  stock: nonNegativeInteger.default(0),
});

const orderSchema = z.object({
  product_id: positiveId.nullable().optional(),
  project_name: z.string().trim().min(1, 'Nama proyek wajib diisi').max(150),
  quantity: z.coerce.number().int().positive().max(2147483647).optional(),
  simulate_payment: z.boolean().optional(),
  description_text: optionalText(255),
  scale: optionalText(50),
  price: nonNegativeInteger.nullable().optional(),
  image_urls: z.array(z.string().trim().url().max(255)).max(10).optional(),
});

const orderImageSchema = z.object({
  image_url: z.string().trim().url().max(255),
});

const transactionSchema = z.object({
  amount: z.coerce.number().positive().max(9999999999.99).optional(),
  payment_method: z.string().trim().min(1).max(50).nullable().optional(),
});

const transactionUpdateSchema = z.object({
  payment_status: z.enum(['pending', 'success', 'failed']),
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

const validatePartial = (schema: z.ZodObject, allowFileOnly = false) => (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = schema.partial().safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0]?.message || 'Data yang dikirim tidak valid',
    });
  }
  if (Object.keys(result.data).length === 0 && !(allowFileOnly && req.file)) {
    return res.status(400).json({ success: false, message: 'Minimal satu kolom harus diubah' });
  }
  req.body = result.data;
  return next();
};

export const validateCategory = validate(categorySchema);
export const validateCategoryUpdate = validatePartial(categorySchema);
export const validateProduct = validate(productSchema);
export const validateProductUpdate = validatePartial(productSchema, true);
export const validateOrder = validate(orderSchema);
export const validateOrderImage = validate(orderImageSchema);
export const validateTransaction = validate(transactionSchema);
export const validateTransactionUpdate = validate(transactionUpdateSchema);
