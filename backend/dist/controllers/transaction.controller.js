"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateTransactionStatus = exports.createTransaction = exports.getTransactions = void 0;
const database_js_1 = __importDefault(require("../database/database.js"));
const transactionSelect = `
  SELECT t.id, t.order_id, o.user_id, t.amount, t.payment_method,
         t.payment_status, t.paid_at, t.created_at
  FROM transactions t INNER JOIN orders o ON o.id = t.order_id
`;
const getTransactions = async (_req, res) => {
    try {
        const [rows] = await database_js_1.default.query(`${transactionSelect} ORDER BY t.created_at DESC`);
        return res.status(200).json({ success: true, total: rows.length, data: rows });
    }
    catch (error) {
        console.error('Gagal mengambil transaksi:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil transaksi' });
    }
};
exports.getTransactions = getTransactions;
const createTransaction = async (req, res) => {
    try {
        const orderId = Number(req.params.id);
        const [orders] = await database_js_1.default.query('SELECT id, user_id, price FROM orders WHERE id = ?', [orderId]);
        const order = orders[0];
        if (!order) {
            return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
        }
        if (req.authUser?.role !== 'admin' && order.user_id !== req.authUser?.id) {
            return res.status(403).json({ success: false, message: 'Akses ke pesanan ini ditolak' });
        }
        const input = req.body;
        const amount = order.price ?? input.amount;
        if (amount === null || amount === undefined || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Jumlah pembayaran wajib diisi untuk pesanan tanpa harga',
            });
        }
        const [result] = await database_js_1.default.query(`INSERT INTO transactions (order_id, amount, payment_method, payment_status)
       VALUES (?, ?, ?, 'pending')`, [orderId, amount, input.payment_method ?? null]);
        return res.status(201).json({
            success: true,
            message: 'Transaksi berhasil dibuat',
            data: {
                id: result.insertId,
                order_id: orderId,
                amount,
                payment_method: input.payment_method ?? null,
                payment_status: 'pending',
            },
        });
    }
    catch (error) {
        console.error('Gagal membuat transaksi:', error);
        return res.status(500).json({ success: false, message: 'Gagal membuat transaksi' });
    }
};
exports.createTransaction = createTransaction;
const updateTransactionStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { payment_status: status } = req.body;
        const [result] = await database_js_1.default.query(`UPDATE transactions
       SET payment_status = ?,
           paid_at = CASE
             WHEN ? = 'success' THEN COALESCE(paid_at, CURRENT_TIMESTAMP)
             ELSE NULL
           END
       WHERE id = ?`, [status, status, id]);
        if (result.affectedRows === 0) {
            const [existing] = await database_js_1.default.query('SELECT id FROM transactions WHERE id = ?', [id]);
            if (existing.length === 0) {
                return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan' });
            }
        }
        const [rows] = await database_js_1.default.query(`${transactionSelect} WHERE t.id = ?`, [id]);
        return res.status(200).json({
            success: true,
            message: 'Status pembayaran berhasil diperbarui',
            data: rows[0],
        });
    }
    catch (error) {
        console.error('Gagal memperbarui status transaksi:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui status transaksi',
        });
    }
};
exports.updateTransactionStatus = updateTransactionStatus;
