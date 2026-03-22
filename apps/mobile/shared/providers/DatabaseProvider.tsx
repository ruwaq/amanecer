import { type ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { db } from "@amanecer/db/client";
import {
  affirmationCategories,
  affirmations,
  gratitudePrompts,
} from "@amanecer/db/schema";
import { SEED_AFFIRMATIONS, SEED_CATEGORIES, SEED_PROMPTS } from "@amanecer/db/seed";
import { ulid } from "@amanecer/shared-utils";
import { Preferences } from "../services/storage";
import { colors } from "@amanecer/ui";
import { sql } from "drizzle-orm";

const CURRENT_SEED_VERSION = 1;

async function runMigrations(): Promise<void> {
  // Create tables if they don't exist (using Drizzle push)
  // In production, use proper migration files
  await db.run(sql`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT,
    display_name TEXT,
    avatar_uri TEXT,
    chronotype TEXT DEFAULT 'intermediate',
    timezone TEXT NOT NULL DEFAULT 'UTC',
    language TEXT NOT NULL DEFAULT 'es',
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER DEFAULT (unixepoch()),
    deleted_at INTEGER,
    synced_at INTEGER
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS affirmation_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (unixepoch())
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS affirmations (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    text TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'builtin',
    category_id TEXT NOT NULL REFERENCES affirmation_categories(id),
    language TEXT NOT NULL DEFAULT 'es',
    is_favorite INTEGER NOT NULL DEFAULT 0,
    view_count INTEGER NOT NULL DEFAULT 0,
    last_viewed_at INTEGER,
    created_at INTEGER DEFAULT (unixepoch())
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS gratitude_prompts (
    id TEXT PRIMARY KEY,
    text TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'builtin',
    category TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'es',
    times_used INTEGER NOT NULL DEFAULT 0,
    last_used_at INTEGER,
    created_at INTEGER DEFAULT (unixepoch())
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS gratitude_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    content TEXT NOT NULL,
    mood INTEGER,
    prompt_id TEXT REFERENCES gratitude_prompts(id),
    photo_uris TEXT NOT NULL DEFAULT '[]',
    voice_note_uri TEXT,
    tags TEXT NOT NULL DEFAULT '[]',
    is_encrypted INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER DEFAULT (unixepoch()),
    deleted_at INTEGER,
    synced_at INTEGER
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS alarms (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    hour INTEGER NOT NULL,
    minute INTEGER NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    label TEXT NOT NULL DEFAULT '',
    days_of_week TEXT NOT NULL DEFAULT '[]',
    sound_uri TEXT,
    vibrate INTEGER NOT NULL DEFAULT 1,
    captcha_type TEXT NOT NULL DEFAULT 'affirmation_write',
    smart_wake_window INTEGER NOT NULL DEFAULT 30,
    gradual_volume INTEGER NOT NULL DEFAULT 1,
    gradual_volume_minutes INTEGER NOT NULL DEFAULT 5,
    snooze_duration INTEGER NOT NULL DEFAULT 9,
    max_snoozes INTEGER NOT NULL DEFAULT 3,
    next_trigger_at INTEGER,
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER DEFAULT (unixepoch())
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS mood_records (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    level INTEGER NOT NULL,
    note TEXT,
    context TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  )`);

  await db.run(sql`CREATE TABLE IF NOT EXISTS streaks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    feature TEXT NOT NULL,
    current_days INTEGER NOT NULL DEFAULT 0,
    longest_days INTEGER NOT NULL DEFAULT 0,
    last_active_date TEXT,
    garden_level INTEGER NOT NULL DEFAULT 0,
    garden_stage TEXT NOT NULL DEFAULT 'seed',
    grace_days_used INTEGER NOT NULL DEFAULT 0,
    max_grace_days INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER DEFAULT (unixepoch())
  )`);
}

async function seedData(): Promise<void> {
  const lastVersion = Preferences.getLastSeedVersion();
  if (lastVersion >= CURRENT_SEED_VERSION) return;

  // Seed categories
  for (const cat of SEED_CATEGORIES) {
    await db
      .insert(affirmationCategories)
      .values({
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        sortOrder: cat.sortOrder,
      })
      .onConflictDoNothing();
  }

  // Seed affirmations
  for (const aff of SEED_AFFIRMATIONS) {
    await db
      .insert(affirmations)
      .values({
        id: ulid(),
        text: aff.text,
        categoryId: aff.categoryId,
        source: "builtin",
        language: "es",
      })
      .onConflictDoNothing();
  }

  // Seed prompts
  for (const prompt of SEED_PROMPTS) {
    await db
      .insert(gratitudePrompts)
      .values({
        id: ulid(),
        text: prompt.text,
        category: prompt.category,
        source: "builtin",
        language: "es",
      })
      .onConflictDoNothing();
  }

  Preferences.setLastSeedVersion(CURRENT_SEED_VERSION);
}

type DbState = "loading" | "ready" | "error";

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DbState>("loading");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    async function init() {
      try {
        await runMigrations();
        await seedData();
        setState("ready");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown database error";
        setError(msg);
        setState("error");
      }
    }
    init();
  }, []);

  if (state === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.amber[500]} />
      </View>
    );
  }

  if (state === "error") {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Error al iniciar la base de datos</Text>
        <Text style={styles.errorDetail}>{error}</Text>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
    padding: 24,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  errorDetail: {
    color: "#888",
    fontSize: 14,
    textAlign: "center",
  },
});
