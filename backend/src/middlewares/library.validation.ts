import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

const positiveInteger = z.coerce.number().int().positive();
const nonEmptyString = (message: string) => z.string().trim().min(1, message);

const bookFields = {
  title: nonEmptyString('Judul buku wajib diisi'),
  author: nonEmptyString('Nama penulis wajib diisi'),
  isbn: z.string().trim().min(1).nullable().optional(),
  publisher: z.string().trim().min(1).nullable().optional(),
  stock: z.coerce.number().int().min(0, 'Stok tidak boleh kurang dari 0'),
};

const bookSchema = z.object({
  ...bookFields,
  stock: bookFields.stock.default(1),
});

const bookUpdateSchema = z.object({
  title: bookFields.title.optional(),
  author: bookFields.author.optional(),
  isbn: bookFields.isbn,
  publisher: bookFields.publisher,
  stock: bookFields.stock.optional(),
});

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal jatuh tempo harus berformat YYYY-MM-DD')
  .refine((value) => {
    const parsedDate = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
  }, 'Tanggal jatuh tempo tidak valid')
  .refine((value) => value >= new Date().toISOString().slice(0, 10), {
    message: 'Tanggal jatuh tempo tidak boleh sebelum hari ini',
  });

const borrowingSchema = z.object({
  book_id: positiveInteger,
  borrower_name: nonEmptyString('Nama peminjam wajib diisi'),
  borrower_contact: z.string().trim().min(1).nullable().optional(),
  due_date: dateOnly,
});

const validate = (schema: z.ZodType, allowImageOnly = false) => (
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

  if (
    allowImageOnly &&
    typeof result.data === 'object' &&
    result.data !== null &&
    Object.keys(result.data).length === 0 &&
    !req.file
  ) {
    return res.status(400).json({
      success: false,
      message: 'Minimal satu data buku atau gambar harus diisi',
    });
  }

  req.body = result.data;
  return next();
};

export const validateBook = validate(bookSchema);
export const validateBookUpdate = validate(bookUpdateSchema, true);
export const validateBorrowing = validate(borrowingSchema);

export const validateIdParam = (req: Request, res: Response, next: NextFunction) => {
  const result = positiveInteger.safeParse(req.params.id);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: 'ID harus berupa bilangan bulat positif',
    });
  }

  return next();
};
