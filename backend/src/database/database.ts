import mysql from 'mysql2/promise';
import 'dotenv/config';

const connect = mysql.createPool({
  host: process.env.DB_HOST ,
  user: process.env.DB_USER ,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'db_dioscale',
  port: Number(process.env.DB_PORT || 10419),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default connect;
