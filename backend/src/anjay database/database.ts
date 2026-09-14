import mysql from 'mysql2/promise';


const connect = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'db_blog_app',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default connect;
