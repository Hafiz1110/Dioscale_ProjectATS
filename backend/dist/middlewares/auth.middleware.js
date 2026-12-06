"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAccessToken = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const authenticate = (req, res, next) => {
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
        const payload = jsonwebtoken_1.default.verify(token, secret);
        if (typeof payload === 'string' ||
            typeof payload.sub !== 'string' ||
            !/^[1-9]\d*$/.test(payload.sub) ||
            (payload.role !== 'customer' && payload.role !== 'admin')) {
            return res.status(401).json({ success: false, message: 'Token tidak valid' });
        }
        req.authUser = {
            id: Number(payload.sub),
            role: payload.role,
        };
        return next();
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError || error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
            return res.status(401).json({
                success: false,
                message: error instanceof jsonwebtoken_1.default.TokenExpiredError
                    ? 'Token sudah kedaluwarsa, silakan login kembali'
                    : 'Token tidak valid',
            });
        }
        return next(error);
    }
};
exports.authenticate = authenticate;
const createAccessToken = (id, role) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET belum dikonfigurasi');
    }
    const payload = { role };
    return jsonwebtoken_1.default.sign(payload, secret, {
        subject: String(id),
        expiresIn: '1d',
    });
};
exports.createAccessToken = createAccessToken;
