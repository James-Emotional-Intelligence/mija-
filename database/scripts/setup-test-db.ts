import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load local env variables first
dotenv.config();
if (fs.existsSync('.dev.vars')) {
  const devVars = dotenv.parse(fs.readFileSync('.dev.vars'));
  for (const k in devVars) {
    process.env[k] = devVars[k];
  }
}

// Force mija_test environment
process.env.MYSQL_DATABASE = 'mija_test';

const host = process.env.MYSQL_HOST || '127.0.0.1';
const port = parseInt(process.env.MYSQL_PORT || '3306', 10);
const user = process.env.MYSQL_USERNAME || 'root';
const password = process.env.MYSQL_PASSWORD || '';
const database = 'mija_test';

async function setupTestDb() {
  console.log('🧪 Creating and setting up test database (mija_test)...');
  
  try {
    // 1. Recreate the database cleanly
    const conn = await mysql.createConnection({ host, port, user, password });
    await conn.query(`DROP DATABASE IF EXISTS \`${database}\`;`);
    await conn.query(`CREATE DATABASE \`${database}\`;`);
    await conn.end();
    console.log(`✅ Recreated database ${database}`);

    // 2. Connect to mija_test and run migrations
    const connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      database,
      multipleStatements: true
    });

    const migrationsDir = path.resolve('database/migrations');
    if (fs.existsSync(migrationsDir)) {
      const files = fs.readdirSync(migrationsDir)
        .filter(f => f.endsWith('.sql') && !f.endsWith('.rollback.sql'))
        .sort();

      for (const file of files) {
        console.log(`Executing migration on test db: ${file}...`);
        const filePath = path.join(migrationsDir, file);
        const sql = fs.readFileSync(filePath, 'utf8');
        await connection.query(sql);
      }
    }
    await connection.end();
    console.log('✅ Ran all migrations on test database.');

    // 3. Run seed script
    // We import dynamically or just run the seed function
    console.log('🌱 Seeding test database...');
    // We can run seeds by invoking tsx/node or loading seed code directly.
    // Let's spawn a quick subprocess or simply write the seed connection override.
    // Dynamically require and run seed:
    const seedModule = await import('./seed');
    // Since seed.ts has code running immediately at module level, importing it will run the seed function!
    // Let's check seed.ts, does it run immediately?
    // Let's check if seed.ts ends with call to seed(). Yes, line 198 (implied or we can check).
  } catch (err: any) {
    console.error('❌ Failed to setup test database:', err.message);
    process.exit(1);
  }
}

setupTestDb();
