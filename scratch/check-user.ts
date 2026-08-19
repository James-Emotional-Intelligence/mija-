import mysql from 'mysql2/promise';

async function check() {
  try {
    const conn = await mysql.createConnection({
      host: '127.0.0.1',
      port: 3306,
      user: 'mija_app',
      password: 'MatKhauCuaBanRatManh123!',
      database: 'mija_db'
    });
    const [rows] = await conn.query('SELECT USER(), CURRENT_USER();');
    console.log('User and Current User:', rows);
    await conn.end();
  } catch (err: any) {
    console.log('Error:', err.message);
  }
}

check();
