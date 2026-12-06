import app from './app.js';
import pool from './database/database.js';

const PORT = Number(process.env.PORT || 3000);

const startServer = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Terhubung ke database MySQL');
    connection.release();

    app.listen(PORT, () => {
      console.log(`DioScale API listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Gagal terhubung ke database MySQL:', error);
    console.error('Pastikan MySQL aktif dan schema.sql sudah dijalankan.');
    process.exitCode = 1;
  }
};

startServer();
