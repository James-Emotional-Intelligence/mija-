import { getScriptDbConnection } from './db-client';

async function checkDb() {
  console.log('🔍 Probing database connection...');
  try {
    const conn = await getScriptDbConnection();
    
    // 1. Connection check
    const [select1] = await conn.query('SELECT 1 as result;');
    console.log('✅ Connection test (SELECT 1): Success!');

    // 2. Database Name check
    const [dbNameRows]: any[] = await conn.query('SELECT DATABASE() as db;');
    const currentDb = dbNameRows[0]?.db || 'unknown';
    console.log(`✅ Selected database: "${currentDb}"`);

    // 3. Migration status check
    const [migrations]: any[] = await conn.query('SELECT name, run_at FROM migrations_log ORDER BY id;');
    console.log(`✅ Applied migrations count: ${migrations.length}`);
    for (const m of migrations) {
      console.log(`  • ${m.name} (Applied at: ${new Date(m.run_at).toLocaleString()})`);
    }

    console.log('\n🎉 MySQL Database status: HEALTHY');
    await conn.end();
  } catch (error: any) {
    console.error('\n❌ DATABASE CONNECTION FAILED!');
    console.error('Error Code:', error.code || 'UNKNOWN');
    console.error('Error Message:', error.message);
    
    console.log('\n💡 Actionable Troubleshooting suggestions:');
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('  -> ACCESS DENIED: Check your MYSQL_USERNAME and MYSQL_PASSWORD in ".dev.vars".');
      console.log('  -> Ensure the MySQL user exists and has permission for this host (localhost vs 127.0.0.1).');
      console.log('  -> You can run "create_user.sql" in MySQL Workbench or PHPMyAdmin to initialize permissions.');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('  -> CONNECTION REFUSED: Ensure that your local MySQL server is running (check MySQL80 service).');
      console.log('  -> Check that your MYSQL_HOST and MYSQL_PORT match the server config.');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('  -> DATABASE NOT FOUND: Ensure that the database specified in MYSQL_DATABASE exists.');
      console.log('  -> You can create it manually or run migrations to create it: npm run db:migrate');
    } else {
      console.log('  -> Please check the environment variables in ".dev.vars" and ensure your local MySQL server is configured correctly.');
    }
    process.exit(1);
  }
}

checkDb();
