import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

const { Client } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const setupDatabase = async () => {
  console.log('====================================================');
  console.log('🚀 Gym Management System - PostgreSQL Initializer');
  console.log('====================================================');

  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '5433', 10);
  const user = process.env.DB_USER || 'postgres';
  const password = process.env.DB_PASSWORD || 'postgres';
  const database = process.env.DB_NAME || 'gym_db';

  console.log(`Connecting to PostgreSQL Server at ${host}:${port} as user "${user}"...`);

  // 1. Connect to default 'postgres' database first to ensure 'gym_db' exists
  let adminClient = new Client({
    host,
    port,
    user,
    password,
    database: 'postgres',
  });

  try {
    await adminClient.connect();
    console.log('✅ Connected to PostgreSQL Server!');

    const dbCheck = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [database]
    );

    if (dbCheck.rows.length === 0) {
      console.log(`Creating database "${database}"...`);
      await adminClient.query(`CREATE DATABASE "${database}"`);
      console.log(`Database "${database}" created.`);
    } else {
      console.log(`Database "${database}" already exists.`);
    }
  } catch (err) {
    console.error('Error connecting to postgres root database:', err.message);
  } finally {
    await adminClient.end();
  }

  // 2. Connect directly to gym_db
  let dbClient = new Client({
    host,
    port,
    user,
    password,
    database,
  });

  try {
    await dbClient.connect();
    console.log(` Connected to PostgreSQL Database "${database}"!`);

    // 3. Read SQL schema and seed file
    const sqlPath = path.resolve(__dirname, '../../database/gym_pg.sql');
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`SQL file not found at ${sqlPath}`);
    }

    console.log(` Reading PostgreSQL schema & seed queries from: ${sqlPath}`);
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    // 4. Generate fresh bcrypt hash for default admin password "admin123"
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash('admin123', salt);

    const processedSql = sqlContent.replace(
      /\$2a\$10\$7Z7Wk8kPv6vP\/3Z3q\.bUe\.jV9r6p0R1G5Z7V8bB9x0c1e2f3g4h5i/g,
      adminPasswordHash
    );

    console.log(' Executing schema, views, constraints, triggers, and sample data...');
    await dbClient.query(processedSql);

    console.log(` Database "${database}" initialized successfully with all 8 tables, views, triggers, and sample data!`);
    console.log('====================================================');
    console.log(' DEFAULT ADMIN CREDENTIALS:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    console.log('   Email:    admin@ironpulse.com');
    console.log('====================================================');
  } catch (error) {
    console.error(' Database setup failed:');
    console.error(`   Message: ${error.message}`);
    console.error('\nPlease verify PostgreSQL is running and check credentials in backend/.env');
    process.exit(1);
  } finally {
    await dbClient.end();
  }
};

setupDatabase();
