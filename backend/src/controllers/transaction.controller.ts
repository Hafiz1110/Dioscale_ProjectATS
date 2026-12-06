import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../database/database.js';

interface TransactionRow extends RowDataPacket {
  id: number;
  order_id: number;
  user_id: number;
  amount: string;
  payment_method: string | null;
  payment_status: 'pending' | 'success' | 'failed';
  paid_at: Date | null;
  created_at: Date;
}

interface OrderPaymentRow extends RowDataPacket {
  id: number;
  user_id: number;
  price: number | null;
}

const transactionSelect = `
  SELECT t.id, t.order_id, o.user_id, t.amount, t.payment_method,
         t.payment_status, t.paid_at, t.created_at
  FROM transactions t INNER JOIN orders o ON o.id = t.order_id
`;

export const getTransactions = async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<TransactionRow[]>(
      `${transactionSelect} ORDER BY t.created_at DESC`
    );
    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    console.error('Gagal mengambil transaksi:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil transaksi' });
  }
};

export const createTransaction = async (req: Request, res: Response) => {
  try {
    const orderId = Number(req.params.id);
    const [orders] = await pool.query<OrderPaymentRow[]>(
      'SELECT id, user_id, price FROM orders WHERE id = ?',
      [orderId]
    );
    const order = orders[0];
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    if (req.authUser?.role !== 'admin' && order.user_id !== req.authUser?.id) {
      return res.status(403).json({ success: false, message: 'Akses ke pesanan ini ditolak' });
    }
    const input = req.body as { amount?: number; payment_method?: string | null };
    const amount = order.price ?? input.amount;
    if (amount === null || amount === undefined || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Jumlah pembayaran wajib diisi untuk pesanan tanpa harga',
      });
    }
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO transactions (order_id, amount, payment_method, payment_status)
       VALUES (?, ?, ?, 'pending')`,
      [orderId, amount, input.payment_method ?? null]
    );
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
  } catch (error) {
    console.error('Gagal membuat transaksi:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat transaksi' });
  }
};

export const updateTransactionStatus = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { payment_status: status } = req.body as {
      payment_status: 'pending' | 'success' | 'failed';
    };
    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE transactions
       SET payment_status = ?,
           paid_at = CASE
             WHEN ? = 'success' THEN COALESCE(paid_at, CURRENT_TIMESTAMP)
             ELSE NULL
           END
       WHERE id = ?`,
      [status, status, id]
    );
    if (result.affectedRows === 0) {
      const [existing] = await pool.query<TransactionRow[]>(
        'SELECT id FROM transactions WHERE id = ?',
        [id]
      );
      if (existing.length === 0) {
        return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan' });
      }
    }
    const [rows] = await pool.query<TransactionRow[]>(
      `${transactionSelect} WHERE t.id = ?`,
      [id]
    );
    return res.status(200).json({
      success: true,
      message: 'Status pembayaran berhasil diperbarui',
      data: rows[0],
    });
  } catch (error) {
    console.error('Gagal memperbarui status transaksi:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui status transaksi',
    });
  }
};
