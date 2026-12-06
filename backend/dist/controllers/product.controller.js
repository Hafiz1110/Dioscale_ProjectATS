"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProduct = exports.updateProduct = exports.createProduct = exports.getProductById = exports.getProducts = void 0;
const cloudinary_js_1 = require("../config/cloudinary.js");
const database_js_1 = __importDefault(require("../database/database.js"));
const productSelect = `
  SELECT p.id, p.category_id, c.categories_name AS category_name, p.product_name,
         p.description_text, p.price, p.image_url, p.stock, p.created_at
  FROM products p
  INNER JOIN categories c ON c.id = p.category_id
`;
const getProducts = async (req, res) => {
    try {
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        const categoryId = typeof req.query.category_id === 'string'
            ? Number(req.query.category_id)
            : undefined;
        const conditions = [];
        const values = [];
        if (search) {
            conditions.push('(p.product_name LIKE ? OR p.description_text LIKE ?)');
            values.push(`%${search}%`, `%${search}%`);
        }
        if (categoryId !== undefined) {
            if (!Number.isSafeInteger(categoryId) || categoryId < 1) {
                return res.status(400).json({ success: false, message: 'ID kategori tidak valid' });
            }
            conditions.push('p.category_id = ?');
            values.push(categoryId);
        }
        const [rows] = await database_js_1.default.query(`${productSelect} ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
       ORDER BY p.id DESC`, values);
        return res.status(200).json({ success: true, total: rows.length, data: rows });
    }
    catch (error) {
        console.error('Gagal mengambil produk:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil produk' });
    }
};
exports.getProducts = getProducts;
const getProductById = async (req, res) => {
    try {
        const [rows] = await database_js_1.default.query(`${productSelect} WHERE p.id = ?`, [
            Number(req.params.id),
        ]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        return res.status(200).json({ success: true, data: rows[0] });
    }
    catch (error) {
        console.error('Gagal mengambil detail produk:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil detail produk' });
    }
};
exports.getProductById = getProductById;
const createProduct = async (req, res) => {
    let uploadedImageUrl = null;
    try {
        const input = req.body;
        if (req.file) {
            uploadedImageUrl = await (0, cloudinary_js_1.uploadProductImage)(req.file.buffer);
        }
        const imageUrl = uploadedImageUrl ?? input.image_url ?? null;
        const [result] = await database_js_1.default.query(`INSERT INTO products
       (category_id, product_name, description_text, price, image_url, stock)
       VALUES (?, ?, ?, ?, ?, ?)`, [
            input.category_id,
            input.product_name,
            input.description_text ?? null,
            input.price,
            imageUrl,
            input.stock,
        ]);
        return res.status(201).json({
            success: true,
            message: 'Produk berhasil dibuat',
            data: { id: result.insertId, ...input, image_url: imageUrl },
        });
    }
    catch (error) {
        await cleanupProductImage(uploadedImageUrl);
        if (hasErrorCode(error, 'ER_NO_REFERENCED_ROW_2')) {
            return res.status(400).json({ success: false, message: 'Kategori tidak ditemukan' });
        }
        console.error('Gagal membuat produk:', error);
        return res.status(500).json({ success: false, message: 'Gagal membuat produk' });
    }
};
exports.createProduct = createProduct;
const updateProduct = async (req, res) => {
    let uploadedImageUrl = null;
    try {
        const id = Number(req.params.id);
        const [existing] = await database_js_1.default.query('SELECT id, image_url FROM products WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        const fields = req.body;
        const columns = {
            category_id: 'category_id',
            product_name: 'product_name',
            description_text: 'description_text',
            price: 'price',
            image_url: 'image_url',
            stock: 'stock',
        };
        const updates = Object.keys(fields).filter((field) => !(req.file && field === 'image_url'));
        const assignments = updates.map((field) => `${columns[field]} = ?`);
        const values = updates.map((field) => fields[field]);
        if (req.file) {
            uploadedImageUrl = await (0, cloudinary_js_1.uploadProductImage)(req.file.buffer);
            assignments.push('image_url = ?');
            values.push(uploadedImageUrl);
        }
        const [result] = await database_js_1.default.query(`UPDATE products SET ${assignments.join(', ')} WHERE id = ?`, [...values, id]);
        if (result.affectedRows === 0 && !req.file && updates.length === 0) {
            return res.status(400).json({ success: false, message: 'Tidak ada perubahan produk' });
        }
        if (req.file || Object.hasOwn(fields, 'image_url')) {
            await cleanupProductImage(existing[0].image_url);
        }
        const [rows] = await database_js_1.default.query(`${productSelect} WHERE p.id = ?`, [id]);
        return res.status(200).json({
            success: true,
            message: 'Produk berhasil diperbarui',
            data: rows[0],
        });
    }
    catch (error) {
        await cleanupProductImage(uploadedImageUrl);
        if (hasErrorCode(error, 'ER_NO_REFERENCED_ROW_2')) {
            return res.status(400).json({ success: false, message: 'Kategori tidak ditemukan' });
        }
        console.error('Gagal memperbarui produk:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui produk' });
    }
};
exports.updateProduct = updateProduct;
const deleteProduct = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const [existing] = await database_js_1.default.query('SELECT id, image_url FROM products WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        const [result] = await database_js_1.default.query('DELETE FROM products WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        await cleanupProductImage(existing[0].image_url);
        return res.status(200).json({ success: true, message: 'Produk berhasil dihapus' });
    }
    catch (error) {
        console.error('Gagal menghapus produk:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus produk' });
    }
};
exports.deleteProduct = deleteProduct;
const hasErrorCode = (error, code) => typeof error === 'object' && error !== null && 'code' in error && error.code === code;
const cleanupProductImage = async (imageUrl) => {
    if (!imageUrl)
        return;
    try {
        await (0, cloudinary_js_1.deleteProductImage)(imageUrl);
    }
    catch (error) {
        console.error('Gagal membersihkan gambar produk di Cloudinary:', error);
    }
};
