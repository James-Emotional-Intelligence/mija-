import fs from 'fs';
import path from 'path';
import { getScriptDbConnection } from './db-client';

async function migrate() {
  console.log('🚀 Running MySQL Migrations...');
  const connection = await getScriptDbConnection(false);

  try {
    // 1. Create migration log table if not exists
    await connection.query(`
      CREATE TABLE IF NOT EXISTS migrations_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        run_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Fetch ran migrations
    const [rows]: any = await connection.query('SELECT name FROM migrations_log ORDER BY id ASC');
    const ranMigrations = new Set<string>(rows.map((row: any) => row.name));

    // 3. Scan migrations directory
    const migrationsDir = path.resolve('database/migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('No migrations directory found.');
      return;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(
        (file) =>
          file.endsWith('.sql') &&
          !file.endsWith('.rollback.sql')
      )
      .sort();

    let executedCount = 0;

    for (const file of files) {
      if (ranMigrations.has(file)) {
        continue;
      }

      console.log(`Executing migration: ${file}...`);
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');

      // Execute SQL content
      await connection.query(sql);

      // Log migration run
      await connection.query('INSERT INTO migrations_log (name) VALUES (?)', [file]);
      console.log(`✅ Migration ${file} successfully completed!`);
      executedCount++;
    }

    if (executedCount === 0) {
      console.log('✨ Database is already up to date. No pending migrations.');
    } else {
      console.log(`🎉 Migrated ${executedCount} file(s) successfully!`);
    }

  } catch (error: any) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

migrate();
