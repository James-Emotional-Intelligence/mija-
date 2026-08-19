import fs from 'fs';
import path from 'path';
import { getScriptDbConnection } from './db-client';

async function rollback() {
  console.log('↩️ Rolling back latest migration...');
  const connection = await getScriptDbConnection();

  try {
    // 1. Get the last executed migration
    const [rows]: any = await connection.query('SELECT name FROM migrations_log ORDER BY id DESC LIMIT 1');
    if (rows.length === 0) {
      console.log('No migrations found to rollback.');
      return;
    }

    const lastMigrationName = rows[0].name;
    console.log(`Last migration run was: ${lastMigrationName}`);

    // Look for matching rollback SQL file, e.g. 0001_initial_schema.rollback.sql
    const rollbackFileName = lastMigrationName.replace('.sql', '.rollback.sql');
    const rollbackPath = path.resolve('database/migrations', rollbackFileName);

    if (fs.existsSync(rollbackPath)) {
      console.log(`Executing rollback file: ${rollbackFileName}...`);
      const sql = fs.readFileSync(rollbackPath, 'utf8');
      await connection.query(sql);
      console.log(`✅ Rollback query completed.`);
    } else {
      console.log(`⚠️ No rollback file found at ${rollbackPath}. Manual intervention required if you want to undo changes.`);
    }

    // Always remove from the migrations log since the user requested rollback
    await connection.query('DELETE FROM migrations_log WHERE name = ?', [lastMigrationName]);
    console.log(`🗑️ Removed ${lastMigrationName} from migrations log.`);

  } catch (error: any) {
    console.error('❌ Rollback failed:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

rollback();
