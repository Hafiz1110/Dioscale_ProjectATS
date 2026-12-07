import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { PoolConnection } from 'mysql2/promise';
import pool from '../database/database.js';

interface OrderRow extends RowDataPacket {
  id: number;
  user_id: number;
  username: string;
  product_id: number | null;
  product_name: string | null;
  project_name: string;
  description_text: string | null;
  scale: string | null;
  price: number | null;
  created_at: Date;
}

interface ProductPriceRow extends RowDataPacket {
  id: number;
  price: number;
  stock: number;
}

interface OrderImageRow extends RowDataPacket {
  id: number;
  order_id: number;
  image_url: string;
  uploaded_at: Date;
}

interface TransactionRow extends RowDataPacket {
  id: number;
  order_id: number;
  amount: string;
  payment_method: string | null;
  payment_status: 'pending' | 'success' | 'failed';
  paid_at: Date | null;
  created_at: Date;
}

const orderSelect = `
  SELECT o.id, o.user_id, u.username, o.product_id, p.product_name,
         o.project_name, o.description_text, o.scale, o.price, o.created_at
  FROM orders o
  INNER JOIN users u ON u.id = o.user_id
  LEFT JOIN products p ON p.id = o.product_id
`;

const canAccessOrder = (order: OrderRow, req: Request): boolean =>
  req.authUser?.role === 'admin' || order.user_id === req.authUser?.id;

export const getOrders = async (req: Request, res: Response) => {
  try {
    const admin = req.authUser?.role === 'admin';
    const [rows] = await pool.query<OrderRow[]>(
      `${orderSelect} ${admin ? '' : 'WHERE o.user_id = ?'} ORDER BY o.created_at DESC`,
      admin ? [] : [req.authUser?.id]
    );
    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    console.error('Gagal mengambil pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil pesanan' });
  }
};

export const getOrderById = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<OrderRow[]>(`${orderSelect} WHERE o.id = ?`, [
      Number(req.params.id),
    ]);
    const order = rows[0];
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    if (!canAccessOrder(order, req)) {
      return res.status(403).json({ success: false, message: 'Akses ke pesanan ini ditolak' });
    }
    const [images] = await pool.query<OrderImageRow[]>(
      `SELECT id, order_id, image_url, uploaded_at
       FROM order_images WHERE order_id = ? ORDER BY id`,
      [order.id]
    );
    const [transactions] = await pool.query<TransactionRow[]>(
      `SELECT id, order_id, amount, payment_method, payment_status, paid_at, created_at
       FROM transactions WHERE order_id = ? ORDER BY created_at DESC`,
      [order.id]
    );
    return res.status(200).json({
      success: true,
      data: { ...order, images, transactions },
    });
  } catch (error) {
    console.error('Gagal mengambil detail pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail pesanan' });
  }
};

export const createOrder = async (req: Request, res: Response) => {
  let connection: PoolConnection;
  try {
    connection = await pool.getConnection();
  } catch (error) {
    console.error('Gagal mendapatkan koneksi untuk membuat pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat pesanan' });
  }
  let transactionStarted = false;

  try {
    const input = req.body as CreateOrderInput;
    if (input.simulate_payment && !input.product_id) {
      return res.status(400).json({
        success: false,
        message: 'Pembayaran simulasi hanya tersedia untuk pembelian produk',
      });
    }
    await connection.beginTransaction();
    transactionStarted = true;

    let price = input.price ?? null;
    const quantity = input.quantity ?? 1;
    if (input.product_id !== undefined && input.product_id !== null) {
      const [products] = await connection.query<ProductPriceRow[]>(
        'SELECT id, price, stock FROM products WHERE id = ? FOR UPDATE',
        [input.product_id]
      );
      if (products.length === 0) {
        await connection.rollback();
        transactionStarted = false;
        return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
      }
      if (products[0].stock < quantity) {
        await connection.rollback();
        transactionStarted = false;
        return res.status(409).json({
          success: false,
          message: 'Stok produk tidak mencukupi',
        });
      }
      const totalPrice = products[0].price * quantity;
      if (!Number.isSafeInteger(totalPrice) || totalPrice > 2147483647) {
        await connection.rollback();
        transactionStarted = false;
        return res.status(400).json({
          success: false,
          message: 'Total harga pesanan melebihi batas',
        });
      }
      price = totalPrice;
      await connection.query<ResultSetHeader>(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [quantity, input.product_id]
      );
    }

    const [result] = await connection.query<ResultSetHeader>(
      `INSERT INTO orders (user_id, product_id, project_name, description_text, scale, price)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.authUser!.id,
        input.product_id ?? null,
        input.project_name,
        input.description_text ?? null,
        input.scale ?? null,
        price,
      ]
    );
    if (input.image_urls?.length) {
      const placeholders = input.image_urls.map(() => '(?, ?)').join(', ');
      const values = input.image_urls.flatMap((imageUrl) => [result.insertId, imageUrl]);
      await connection.query<ResultSetHeader>(
        `INSERT INTO order_images (order_id, image_url) VALUES ${placeholders}`,
        values
      );
    }
    if (input.simulate_payment) {
      await connection.query<ResultSetHeader>(
        `INSERT INTO transactions
           (order_id, amount, payment_method, payment_status, paid_at)
         VALUES (?, ?, 'Simulasi', 'success', CURRENT_TIMESTAMP)`,
        [result.insertId, price]
      );
    }
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({
      success: true,
      message: input.simulate_payment
        ? 'Pembelian simulasi berhasil'
        : 'Pesanan berhasil dibuat',
      data: {
        id: result.insertId,
        user_id: req.authUser!.id,
        product_id: input.product_id ?? null,
        project_name: input.project_name,
        description_text: input.description_text ?? null,
        scale: input.scale ?? null,
        price,
        ...(input.product_id != null ? { quantity } : {}),
        ...(input.simulate_payment ? { payment_status: 'success' } : {}),
        images: input.image_urls ?? [],
      },
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Gagal membatalkan pembuatan pesanan:', rollbackError);
      }
    }
    console.error('Gagal membuat pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat pesanan' });
  } finally {
    connection.release();
  }
};

export const deleteOrder = async (req: Request, res: Response) => {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM orders WHERE id = ?',
      [Number(req.params.id)]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    return res.status(200).json({ success: true, message: 'Pesanan berhasil dihapus' });
  } catch (error) {
    if (hasErrorCode(error, 'ER_ROW_IS_REFERENCED_2')) {
      return res.status(409).json({
        success: false,
        message: 'Pesanan memiliki transaksi dan tidak dapat dihapus',
      });
    }
    console.error('Gagal menghapus pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus pesanan' });
  }
};

export const addOrderImage = async (req: Request, res: Response) => {
  try {
    const orderId = Number(req.params.id);
    const [orders] = await pool.query<OrderRow[]>(
      'SELECT id, user_id FROM orders WHERE id = ?',
      [orderId]
    );
    if (!orders[0]) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    if (!canAccessOrder(orders[0], req)) {
      return res.status(403).json({ success: false, message: 'Akses ke pesanan ini ditolak' });
    }
    const { image_url: imageUrl } = req.body as { image_url: string };
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO order_images (order_id, image_url) VALUES (?, ?)',
      [orderId, imageUrl]
    );
    return res.status(201).json({
      success: true,
      message: 'Gambar berhasil ditambahkan',
      data: { id: result.insertId, order_id: orderId, image_url: imageUrl },
    });
  } catch (error) {
    console.error('Gagal menambahkan gambar pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan gambar pesanan' });
  }
};

export const deleteOrderImage = async (req: Request, res: Response) => {
  try {
    const imageId = Number(req.params.id);
    const [images] = await pool.query<(OrderImageRow & { user_id: number })[]>(
      `SELECT i.id, i.order_id, i.image_url, i.uploaded_at, o.user_id
       FROM order_images i INNER JOIN orders o ON o.id = i.order_id
       WHERE i.id = ?`,
      [imageId]
    );
    const image = images[0];
    if (!image) {
      return res.status(404).json({ success: false, message: 'Gambar tidak ditemukan' });
    }
    if (req.authUser?.role !== 'admin' && image.user_id !== req.authUser?.id) {
      return res.status(403).json({ success: false, message: 'Akses ke gambar ini ditolak' });
    }
    await pool.query<ResultSetHeader>('DELETE FROM order_images WHERE id = ?', [imageId]);
    return res.status(200).json({ success: true, message: 'Gambar berhasil dihapus' });
  } catch (error) {
    console.error('Gagal menghapus gambar pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus gambar pesanan' });
  }
};

interface CreateOrderInput {
  product_id?: number | null;
  project_name: string;
  quantity?: number;
  simulate_payment?: boolean;
  description_text?: string | null;
  scale?: string | null;
  price?: number | null;
  image_urls?: string[];
}

const hasErrorCode = (error: unknown, code: string): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === code;
