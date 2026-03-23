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
      captcha_type TEXT NOT NULL DEFAULT 'affirmation_write',
      smart_wake_window INTEGER NOT NULL DEFAULT 30,
      gradual_volume INTEGER NOT NULL DEFAULT 1,
      gradual_volume_minutes INTEGER NOT NULL DEFAULT 5,
      snooze_duration INTEGER NOT NULL DEFAULT 9,
      max_snoozes INTEGER NOT NULL DEFAULT 3,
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

    // Settings
    sql`CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
  ];

  for (const statement of statements) {
    await db.run(statement);
  }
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

  for (let i = 0; i < SEED_AFFIRMATIONS.length; i++) {
    const aff = SEED_AFFIRMATIONS[i]!;
    await db
      .insert(affirmations)
      .values({
        id: `aff_${i}`,
        text: aff.text,
        categoryId: aff.categoryId,
        source: "builtin",
        language: "es",
      })
      .onConflictDoNothing();
  }

  for (let i = 0; i < SEED_PROMPTS.length; i++) {
    const prompt = SEED_PROMPTS[i]!;
    await db
      .insert(gratitudePrompts)
      .values({
        id: `prompt_${i}`,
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
