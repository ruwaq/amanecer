import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema/index";

const DB_NAME = "amanecer.db";

const sqlite = openDatabaseSync(DB_NAME, {
  enableChangeListener: true,
});

// Enable WAL mode for better concurrent read/write performance
sqlite.execSync("PRAGMA journal_mode = WAL;");
sqlite.execSync("PRAGMA foreign_keys = ON;");

export const db = drizzle(sqlite, { schema });

export { sqlite };
