import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Verificare rapidă la pornirea serverului
export async function testDbConnection() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT NOW() AS timp_server');
    console.log(`Conectat la PostgreSQL (${res.rows[0].timp_server})`);
  } finally {
    client.release();
  }
}