import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load both .env and .dev.vars (Wrangler environment variables)
dotenv.config();
if (fs.existsSync('.dev.vars')) {
  const devVars = dotenv.parse(fs.readFileSync('.dev.vars'));
  for (const k in devVars) {
    if (process.env[k] !== undefined) {
      continue;
    }
    process.env[k] = devVars[k];
  }
}

export async function getScriptDbConnection(createDatabaseIfMissing = false): Promise<mysql.Connection> {
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = parseInt(process.env.MYSQL_PORT || '3306', 10);
  const user = process.env.MYSQL_USERNAME || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'mija_db';

  try {
    // Connect without DB first to ensure DB exists if required
    if (createDatabaseIfMissing) {
      const conn = await mysql.createConnection({ host, port, user, password });
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
      await conn.end();
    }

    // Connect to actual database
    const conn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      database,
      multipleStatements: true, // Crucial for running multi-statement migration scripts
    });

    return conn;
  } catch (error: any) {
    console.error(`Database Connection Failed (host: ${host}, user: ${user}):`, error.message);
    process.exit(1);
  }
}
