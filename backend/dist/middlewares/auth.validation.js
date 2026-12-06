"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateLogin = exports.validateRegister = void 0;
const zod_1 = require("zod");
const registerSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter').optional(),
    username: zod_1.z.string().trim().min(1, 'Username wajib diisi').max(100, 'Username maksimal 100 karakter').optional(),
    email: zod_1.z.string().trim().email('Format email tidak valid').max(100),
    password: zod_1.z.string().min(8, 'Password minimal 8 karakter').max(72, 'Password maksimal 72 karakter'),
}).refine((data) => Boolean(data.name || data.username), {
    path: ['name'],
    message: 'Field name atau username wajib diisi',
}).transform(({ name, username, ...data }) => ({
    ...data,
    name: name ?? username ?? '',
}));
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email('Format email tidak valid').max(100),
    password: zod_1.z.string().min(1, 'Password wajib diisi').max(72),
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
exports.validateRegister = validate(registerSchema);
exports.validateLogin = validate(loginSchema);
