import fs from 'fs';
import path from 'path';
import { getScriptDbConnection } from './db-client';

async function status() {
  console.log('📊 MySQL Migration Status:');
  const connection = await getScriptDbConnection();

  try {
    // Check if migration table exists
    const [tableExists]: any = await connection.query(`
      SHOW TABLES LIKE 'migrations_log'
    `);

    const ranMigrations = new Map<string, string>();
    if (tableExists.length > 0) {
      const [rows]: any = await connection.query('SELECT name, run_at FROM migrations_log ORDER BY id ASC');
      for (const row of rows) {
        ranMigrations.set(row.name, new Date(row.run_at).toLocaleString());
      }
    }

    const migrationsDir = path.resolve('database/migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('No migrations directory found.');
      return;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql') && !file.endsWith('.rollback.sql'))
      .sort();

    console.log('\n%-40s %-20s %-20s', 'Migration Name', 'Status', 'Executed At');
    console.log('-'.repeat(85));

    for (const file of files) {
      const runAt = ranMigrations.get(file);
      const statusText = runAt ? '✅ Applied' : '⏳ Pending';
      const dateText = runAt || '-';
      
      console.log('%-40s %-20s %-20s', file, statusText, dateText);
    }
    console.log('');

  } catch (error: any) {
    console.error('❌ Status check failed:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

status();
