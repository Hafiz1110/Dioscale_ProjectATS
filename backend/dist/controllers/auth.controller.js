"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCurrentUser = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_js_1 = __importDefault(require("../database/database.js"));
const auth_middleware_js_1 = require("../middlewares/auth.middleware.js");
const register = async (req, res) => {
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET belum dikonfigurasi');
        return res.status(500).json({
            success: false,
            message: 'Konfigurasi autentikasi server belum lengkap',
        });
    }
    try {
        const { name, email, password } = req.body;
        const normalizedEmail = email.toLowerCase();
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const [result] = await database_js_1.default.query('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', [name, normalizedEmail, passwordHash]);
        const user = {
            id: result.insertId,
            name,
            email: normalizedEmail,
            role: 'customer',
        };
        return res.status(201).json({
            success: true,
            message: 'Registrasi berhasil',
            data: { user, token: (0, auth_middleware_js_1.createAccessToken)(user.id, user.role) },
        });
    }
    catch (error) {
        if (isDuplicateEmail(error)) {
            return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
        }
        console.error('Gagal mendaftarkan pengguna:', error instanceof Error ? error.message : 'Kesalahan tidak diketahui');
        return res.status(500).json({ success: false, message: 'Gagal mendaftarkan pengguna' });
    }
};
exports.register = register;
const login = async (req, res) => {
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET belum dikonfigurasi');
        return res.status(500).json({
            success: false,
            message: 'Konfigurasi autentikasi server belum lengkap',
        });
    }
    try {
        const { email, password } = req.body;
        const [users] = await database_js_1.default.query(`SELECT id, username AS name, email, role_as AS role,
              password_hash
       FROM users WHERE email = ?`, [email.toLowerCase()]);
        const user = users[0];
        if (!user || !(await bcryptjs_1.default.compare(password, user.password_hash))) {
            return res.status(401).json({
                success: false,
                message: 'Email atau password salah',
            });
        }
        const publicUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        };
        return res.status(200).json({
            success: true,
            message: 'Login berhasil',
            data: { user: publicUser, token: (0, auth_middleware_js_1.createAccessToken)(user.id, user.role) },
        });
    }
    catch (error) {
        console.error('Gagal login:', error);
        return res.status(500).json({ success: false, message: 'Gagal login' });
    }
};
exports.login = login;
const getCurrentUser = async (req, res) => {
    try {
        const [users] = await database_js_1.default.query('SELECT id, username AS name, email, role_as AS role FROM users WHERE id = ?', [req.authUser?.id]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
        }
        return res.status(200).json({
            success: true,
            message: 'Berhasil mengambil profil',
            data: users[0],
        });
    }
    catch (error) {
        console.error('Gagal mengambil profil pengguna:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil profil pengguna' });
    }
};
exports.getCurrentUser = getCurrentUser;
const isDuplicateEmail = (error) => typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ER_DUP_ENTRY';
