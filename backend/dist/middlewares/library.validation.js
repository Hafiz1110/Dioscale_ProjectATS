"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateIdParam = exports.validateBorrowing = exports.validateBookUpdate = exports.validateBook = void 0;
const zod_1 = require("zod");
const positiveInteger = zod_1.z.coerce.number().int().positive();
const nonEmptyString = (message) => zod_1.z.string().trim().min(1, message);
const bookFields = {
    title: nonEmptyString('Judul buku wajib diisi'),
    author: nonEmptyString('Nama penulis wajib diisi'),
    isbn: zod_1.z.string().trim().min(1).nullable().optional(),
    publisher: zod_1.z.string().trim().min(1).nullable().optional(),
    stock: zod_1.z.coerce.number().int().min(0, 'Stok tidak boleh kurang dari 0'),
};
const bookSchema = zod_1.z.object({
    ...bookFields,
    stock: bookFields.stock.default(1),
});
const bookUpdateSchema = zod_1.z.object({
    title: bookFields.title.optional(),
    author: bookFields.author.optional(),
    isbn: bookFields.isbn,
    publisher: bookFields.publisher,
    stock: bookFields.stock.optional(),
});
const dateOnly = zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal jatuh tempo harus berformat YYYY-MM-DD')
    .refine((value) => {
    const parsedDate = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
}, 'Tanggal jatuh tempo tidak valid')
    .refine((value) => value >= new Date().toISOString().slice(0, 10), {
    message: 'Tanggal jatuh tempo tidak boleh sebelum hari ini',
});
const borrowingSchema = zod_1.z.object({
    book_id: positiveInteger,
    borrower_name: nonEmptyString('Nama peminjam wajib diisi'),
    borrower_contact: zod_1.z.string().trim().min(1).nullable().optional(),
    due_date: dateOnly,
});
const validate = (schema, allowImageOnly = false) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: result.error.issues[0]?.message || 'Data yang dikirim tidak valid',
        });
    }
    if (allowImageOnly &&
        typeof result.data === 'object' &&
        result.data !== null &&
        Object.keys(result.data).length === 0 &&
        !req.file) {
        return res.status(400).json({
            success: false,
            message: 'Minimal satu data buku atau gambar harus diisi',
        });
    }
    req.body = result.data;
    return next();
};
exports.validateBook = validate(bookSchema);
exports.validateBookUpdate = validate(bookUpdateSchema, true);
exports.validateBorrowing = validate(borrowingSchema);
const validateIdParam = (req, res, next) => {
    const result = positiveInteger.safeParse(req.params.id);
    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: 'ID harus berupa bilangan bulat positif',
        });
    }
    return next();
};
exports.validateIdParam = validateIdParam;
