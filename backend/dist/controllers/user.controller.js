"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserById = void 0;
const database_js_1 = __importDefault(require("../database/database.js"));
const getUserById = async (req, res) => {
    try {
        const [users] = await database_js_1.default.query(`SELECT id, username AS name, email, role_as AS role
       FROM users WHERE id = ?`, [Number(req.params.id)]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
        }
        return res.status(200).json({
            success: true,
            message: 'Berhasil mengambil data pengguna',
            data: users[0],
        });
    }
    catch (error) {
        console.error('Gagal mengambil data pengguna:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil data pengguna' });
    }
};
exports.getUserById = getUserById;
