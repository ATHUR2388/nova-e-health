import fs from 'fs';
import path from 'path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Check if node:sqlite is available in Node 22+
let dbInstance: any = null;
let isNodeSqlite = false;

try {
  // Try loading native node:sqlite
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = path.join(process.cwd(), 'nova_ehealth.db');
  dbInstance = new DatabaseSync(dbPath);
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  isNodeSqlite = true;
  console.log('Successfully initialized native node:sqlite database at:', dbPath);
} catch (err) {
  console.log('node:sqlite not available, falling back to sql.js WASM SQLite engine:', (err as Error).message);
}

// Fallback using sql.js if native node:sqlite is not active
let initSqlJs: any = null;
let sqlJsDb: any = null;
const dbFilePath = path.join(process.cwd(), 'nova_ehealth.db');

async function getSqlJsDb() {
  if (sqlJsDb) return sqlJsDb;
  if (!initSqlJs) {
    initSqlJs = require('sql.js');
  }
  const SQL = await initSqlJs();
  let buffer: Buffer | null = null;
  if (fs.existsSync(dbFilePath)) {
    buffer = fs.readFileSync(dbFilePath);
  }
  sqlJsDb = buffer ? new SQL.Database(buffer) : new SQL.Database();
  return sqlJsDb;
}

function saveSqlJsDb() {
  if (sqlJsDb) {
    const data = sqlJsDb.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbFilePath, buffer);
  }
}

export async function executeSql(sql: string) {
  if (isNodeSqlite && dbInstance) {
    dbInstance.exec(sql);
    return;
  }
  const db = await getSqlJsDb();
  db.run(sql);
  saveSqlJsDb();
}

export async function queryAll<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (isNodeSqlite && dbInstance) {
    const stmt = dbInstance.prepare(sql);
    return stmt.all(...params) as T[];
  }
  const db = await getSqlJsDb();
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function runQuery(sql: string, params: any[] = []): Promise<{ lastInsertRowid: number | bigint; changes: number }> {
  if (isNodeSqlite && dbInstance) {
    const stmt = dbInstance.prepare(sql);
    const result = stmt.run(...params);
    return {
      lastInsertRowid: result.lastInsertRowid ?? 0,
      changes: result.changes ?? 0,
    };
  }
  const db = await getSqlJsDb();
  db.run(sql, params);
  saveSqlJsDb();
  const res = db.exec("SELECT last_insert_rowid() as id, changes() as cnt");
  let lastInsertRowid = 0;
  let changes = 0;
  if (res && res[0] && res[0].values && res[0].values[0]) {
    lastInsertRowid = res[0].values[0][0] as number;
    changes = res[0].values[0][1] as number;
  }
  return { lastInsertRowid, changes };
}
