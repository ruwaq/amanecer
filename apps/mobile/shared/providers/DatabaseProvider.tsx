import { type ReactNode, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";

import { db } from "@amanecer/db/client";
import {
  affirmationCategories,
  affirmations,
  gratitudePrompts,
} from "@amanecer/db/schema";
import { SEED_AFFIRMATIONS, SEED_CATEGORIES, SEED_PROMPTS } from "@amanecer/db/seed";
import { Preferences } from "../services/storage";
import { colors } from "@amanecer/ui";
import { sql } from "drizzle-orm";

const CURRENT_SEED_VERSION = 1;

async function runMigrations(): Promise<void> {
  const statements = [
    // Users
    sql`CREATE TABLE IF NOT EXISTS users (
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
    )`,

    // Affirmation categories
    sql`CREATE TABLE IF NOT EXISTS affirmation_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT (unixepoch())
    )`,

    // Affirmations
    sql`CREATE TABLE IF NOT EXISTS affirmations (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      text TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'builtin',
      category_id TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'es',
      is_favorite INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      last_viewed_at INTEGER,
      created_at INTEGER DEFAULT (unixepoch())
    )`,

    // Affirmation views
    sql`CREATE TABLE IF NOT EXISTS affirmation_views (
      id TEXT PRIMARY KEY,
      affirmation_id TEXT NOT NULL,
      surface TEXT NOT NULL,
      viewed_at INTEGER DEFAULT (unixepoch()),
      interacted INTEGER NOT NULL DEFAULT 0
    )`,

    // Gratitude prompts
    sql`CREATE TABLE IF NOT EXISTS gratitude_prompts (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'builtin',
      category TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'es',
      times_used INTEGER NOT NULL DEFAULT 0,
      last_used_at INTEGER,
      created_at INTEGER DEFAULT (unixepoch())
    )`,

    // Gratitude entries
    sql`CREATE TABLE IF NOT EXISTS gratitude_entries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      mood INTEGER,
      prompt_id TEXT,
      photo_uris TEXT NOT NULL DEFAULT '[]',
      voice_note_uri TEXT,
      tags TEXT NOT NULL DEFAULT '[]',
      is_encrypted INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch()),
      deleted_at INTEGER,
      synced_at INTEGER
    )`,

    // Alarms
    sql`CREATE TABLE IF NOT EXISTS alarms (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      hour INTEGER NOT NULL,
      minute INTEGER NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      label TEXT NOT NULL DEFAULT '',
      days_of_week TEXT NOT NULL DEFAULT '[]',
      sound_uri TEXT,
      vibrate INTEGER NOT NULL DEFAULT 1,
      captcha_type TEXT NOT NULL DEFAULT 'swipe',
      smart_wake_window INTEGER NOT NULL DEFAULT 30,
      gradual_volume INTEGER NOT NULL DEFAULT 1,
      gradual_volume_minutes INTEGER NOT NULL DEFAULT 5,
      snooze_duration INTEGER NOT NULL DEFAULT 9,
      max_snoozes INTEGER NOT NULL DEFAULT 3,
      max_volume REAL NOT NULL DEFAULT 1.0,
      next_trigger_at INTEGER,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,

    // Sleep sessions
    sql`CREATE TABLE IF NOT EXISTS sleep_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      sleep_score INTEGER,
      duration INTEGER,
      efficiency REAL,
      tracking_method TEXT NOT NULL DEFAULT 'accelerometer',
      notes TEXT,
      tags TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch()),
      deleted_at INTEGER,
      synced_at INTEGER
    )`,

    // Sleep phases
    sql`CREATE TABLE IF NOT EXISTS sleep_phases (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      type TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER NOT NULL,
      duration INTEGER NOT NULL
    )`,

    // Sleep audio events
    sql`CREATE TABLE IF NOT EXISTS sleep_audio_events (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      type TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      duration INTEGER NOT NULL DEFAULT 0,
      confidence REAL NOT NULL DEFAULT 0,
      audio_uri TEXT,
      transcription TEXT
    )`,

    // Sleep environment
    sql`CREATE TABLE IF NOT EXISTS sleep_environment (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      light_level REAL,
      noise_level REAL,
      temperature REAL
    )`,

    // Mood records
    sql`CREATE TABLE IF NOT EXISTS mood_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      level INTEGER NOT NULL,
      note TEXT,
      context TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch())
    )`,

    // Streaks
    sql`CREATE TABLE IF NOT EXISTS streaks (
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
    )`,

    // AI conversations
    sql`CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT 'general',
      summary TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,

    // AI messages
    sql`CREATE TABLE IF NOT EXISTS ai_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch())
    )`,

    // Tags
    sql`CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      icon TEXT,
      category TEXT NOT NULL
    )`,

    // Habits
    sql`CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT NOT NULL DEFAULT 'checkmark-circle',
      color TEXT NOT NULL DEFAULT '#F59E0B',
      frequency TEXT NOT NULL DEFAULT 'daily',
      custom_days TEXT NOT NULL DEFAULT '[]',
      target_per_day INTEGER NOT NULL DEFAULT 1,
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      reminder_hour INTEGER NOT NULL DEFAULT 8,
      reminder_minute INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      total_completions INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch()),
      deleted_at INTEGER,
      synced_at INTEGER
    )`,

    // Habit completions
    sql`CREATE TABLE IF NOT EXISTS habit_completions (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      completed_at INTEGER DEFAULT (unixepoch()),
      count INTEGER NOT NULL DEFAULT 1,
      note TEXT,
      created_at INTEGER DEFAULT (unixepoch())
    )`,

    // Settings
    sql`CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
    // ── Performance Indexes ─────────────────────────
    sql`CREATE INDEX IF NOT EXISTS idx_affirmations_category ON affirmations(category_id)`,
    sql`CREATE INDEX IF NOT EXISTS idx_affirmations_last_viewed ON affirmations(last_viewed_at)`,
    sql`CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_created ON gratitude_entries(user_id, created_at)`,
    sql`CREATE INDEX IF NOT EXISTS idx_alarms_user_enabled ON alarms(user_id, enabled)`,
    sql`CREATE INDEX IF NOT EXISTS idx_alarms_next_trigger ON alarms(next_trigger_at)`,
    sql`CREATE INDEX IF NOT EXISTS idx_sleep_sessions_user_created ON sleep_sessions(user_id, created_at)`,
    sql`CREATE INDEX IF NOT EXISTS idx_sleep_phases_session ON sleep_phases(session_id)`,
    sql`CREATE INDEX IF NOT EXISTS idx_habits_user_archived ON habits(user_id, is_archived)`,
    sql`CREATE INDEX IF NOT EXISTS idx_habit_completions_habit_date ON habit_completions(habit_id, completed_at)`,
    sql`CREATE INDEX IF NOT EXISTS idx_habit_completions_user ON habit_completions(user_id)`,
    sql`CREATE INDEX IF NOT EXISTS idx_mood_records_user_created ON mood_records(user_id, created_at)`,
    sql`CREATE INDEX IF NOT EXISTS idx_streaks_user_feature ON streaks(user_id, feature)`,
    sql`CREATE INDEX IF NOT EXISTS idx_affirmation_views_aff ON affirmation_views(affirmation_id)`,
    sql`CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON ai_messages(conversation_id)`,
    sql`CREATE INDEX IF NOT EXISTS idx_settings_user_key ON settings(user_id, key)`,

    // Schema version tracking
    sql`CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    sql`INSERT OR IGNORE INTO schema_migrations (version) VALUES (1)`,
  ];

  // Run all migrations atomically — if one fails, none apply
  await db.run(sql`BEGIN TRANSACTION`);
  try {
    for (const statement of statements) {
      await db.run(statement);
    }
    await db.run(sql`COMMIT`);
  } catch (e) {
    await db.run(sql`ROLLBACK`);
    throw e;
  }

  // Database maintenance (lightweight, safe to run on every startup)
  await db.run(sql`PRAGMA optimize`);
}

async function seedData(): Promise<void> {
  const lastVersion = Preferences.getLastSeedVersion();
  if (lastVersion >= CURRENT_SEED_VERSION) return;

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

  await Promise.all(
    SEED_AFFIRMATIONS.map((aff, i) =>
      db
        .insert(affirmations)
        .values({
          id: `aff_${i}`,
          text: aff.text,
          categoryId: aff.categoryId,
          source: "builtin",
          language: "es",
        })
        .onConflictDoNothing(),
    ),
  );

  await Promise.all(
    SEED_PROMPTS.map((prompt, i) =>
      db
        .insert(gratitudePrompts)
        .values({
          id: `prompt_${i}`,
          text: prompt.text,
          category: prompt.category,
          source: "builtin",
          language: "es",
        })
        .onConflictDoNothing(),
    ),
  );

  Preferences.setLastSeedVersion(CURRENT_SEED_VERSION);
}

type DbState = "loading" | "ready" | "error";

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DbState>("loading");
  const [error, setError] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const copyError = useCallback(async () => {
    await Clipboard.setStringAsync(error);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [error]);

  const init = useCallback(async () => {
    try {
      setState("loading");
      setError("");
      await runMigrations();
      await seedData();
      setState("ready");
    } catch (e) {
      const msg = e instanceof Error
        ? `${e.message}\n\n${e.stack ?? ""}`
        : String(e);
      setError(msg);
      setState("error");
    }
  }, []);

  useEffect(() => {
    void init();
  }, [init]);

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
        <Text style={styles.errorText}>Error de base de datos</Text>
        <Text style={styles.errorDetail} selectable>{error}</Text>
        <View style={styles.buttonRow}>
          <Pressable onPress={copyError} style={styles.copyButton}>
            <Text style={styles.copyText}>
              {copied ? "Copiado" : "Copiar error"}
            </Text>
          </Pressable>
          <Pressable onPress={init} style={styles.retryButton}>
            <Text style={styles.retryText}>Reintentar</Text>
          </Pressable>
        </View>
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
    marginBottom: 12,
  },
  errorDetail: {
    color: "#999",
    fontSize: 12,
    textAlign: "center",
    fontFamily: "monospace",
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
  },
  copyButton: {
    backgroundColor: "#333",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  copyText: {
    color: "#F59E0B",
    fontSize: 14,
    fontWeight: "600",
  },
  retryButton: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "600",
  },
});
