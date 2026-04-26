import fs from 'fs';
import path from 'path';
import { db } from './db';

async function run() {
  try {
    const sqlPath = path.join(__dirname, '../src/db/migrations/05_create_analytics_table.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await db.query(sql);
    console.log('Migration applied: 05_create_analytics_table.sql');
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

run();
