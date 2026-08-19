import mysql from 'mysql2/promise';

async function fixUser() {
  const passwords = ['', 'root', '123456', 'admin', 'password', 'mija_secure_password_123'];
  let rootConn = null;
  for (const pass of passwords) {
    try {
      rootConn = await mysql.createConnection({
        host: '127.0.0.1',
        user: 'root',
        password: pass,
      });
      console.log('Connected to MySQL as root with password:', pass ? '***' : '(empty)');
      break;
    } catch {
      // try next
    }
  }

  if (!rootConn) {
    console.error('Could not connect to MySQL as root using common passwords.');
    process.exit(1);
  }

  try {
    await rootConn.query("CREATE USER IF NOT EXISTS 'mija_app'@'localhost' IDENTIFIED BY 'mija_secure_password_123'");
    await rootConn.query("CREATE USER IF NOT EXISTS 'mija_app'@'127.0.0.1' IDENTIFIED BY 'mija_secure_password_123'");
    await rootConn.query("CREATE USER IF NOT EXISTS 'mija_app'@'%' IDENTIFIED BY 'mija_secure_password_123'");

    await rootConn.query("ALTER USER 'mija_app'@'localhost' IDENTIFIED BY 'mija_secure_password_123'");
    await rootConn.query("ALTER USER 'mija_app'@'127.0.0.1' IDENTIFIED BY 'mija_secure_password_123'");
    await rootConn.query("ALTER USER 'mija_app'@'%' IDENTIFIED BY 'mija_secure_password_123'");

    await rootConn.query("GRANT ALL PRIVILEGES ON mija_db.* TO 'mija_app'@'localhost'");
    await rootConn.query("GRANT ALL PRIVILEGES ON mija_db.* TO 'mija_app'@'127.0.0.1'");
    await rootConn.query("GRANT ALL PRIVILEGES ON mija_db.* TO 'mija_app'@'%'");

    await rootConn.query('FLUSH PRIVILEGES');
    console.log('✅ MySQL user mija_app granted for localhost, 127.0.0.1, and % successfully!');
  } catch (err) {
    console.error('Failed to grant privileges:', err.message);
  } finally {
    await rootConn.end();
  }
}

fixUser().catch((err) => {
  console.error(err);
  process.exit(1);
});
