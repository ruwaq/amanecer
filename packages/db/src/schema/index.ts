import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// ── Users ──────────────────────────────────────────

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  displayName: text("display_name"),
  avatarUri: text("avatar_uri"),
  chronotype: text("chronotype", {
    enum: ["early_bird", "intermediate", "night_owl"],
  }).default("intermediate"),
  timezone: text("timezone").notNull().default("UTC"),
  language: text("language").notNull().default("es"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
}, (table) => [
  index("idx_users_email").on(table.email),
  index("idx_users_created_at").on(table.createdAt),
]);

// ── Sleep Sessions ─────────────────────────────────

export const sleepSessions = sqliteTable("sleep_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  endedAt: integer("ended_at", { mode: "timestamp" }),
  sleepScore: integer("sleep_score"),
  duration: integer("duration"), // minutes
  efficiency: real("efficiency"), // 0.0-1.0
  trackingMethod: text("tracking_method", {
    enum: ["accelerometer", "sonar", "manual"],
  }).notNull(),
  notes: text("notes"),
  tags: text("tags").notNull().default("[]"),
  status: text("status", {
    enum: ["active", "completed", "cancelled"],
  }).notNull().default("active"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
}, (table) => [
  index("idx_sleep_sessions_user_id").on(table.userId),
  index("idx_sleep_sessions_created_at").on(table.createdAt),
  index("idx_sleep_sessions_user_created").on(table.userId, table.createdAt),
]);

// ── Sleep Phases ───────────────────────────────────

export const sleepPhases = sqliteTable("sleep_phases", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sleepSessions.id, { onDelete: "cascade" }),
  type: text("type", {
    enum: ["light", "deep", "rem", "wake"],
  }).notNull(),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  endedAt: integer("ended_at", { mode: "timestamp" }).notNull(),
  duration: integer("duration").notNull(), // minutes
}, (table) => [
  index("idx_sleep_phases_session_id").on(table.sessionId),
]);

// ── Sleep Audio Events ─────────────────────────────

export const sleepAudioEvents = sqliteTable("sleep_audio_events", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sleepSessions.id, { onDelete: "cascade" }),
  type: text("type", {
    enum: ["snoring", "sleep_talk", "noise"],
  }).notNull(),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  duration: integer("duration").notNull(), // seconds
  confidence: real("confidence").notNull(), // 0.0-1.0
  audioUri: text("audio_uri"),
  transcription: text("transcription"),
}, (table) => [
  index("idx_sleep_audio_events_session_id").on(table.sessionId),
]);

// ── Sleep Environment ──────────────────────────────

export const sleepEnvironment = sqliteTable("sleep_environment", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sleepSessions.id, { onDelete: "cascade" }),
  timestamp: integer("timestamp", { mode: "timestamp" }).notNull(),
  lightLevel: real("light_level"),
  noiseLevel: real("noise_level"),
  temperature: real("temperature"),
}, (table) => [
  index("idx_sleep_environment_session_id").on(table.sessionId),
]);

// ── Alarms ─────────────────────────────────────────

export const alarms = sqliteTable("alarms", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  hour: integer("hour").notNull(),
  minute: integer("minute").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  label: text("label").notNull().default(""),
  daysOfWeek: text("days_of_week").notNull().default("[]"), // JSON array
  soundUri: text("sound_uri"),
  vibrate: integer("vibrate", { mode: "boolean" }).notNull().default(true),
  captchaType: text("captcha_type", {
    enum: [
      "swipe",
      "affirmation_write",
      "affirmation_speak",
      "math",
      "shake",
      "qr_scan",
      "smile",
    ],
  }).notNull().default("swipe"),
  smartWakeWindow: integer("smart_wake_window").notNull().default(30),
  gradualVolume: integer("gradual_volume", { mode: "boolean" })
    .notNull()
    .default(true),
  gradualVolumeMinutes: integer("gradual_volume_minutes").notNull().default(5),
  snoozeDuration: integer("snooze_duration").notNull().default(9),
  maxSnoozes: integer("max_snoozes").notNull().default(3),
  maxVolume: real("max_volume").notNull().default(1.0),
  nextTriggerAt: integer("next_trigger_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_alarms_user_id").on(table.userId),
  index("idx_alarms_enabled").on(table.enabled),
  index("idx_alarms_next_trigger_at").on(table.nextTriggerAt),
]);

// ── Affirmation Categories ─────────────────────────

export const affirmationCategories = sqliteTable("affirmation_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
}, (table) => [
  index("idx_affirmation_categories_sort_order").on(table.sortOrder),
]);

// ── Affirmations ───────────────────────────────────

export const affirmations = sqliteTable("affirmations", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  text: text("text").notNull(),
  source: text("source", {
    enum: ["builtin", "user", "ai"],
  }).notNull().default("builtin"),
  categoryId: text("category_id")
    .notNull()
    .references(() => affirmationCategories.id),
  language: text("language").notNull().default("es"),
  isFavorite: integer("is_favorite", { mode: "boolean" })
    .notNull()
    .default(false),
  viewCount: integer("view_count").notNull().default(0),
  lastViewedAt: integer("last_viewed_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_affirmations_user_id").on(table.userId),
  index("idx_affirmations_category_id").on(table.categoryId),
  index("idx_affirmations_created_at").on(table.createdAt),
]);

// ── Affirmation Views ──────────────────────────────

export const affirmationViews = sqliteTable("affirmation_views", {
  id: text("id").primaryKey(),
  affirmationId: text("affirmation_id")
    .notNull()
    .references(() => affirmations.id),
  surface: text("surface", {
    enum: [
      "aod",
      "lock_screen",
      "wallpaper",
      "widget",
      "alarm",
      "notification",
      "in_app",
    ],
  }).notNull(),
  viewedAt: integer("viewed_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  interacted: integer("interacted", { mode: "boolean" })
    .notNull()
    .default(false),
}, (table) => [
  index("idx_affirmation_views_affirmation_id").on(table.affirmationId),
  index("idx_affirmation_views_viewed_at").on(table.viewedAt),
]);

// ── Gratitude Prompts ──────────────────────────────

export const gratitudePrompts = sqliteTable("gratitude_prompts", {
  id: text("id").primaryKey(),
  text: text("text").notNull(),
  source: text("source", {
    enum: ["builtin", "ai"],
  }).notNull().default("builtin"),
  category: text("category", {
    enum: ["morning", "evening", "person", "subtraction", "surprise", "general"],
  }).notNull(),
  language: text("language").notNull().default("es"),
  timesUsed: integer("times_used").notNull().default(0),
  lastUsedAt: integer("last_used_at", { mode: "timestamp" }),
});

// ── Gratitude Entries ──────────────────────────────

export const gratitudeEntries = sqliteTable("gratitude_entries", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  content: text("content").notNull(),
  mood: integer("mood"), // 1-5
  promptId: text("prompt_id").references(() => gratitudePrompts.id),
  photoUris: text("photo_uris").notNull().default("[]"), // JSON array
  voiceNoteUri: text("voice_note_uri"),
  tags: text("tags").notNull().default("[]"), // JSON array
  isEncrypted: integer("is_encrypted", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
}, (table) => [
  index("idx_gratitude_entries_user_id").on(table.userId),
  index("idx_gratitude_entries_created_at").on(table.createdAt),
  index("idx_gratitude_entries_user_created").on(table.userId, table.createdAt),
]);

// ── Mood ───────────────────────────────────────────

export const moodRecords = sqliteTable("mood_records", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  level: integer("level").notNull(), // 1-5
  note: text("note"),
  context: text("context", {
    enum: ["morning", "evening", "check_in"],
  }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_mood_records_user_id").on(table.userId),
  index("idx_mood_records_created_at").on(table.createdAt),
  index("idx_mood_records_user_created").on(table.userId, table.createdAt),
]);

// ── Streaks (garden metaphor) ──────────────────────

export const streaks = sqliteTable("streaks", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  feature: text("feature", {
    enum: ["sleep", "affirmation", "gratitude", "meditation", "habit"],
  }).notNull(),
  currentDays: integer("current_days").notNull().default(0),
  longestDays: integer("longest_days").notNull().default(0),
  lastActiveDate: text("last_active_date"), // YYYY-MM-DD
  gardenLevel: integer("garden_level").notNull().default(0),
  gardenStage: text("garden_stage", {
    enum: ["seed", "sprout", "bloom", "tree", "forest"],
  }).notNull().default("seed"),
  graceDaysUsed: integer("grace_days_used").notNull().default(0),
  maxGraceDays: integer("max_grace_days").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_streaks_user_id").on(table.userId),
  index("idx_streaks_user_feature").on(table.userId, table.feature),
]);

// ── Habits ────────────────────────────────────────

export const habits = sqliteTable("habits", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon").notNull().default("checkmark-circle"),
  color: text("color").notNull().default("#F59E0B"),
  frequency: text("frequency", {
    enum: ["daily", "weekdays", "weekends", "custom"],
  }).notNull().default("daily"),
  customDays: text("custom_days").notNull().default("[]"), // JSON array [0-6]
  targetPerDay: integer("target_per_day").notNull().default(1),
  reminderEnabled: integer("reminder_enabled", { mode: "boolean" })
    .notNull()
    .default(false),
  reminderHour: integer("reminder_hour").notNull().default(8),
  reminderMinute: integer("reminder_minute").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  totalCompletions: integer("total_completions").notNull().default(0),
  isArchived: integer("is_archived", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
}, (table) => [
  index("idx_habits_user_id").on(table.userId),
  index("idx_habits_user_archived").on(table.userId, table.isArchived),
]);

// ── Habit Completions ────────────────────────────

export const habitCompletions = sqliteTable("habit_completions", {
  id: text("id").primaryKey(),
  habitId: text("habit_id")
    .notNull()
    .references(() => habits.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  completedAt: integer("completed_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  count: integer("count").notNull().default(1),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_habit_completions_habit_id").on(table.habitId),
  index("idx_habit_completions_user_id").on(table.userId),
  index("idx_habit_completions_completed_at").on(table.completedAt),
  index("idx_habit_completions_habit_completed").on(table.habitId, table.completedAt),
]);

// ── AI Conversations ───────────────────────────────

export const aiConversations = sqliteTable("ai_conversations", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  topic: text("topic", {
    enum: ["sleep", "affirmation", "gratitude", "general"],
  }).notNull(),
  summary: text("summary"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_ai_conversations_user_id").on(table.userId),
  index("idx_ai_conversations_created_at").on(table.createdAt),
]);

// ── AI Messages ────────────────────────────────────

export const aiMessages = sqliteTable("ai_messages", {
  id: text("id").primaryKey(),
  conversationId: text("conversation_id")
    .notNull()
    .references(() => aiConversations.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_ai_messages_conversation_id").on(table.conversationId),
  index("idx_ai_messages_created_at").on(table.createdAt),
]);

// ── Tags ───────────────────────────────────────────

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  icon: text("icon"),
  category: text("category", {
    enum: ["substance", "activity", "mood", "health", "custom"],
  }).notNull(),
}, (table) => [
  index("idx_tags_user_id").on(table.userId),
]);

// ── Achievements (definitions) ─────────────────────

export const achievements = sqliteTable("achievements", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  requirement: text("requirement").notNull(), // JSON: { type, target }
});

// ── User Achievements (join table) ─────────────────

export const userAchievements = sqliteTable("user_achievements", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  achievementId: text("achievement_id")
    .notNull()
    .references(() => achievements.id),
  unlockedAt: integer("unlocked_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_user_achievements_user_id").on(table.userId),
  index("idx_user_achievements_achievement_id").on(table.achievementId),
]);

// ── Settings ───────────────────────────────────────

export const settings = sqliteTable("settings", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  key: text("key").notNull(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  uniqueIndex("idx_settings_user_key").on(table.userId, table.key),
]);
