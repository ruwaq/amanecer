import { drizzle, type ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";
import * as schema from "./schema/index";

const DB_NAME = "amanecer.db";

let _sqlite: SQLiteDatabase | null = null;
let _db: ExpoSQLiteDatabase<typeof schema> | null = null;

function getSqlite(): SQLiteDatabase {
  if (!_sqlite) {
    _sqlite = openDatabaseSync(DB_NAME);
    _sqlite.execSync("PRAGMA journal_mode = WAL;");
    _sqlite.execSync("PRAGMA foreign_keys = ON;");
  }
  return _sqlite;
}

export function getDb(): ExpoSQLiteDatabase<typeof schema> {
  if (!_db) {
    _db = drizzle(getSqlite(), { schema });
  }
  return _db;
}

// Backward-compatible exports (lazy getters)
export const db = new Proxy({} as ExpoSQLiteDatabase<typeof schema>, {
  get(_target, prop) {
    return (getDb() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

export const sqlite = new Proxy({} as SQLiteDatabase, {
  get(_target, prop) {
    return (getSqlite() as unknown as Record<string | symbol, unknown>)[prop];
  },
});
