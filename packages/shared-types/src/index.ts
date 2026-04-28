// Sleep types
export type SleepPhaseType = "light" | "deep" | "rem" | "wake";

export type SleepSession = {
  id: string;
  userId: string;
  startedAt: Date;
  endedAt: Date | null;
  sleepScore: number | null;
  duration: number | null; // minutes
  efficiency: number | null; // percentage
  phases: SleepPhase[];
  tags: string[];
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  syncedAt: Date | null;
};

export type SleepPhase = {
  id: string;
  sessionId: string;
  type: SleepPhaseType;
  startedAt: Date;
  endedAt: Date;
  duration: number; // minutes
};

export type SleepAudioEvent = {
  id: string;
  sessionId: string;
  type: "snoring" | "sleep_talk" | "noise";
  startedAt: Date;
  duration: number; // seconds
  confidence: number; // 0-1
  audioUri: string | null;
  transcription: string | null;
};

// Alarm types
export type CaptchaType =
  | "swipe"
  | "affirmation_write"
  | "affirmation_speak"
  | "math"
  | "shake"
  | "qr_scan"
  | "smile";

export type Alarm = {
  id: string;
  userId: string;
  hour: number;
  minute: number;
  enabled: boolean;
  label: string;
  daysOfWeek: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  soundUri: string | null;
  vibrate: boolean;
  captchaType: CaptchaType;
  smartWakeWindow: number; // minutes before alarm to detect light sleep
  gradualVolume: boolean;
  gradualVolumeMinutes: number;
  snoozeDuration: number; // minutes
  maxSnoozes: number;
  maxVolume: number; // 0.0-1.0
  createdAt: Date;
  updatedAt: Date;
};

// Affirmation types
export type AffirmationSource = "builtin" | "user" | "ai";

export type Affirmation = {
  id: string;
  userId: string | null; // null for built-in
  text: string;
  source: AffirmationSource;
  categoryId: string;
  language: string;
  isFavorite: boolean;
  viewCount: number;
  lastViewedAt: Date | null;
  createdAt: Date;
};

export type AffirmationCategory = {
  id: string;
  name: string;
  icon: string;
  color: string;
};

export type AffirmationSurface =
  | "aod"
  | "lock_screen"
  | "wallpaper"
  | "widget"
  | "alarm"
  | "notification"
  | "in_app";

export type AffirmationView = {
  id: string;
  affirmationId: string;
  surface: AffirmationSurface;
  viewedAt: Date;
  interacted: boolean; // did user tap/read/speak it?
};

// Gratitude types
export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export type GratitudeEntry = {
  id: string;
  userId: string;
  content: string;
  mood: MoodLevel | null;
  promptId: string | null;
  photoUris: string[];
  voiceNoteUri: string | null;
  tags: string[];
  isEncrypted: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  syncedAt: Date | null;
};

export type GratitudePrompt = {
  id: string;
  text: string;
  source: "builtin" | "ai";
  category: "morning" | "evening" | "person" | "subtraction" | "surprise" | "general";
  language: string;
};

// Mood tracking
export type MoodRecord = {
  id: string;
  userId: string;
  level: MoodLevel;
  note: string | null;
  context: "morning" | "evening" | "check_in";
  createdAt: Date;
};

// Streak (garden metaphor, never punishing)
export type Streak = {
  id: string;
  userId: string;
  feature: "sleep" | "affirmation" | "gratitude" | "meditation" | "habit";
  currentDays: number;
  longestDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  gardenLevel: number; // grows with consistency
  createdAt: Date;
  updatedAt: Date;
};

// AI Coach
export type AiConversation = {
  id: string;
  userId: string;
  topic: "sleep" | "affirmation" | "gratitude" | "general";
  summary: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AiMessage = {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
};

// Habit types
export type HabitFrequency = "daily" | "weekdays" | "weekends" | "custom";

export type Habit = {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  customDays: number[]; // 0=Sun..6=Sat
  targetPerDay: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  streakDays: number;
  longestStreak: number;
  totalCompletions: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  syncedAt: Date | null;
};

export type HabitCompletion = {
  id: string;
  habitId: string;
  userId: string;
  completedAt: Date;
  count: number;
  note: string | null;
  createdAt: Date;
};

// User preferences
export type Chronotype = "early_bird" | "intermediate" | "night_owl";
export type ThemeMode = "light" | "dark" | "auto";

export type UserSettings = {
  id: string;
  userId: string;
  chronotype: Chronotype;
  themeMode: ThemeMode;
  language: string;
  timezone: string;
  bedtimeReminderEnabled: boolean;
  bedtimeReminderMinutesBefore: number;
  affirmationMorningEnabled: boolean;
  affirmationEveningEnabled: boolean;
  gratitudeReminderDays: number[]; // 0=Sun, ..., 6=Sat
  gratitudeReminderHour: number;
  gratitudeReminderMinute: number;
  aiCoachEnabled: boolean;
  sleepTrackingMethod: "accelerometer" | "sonar" | "none";
  createdAt: Date;
  updatedAt: Date;
};
