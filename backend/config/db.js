import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool, types } = pg;

// Type parsers to match MySQL behaviors:
// 1082: DATE -> Return as 'YYYY-MM-DD' string instead of Date object
types.setTypeParser(1082, (val) => val);
// 20: INT8 (BIGINT / COUNT) -> Return as JavaScript Number
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));
// 1700: NUMERIC/DECIMAL -> Return as JavaScript Number if valid
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));

export const pgPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5433', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'gym_db',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

const executeWrappedQuery = async (executor, sqlText, params = []) => {
  let text = sqlText.trim();
  const isInsert = /^INSERT\s+INTO/i.test(text);

  // Automatically map MySQL TIMEDIFF to PostgreSQL interval/text
  text = text.replace(/TIMEDIFF\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)/gi, '($1 - $2)::text');

  // Automatically append RETURNING * to INSERT statements if not present
  if (isInsert && !/RETURNING\s+/i.test(text)) {
    text = text.replace(/;?\s*$/, ' RETURNING *;');
  }

  // Convert MySQL '?' parameter markers to PostgreSQL '$1, $2, ...'
  let paramIndex = 1;
  const convertedSql = text.replace(/\?/g, () => `$${paramIndex++}`);

  const res = await executor.query(convertedSql, params);

  // For SELECT queries: return [rows, fields]
  if (!isInsert && !/^(UPDATE|DELETE)/i.test(text)) {
    return [res.rows, res.fields];
  }

  // For INSERT/UPDATE/DELETE queries: return [{ insertId, affectedRows, ... }, fields]
  let insertId = null;
  if (isInsert && res.rows.length > 0) {
    const firstRow = res.rows[0];
    const matchTable = text.match(/INSERT\s+INTO\s+["`]?([a-zA-Z0-9_]+)["`]?/i);
    const tableName = matchTable ? matchTable[1].toLowerCase() : '';

    if (tableName === 'memberships') {
      insertId = firstRow.membership_id;
    } else if (tableName === 'members') {
      insertId = firstRow.member_id;
    } else if (tableName === 'payments') {
      insertId = firstRow.payment_id;
    } else if (tableName === 'attendance') {
      insertId = firstRow.attendance_id;
    } else if (tableName === 'membership_plans' || tableName === 'plans') {
      insertId = firstRow.plan_id;
    } else if (tableName === 'trainers') {
      insertId = firstRow.trainer_id;
    } else if (tableName === 'admins') {
      insertId = firstRow.admin_id;
    } else if (tableName === 'audit_log') {
      insertId = firstRow.log_id;
    } else {
      insertId =
        firstRow.membership_id ||
        firstRow.member_id ||
        firstRow.payment_id ||
        firstRow.attendance_id ||
        firstRow.plan_id ||
        firstRow.trainer_id ||
        firstRow.admin_id ||
        firstRow.log_id ||
        Object.values(firstRow)[0];
    }
  }

  const resultMeta = {
    insertId,
    affectedRows: res.rowCount,
    rowCount: res.rowCount,
    rows: res.rows,
  };

  return [resultMeta, res.fields];
};

export const pool = {
  async query(sqlText, params = []) {
    return executeWrappedQuery(pgPool, sqlText, params);
  },

  async getConnection() {
    const client = await pgPool.connect();
    return {
      async query(sqlText, params = []) {
        return executeWrappedQuery(client, sqlText, params);
      },
      async beginTransaction() {
        await client.query('BEGIN');
      },
      async commit() {
        await client.query('COMMIT');
      },
      async rollback() {
        await client.query('ROLLBACK');
      },
      release() {
        client.release();
      },
    };
  },
};

export const testDbConnection = async () => {
  try {
    const client = await pgPool.connect();
    console.log('✅ Connected to PostgreSQL Database successfully!');
    client.release();
    return true;
  } catch (error) {
    console.error('❌ PostgreSQL Connection Failed:');
    console.error(`   Error Code: ${error.code || 'UNKNOWN'}`);
    console.error(`   Message: ${error.message}`);
    console.error('👉 TIP: Ensure PostgreSQL Server is running and credentials in backend/.env are correct.');
    console.error('👉 TIP: Run "npm run setup-db" in backend folder to initialize the database.');
    return false;
  }
};

export default pool;
