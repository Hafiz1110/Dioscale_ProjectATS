import app from './app.js';
import pool from './anjay database/database.js';

const PORT = 3000;

const startServer = async () => {
  try {
    const connection = await pool.getConnection();
    console.log(' Terhubung ke database MySQL');
    connection.release();

    app.listen(PORT, () => {
      console.log(` yey nyala 🗿🗿🗿🗿🗿🗿🗿 http://localhost:${PORT}`);
    });
  } catch (error: any) {
    console.error(' yaelah gagal segal cok', error.message);
    console.log('Pastikan MySQL aktif dan database db_blog_app sudah dibuat.');
  }
};

startServer();
