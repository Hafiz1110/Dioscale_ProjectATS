"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCategory = exports.updateCategory = exports.createCategory = exports.getCategories = void 0;
const database_js_1 = __importDefault(require("../database/database.js"));
const categoryColumns = {
    name: 'categories_name',
    description_text: 'description_text',
};
const getCategories = async (_req, res) => {
    try {
        const [rows] = await database_js_1.default.query(`SELECT id, categories_name AS name, description_text, created_at
       FROM categories ORDER BY id DESC`);
        return res.status(200).json({ success: true, total: rows.length, data: rows });
    }
    catch (error) {
        console.error('Gagal mengambil kategori:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil kategori' });
    }
};
exports.getCategories = getCategories;
const createCategory = async (req, res) => {
    try {
        const { name, description_text } = req.body;
        const [result] = await database_js_1.default.query('INSERT INTO categories (categories_name, description_text) VALUES (?, ?)', [name, description_text]);
        return res.status(201).json({
            success: true,
            message: 'Kategori berhasil dibuat',
            data: { id: result.insertId, name, description_text },
        });
    }
    catch (error) {
        console.error('Gagal membuat kategori:', error);
        return res.status(500).json({ success: false, message: 'Gagal membuat kategori' });
    }
};
exports.createCategory = createCategory;
const updateCategory = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const fields = req.body;
        const assignments = Object.keys(fields).map((field) => `${categoryColumns[field]} = ?`);
        const [result] = await database_js_1.default.query(`UPDATE categories SET ${assignments.join(', ')} WHERE id = ?`, [...Object.values(fields), id]);
        if (result.affectedRows === 0) {
            const [rows] = await database_js_1.default.query('SELECT id FROM categories WHERE id = ?', [id]);
            if (rows.length === 0) {
                return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan' });
            }
        }
        const [rows] = await database_js_1.default.query(`SELECT id, categories_name AS name, description_text, created_at
       FROM categories WHERE id = ?`, [id]);
        return res.status(200).json({
            success: true,
            message: 'Kategori berhasil diperbarui',
            data: rows[0],
        });
    }
    catch (error) {
        console.error('Gagal memperbarui kategori:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui kategori' });
    }
};
exports.updateCategory = updateCategory;
const deleteCategory = async (req, res) => {
    try {
        const [result] = await database_js_1.default.query('DELETE FROM categories WHERE id = ?', [Number(req.params.id)]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Kategori berhasil dihapus' });
    }
    catch (error) {
        if (hasErrorCode(error, 'ER_ROW_IS_REFERENCED_2')) {
            return res.status(409).json({
                success: false,
                message: 'Kategori masih digunakan oleh produk',
            });
        }
        console.error('Gagal menghapus kategori:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus kategori' });
    }
};
exports.deleteCategory = deleteCategory;
const hasErrorCode = (error, code) => typeof error === 'object' && error !== null && 'code' in error && error.code === code;
