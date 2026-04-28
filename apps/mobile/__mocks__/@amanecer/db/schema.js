// Mock for @amanecer/db/schema — provides table references
// These are used by drizzle-orm query builders in services
const mockColumn = (name) => ({ name, _: { name } });

const mockTable = (name, columns) => {
  const table = { _: { name } };
  for (const col of columns) {
    table[col] = mockColumn(col);
  }
  return table;
};

module.exports = {
  users: mockTable("users", ["id", "email", "createdAt"]),
  sleepSessions: mockTable("sleep_sessions", [
    "id", "userId", "startedAt", "endedAt", "sleepScore", "createdAt",
  ]),
  sleepPhases: mockTable("sleep_phases", ["id", "sessionId"]),
  sleepAudioEvents: mockTable("sleep_audio_events", ["id", "sessionId"]),
  sleepEnvironment: mockTable("sleep_environment", ["id", "sessionId"]),
  alarms: mockTable("alarms", [
    "id", "userId", "hour", "minute", "enabled", "label",
    "daysOfWeek", "soundUri", "vibrate", "captchaType",
    "smartWakeWindow", "gradualVolume", "gradualVolumeMinutes",
    "snoozeDuration", "maxSnoozes", "maxVolume", "nextTriggerAt", "createdAt", "updatedAt",
  ]),
  affirmationCategories: mockTable("affirmation_categories", [
    "id", "name", "icon", "color", "sortOrder",
  ]),
  affirmations: mockTable("affirmations", [
    "id", "userId", "text", "source", "categoryId", "language",
    "isFavorite", "viewCount", "lastViewedAt", "createdAt",
  ]),
  affirmationViews: mockTable("affirmation_views", [
    "id", "affirmationId", "surface", "viewedAt", "interacted",
  ]),
  gratitudePrompts: mockTable("gratitude_prompts", [
    "id", "text", "source", "category", "language", "timesUsed", "lastUsedAt",
  ]),
  gratitudeEntries: mockTable("gratitude_entries", [
    "id", "userId", "content", "mood", "promptId", "photoUris",
    "voiceNoteUri", "tags", "isEncrypted", "createdAt", "updatedAt",
    "deletedAt", "syncedAt",
  ]),
  moodRecords: mockTable("mood_records", ["id", "userId", "level", "createdAt"]),
  streaks: mockTable("streaks", [
    "id", "userId", "feature", "currentDays", "longestDays",
    "lastActiveDate", "gardenLevel", "gardenStage",
    "graceDaysUsed", "maxGraceDays", "createdAt", "updatedAt",
  ]),
  habits: mockTable("habits", [
    "id", "userId", "name", "description", "icon", "color",
    "frequency", "customDays", "targetPerDay",
    "reminderEnabled", "reminderHour", "reminderMinute",
    "streakDays", "longestStreak", "totalCompletions",
    "isArchived", "createdAt", "updatedAt", "deletedAt", "syncedAt",
  ]),
  habitCompletions: mockTable("habit_completions", [
    "id", "habitId", "userId", "completedAt", "count", "note", "createdAt",
  ]),
  aiConversations: mockTable("ai_conversations", [
    "id", "userId", "topic", "createdAt", "updatedAt",
  ]),
  aiMessages: mockTable("ai_messages", [
    "id", "conversationId", "role", "content", "createdAt",
  ]),
  tags: mockTable("tags", ["id", "userId", "name"]),
  achievements: mockTable("achievements", ["id", "name"]),
  userAchievements: mockTable("user_achievements", ["id", "userId"]),
  settings: mockTable("settings", ["id", "userId", "key", "value"]),
};
