import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  deletedAt: text("deleted_at"),
  syncedAt: text("synced_at"),
});

// ── Sleep ──────────────────────────────────────────
export const sleepSessions = sqliteTable("sleep_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at"),
  sleepScore: integer("sleep_score"),
  duration: integer("duration"), // minutes
  efficiency: real("efficiency"), // 0.0-1.0
  trackingMethod: text("tracking_method", {
    enum: ["accelerometer", "sonar", "manual"],
  }).notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  deletedAt: text("deleted_at"),
  syncedAt: text("synced_at"),
});

export const sleepPhases = sqliteTable("sleep_phases", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull().references(() => sleepSessions.id),
  type: text("type", {
    enum: ["light", "deep", "rem", "wake"],
  }).notNull(),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at").notNull(),
  duration: integer("duration").notNull(), // minutes
});

export const sleepAudioEvents = sqliteTable("sleep_audio_events", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull().references(() => sleepSessions.id),
  type: text("type", {
    enum: ["snoring", "sleep_talk", "noise"],
  }).notNull(),
  startedAt: text("started_at").notNull(),
  duration: integer("duration").notNull(), // seconds
  confidence: real("confidence").notNull(), // 0.0-1.0
  audioUri: text("audio_uri"),
  transcription: text("transcription"),
});

export const sleepEnvironment = sqliteTable("sleep_environment", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull().references(() => sleepSessions.id),
  timestamp: text("timestamp").notNull(),
  lightLevel: real("light_level"),
  noiseLevel: real("noise_level"),
  temperature: real("temperature"),
});

// ── Alarms ─────────────────────────────────────────
export const alarms = sqliteTable("alarms", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  hour: integer("hour").notNull(),
  minute: integer("minute").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  label: text("label").notNull().default(""),
  daysOfWeek: text("days_of_week").notNull().default("[]"), // JSON array
  soundUri: text("sound_uri"),
  vibrate: integer("vibrate", { mode: "boolean" }).notNull().default(true),
  captchaType: text("captcha_type", {
    enum: [
      "affirmation_write",
      "affirmation_speak",
      "math",
      "shake",
      "qr_scan",
      "smile",
    ],
  }).notNull().default("affirmation_write"),
  smartWakeWindow: integer("smart_wake_window").notNull().default(30),
  gradualVolume: integer("gradual_volume", { mode: "boolean" }).notNull().default(true),
  gradualVolumeMinutes: integer("gradual_volume_minutes").notNull().default(5),
  snoozeDuration: integer("snooze_duration").notNull().default(9),
  maxSnoozes: integer("max_snoozes").notNull().default(3),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Affirmations ───────────────────────────────────
export const affirmationCategories = sqliteTable("affirmation_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
});

export const affirmations = sqliteTable("affirmations", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  text: text("text").notNull(),
  source: text("source", {
    enum: ["builtin", "user", "ai"],
  }).notNull().default("builtin"),
  categoryId: text("category_id").notNull().references(() => affirmationCategories.id),
  language: text("language").notNull().default("es"),
  isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  lastViewedAt: text("last_viewed_at"),
  createdAt: text("created_at").notNull(),
});

export const affirmationViews = sqliteTable("affirmation_views", {
  id: text("id").primaryKey(),
  affirmationId: text("affirmation_id").notNull().references(() => affirmations.id),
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
  viewedAt: text("viewed_at").notNull(),
  interacted: integer("interacted", { mode: "boolean" }).notNull().default(false),
});

// ── Gratitude ──────────────────────────────────────
export const gratitudePrompts = sqliteTable("gratitude_prompts", {
  id: text("id").primaryKey(),
  text: text("text").notNull(),
  source: text("source", { enum: ["builtin", "ai"] }).notNull().default("builtin"),
  category: text("category", {
    enum: ["morning", "evening", "person", "subtraction", "surprise", "general"],
  }).notNull(),
  language: text("language").notNull().default("es"),
});

export const gratitudeEntries = sqliteTable("gratitude_entries", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  mood: integer("mood"), // 1-5
  promptId: text("prompt_id").references(() => gratitudePrompts.id),
  photoUris: text("photo_uris").notNull().default("[]"), // JSON array
  voiceNoteUri: text("voice_note_uri"),
  tags: text("tags").notNull().default("[]"), // JSON array
  isEncrypted: integer("is_encrypted", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  deletedAt: text("deleted_at"),
  syncedAt: text("synced_at"),
});

// ── Mood ───────────────────────────────────────────
export const moodRecords = sqliteTable("mood_records", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  level: integer("level").notNull(), // 1-5
  note: text("note"),
  context: text("context", {
    enum: ["morning", "evening", "check_in"],
  }).notNull(),
  createdAt: text("created_at").notNull(),
});

// ── Streaks (garden metaphor) ──────────────────────
export const streaks = sqliteTable("streaks", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  feature: text("feature", {
    enum: ["sleep", "affirmation", "gratitude", "meditation"],
  }).notNull(),
  currentDays: integer("current_days").notNull().default(0),
  longestDays: integer("longest_days").notNull().default(0),
  lastActiveDate: text("last_active_date"), // YYYY-MM-DD
  gardenLevel: integer("garden_level").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── AI Coach ───────────────────────────────────────
export const aiConversations = sqliteTable("ai_conversations", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  topic: text("topic", {
    enum: ["sleep", "affirmation", "gratitude", "general"],
  }).notNull(),
  summary: text("summary"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const aiMessages = sqliteTable("ai_messages", {
  id: text("id").primaryKey(),
  conversationId: text("conversation_id").notNull().references(() => aiConversations.id),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull(),
});

// ── Tags ───────────────────────────────────────────
export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  icon: text("icon"),
  category: text("category", {
    enum: ["substance", "activity", "mood", "health", "custom"],
  }).notNull(),
});

// ── Achievements ───────────────────────────────────
export const achievements = sqliteTable("achievements", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  requirement: text("requirement").notNull(), // JSON: { type, target }
  unlockedAt: text("unlocked_at"),
});

// ── Settings ───────────────────────────────────────
export const settings = sqliteTable("settings", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  key: text("key").notNull(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull(),
});
