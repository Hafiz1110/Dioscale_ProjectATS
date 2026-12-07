"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateTransactionUpdate = exports.validateTransaction = exports.validateOrderImage = exports.validateOrder = exports.validateProductUpdate = exports.validateProduct = exports.validateCategoryUpdate = exports.validateCategory = void 0;
const zod_1 = require("zod");
const optionalText = (max) => zod_1.z.string().trim().max(max).nullable().optional();
const positiveId = zod_1.z.coerce.number().int().positive();
const nonNegativeInteger = zod_1.z.coerce.number().int().min(0);
const categorySchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Nama kategori wajib diisi').max(100),
    description_text: zod_1.z.string().trim().min(1, 'Deskripsi kategori wajib diisi').max(255),
});
const productSchema = zod_1.z.object({
    category_id: positiveId,
    product_name: zod_1.z.string().trim().min(1, 'Nama produk wajib diisi').max(150),
    description_text: optionalText(255),
    price: nonNegativeInteger,
    image_url: zod_1.z.string().trim().url().max(255).nullable().optional(),
    stock: nonNegativeInteger.default(0),
});
const orderSchema = zod_1.z.object({
    product_id: positiveId.nullable().optional(),
    project_name: zod_1.z.string().trim().min(1, 'Nama proyek wajib diisi').max(150),
    quantity: zod_1.z.coerce.number().int().positive().max(2147483647).optional(),
    simulate_payment: zod_1.z.boolean().optional(),
    description_text: optionalText(255),
    scale: optionalText(50),
    price: nonNegativeInteger.nullable().optional(),
    image_urls: zod_1.z.array(zod_1.z.string().trim().url().max(255)).max(10).optional(),
});
const orderImageSchema = zod_1.z.object({
    image_url: zod_1.z.string().trim().url().max(255),
});
const transactionSchema = zod_1.z.object({
    amount: zod_1.z.coerce.number().positive().max(9999999999.99).optional(),
    payment_method: zod_1.z.string().trim().min(1).max(50).nullable().optional(),
});
const transactionUpdateSchema = zod_1.z.object({
    payment_status: zod_1.z.enum(['pending', 'success', 'failed']),
});
const validate = (schema) => (req, res, next) => {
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
const validatePartial = (schema, allowFileOnly = false) => (req, res, next) => {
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
exports.validateCategory = validate(categorySchema);
exports.validateCategoryUpdate = validatePartial(categorySchema);
exports.validateProduct = validate(productSchema);
exports.validateProductUpdate = validatePartial(productSchema, true);
exports.validateOrder = validate(orderSchema);
exports.validateOrderImage = validate(orderImageSchema);
exports.validateTransaction = validate(transactionSchema);
exports.validateTransactionUpdate = validate(transactionUpdateSchema);
