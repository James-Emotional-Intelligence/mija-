import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createConnection } from 'mysql2/promise';

const rootDir = process.cwd();

async function runPreflight() {
  console.log('🔍 Running MIJA Dev Preflight Checks...\n');

  // 1. Check Node.js version
  const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
  if (nodeMajor < 18) {
    console.error(`❌ Node.js version ${process.version} is not supported. Please use Node.js >= 18.`);
    process.exit(1);
  }
  console.log(`✅ Node.js version: ${process.version}`);

  // 2. Check .dev.vars file
  const devVarsPath = path.join(rootDir, '.dev.vars');
  if (!fs.existsSync(devVarsPath)) {
    console.error('❌ Missing .dev.vars file in root directory!');
    console.error('👉 Copy .dev.vars.example to .dev.vars and update credentials.');
    process.exit(1);
  }

  const envConfig = dotenv.parse(fs.readFileSync(devVarsPath));
  const requiredKeys = ['SESSION_SECRET', 'JWT_SECRET', 'MYSQL_HOST', 'MYSQL_DATABASE', 'MYSQL_USERNAME', 'MYSQL_PASSWORD'];
  const missingKeys = requiredKeys.filter((key) => !envConfig[key]);

  if (missingKeys.length > 0) {
    console.error(`❌ Missing required keys in .dev.vars: ${missingKeys.join(', ')}`);
    process.exit(1);
  }
  console.log('✅ Configuration (.dev.vars): OK');

  // 3. Check MySQL Database Connection & Authentication
  const host = envConfig.MYSQL_HOST || '127.0.0.1';
  const port = parseInt(envConfig.MYSQL_PORT || '3306', 10);
  const user = envConfig.MYSQL_USERNAME || '';
  const database = envConfig.MYSQL_DATABASE || '';
  const password = envConfig.MYSQL_PASSWORD || '';

  let conn;
  try {
    conn = await createConnection({
      host,
      port,
      user,
      password,
      database,
      connectTimeout: 5000,
    });
    console.log(`✅ MySQL Connection (${user}@${host}:${port}/${database}): CONNECTED`);
  } catch (err) {
    console.error('\n============================================================');
    console.error('❌ MIJA DATABASE PREFLIGHT ERROR');
    console.error('============================================================');
    if (err.code === 'ER_ACCESS_DENIED_ERROR' || err.errno === 1045) {
      console.error(`MIJA database authentication failed.`);
      console.error(`User: ${user}`);
      console.error(`Host: ${host}`);
      console.error(`Database: ${database}`);
      console.error(`Error: ${err.message}`);
      console.error(`\nRun: npm run db:check`);
      console.error(`See docs/MYSQL_SETUP_VI.md for details.`);
    } else if (err.code === 'ECONNREFUSED') {
      console.error(`Cannot connect to MySQL server at ${host}:${port}.`);
      console.error(`Please ensure MySQL service is running on your machine.`);
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.error(`Database "${database}" does not exist on MySQL host ${host}.`);
      console.error(`Please create the database or run migrations.`);
    } else {
      console.error(`Database connection failure: ${err.message} (Code: ${err.code})`);
    }
    console.error('============================================================\n');
    process.exit(1);
  }

  // 4. Verify Critical Schema
  try {
    await conn.query('SELECT COUNT(*) FROM users');
    await conn.query('SELECT COUNT(*) FROM sessions');
    console.log('✅ Database Schema Check (users, sessions): OK');
  } catch (err) {
    console.error(`❌ Database schema check failed: ${err.message}`);
    console.error('👉 Run "npm run db:migrate" to apply missing migrations.');
    await conn.end();
    process.exit(1);
  }

  await conn.end();
  console.log('\n🎉 ALL PREFLIGHT CHECKS PASSED SUCCESSFULLY!\n');
}

runPreflight().catch((err) => {
  console.error('❌ Preflight check crashed:', err);
  process.exit(1);
});
