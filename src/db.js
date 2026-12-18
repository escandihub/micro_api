require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

// Crea la tabla si no existe (modelo: status, link_img, link)
async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      status TINYINT(1) NOT NULL DEFAULT 1,
      show TINYINT(1) NOT NULL DEFAULT 1,
      link_web TEXT NOT NULL,
      link_mobile TEXT NOT NULL,
      link_URL TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4
  `);
}

module.exports = { pool, init };
