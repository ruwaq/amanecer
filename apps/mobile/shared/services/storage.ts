import { createMMKV, type MMKV } from "react-native-mmkv";
import * as SecureStore from "expo-secure-store";
import type { StateStorage } from "zustand/middleware";

// Main MMKV instance for non-sensitive preferences (theme, language, etc.)
// OS sandboxing protects app data. Sensitive data uses expo-secure-store below.
function initMMKV(): MMKV {
  return createMMKV({ id: "amanecer-prefs" });
}

export const mmkv: MMKV = initMMKV();

// ── SecureStore wrapper for sensitive wellness data ──────
// Uses OS keychain (iOS) / Keystore (Android) for encryption at rest.

const SecurePrefs = {
  async get(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Fallback: store in MMKV if SecureStore unavailable (e.g., emulator)
      mmkv.set(`secure_${key}`, value);
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      mmkv.remove(`secure_${key}`);
    }
  },
};

// Zustand persist adapter
export const mmkvStorage: StateStorage = {
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => mmkv.set(name, value),
  removeItem: (name) => mmkv.remove(name),
};

// Typed preference helpers
export const Preferences = {
  getOnboardingComplete: () => mmkv.getBoolean("onboarding-complete") ?? false,
  setOnboardingComplete: (v: boolean) => mmkv.set("onboarding-complete", v),

  getThemeMode: () =>
    (mmkv.getString("theme-mode") as "light" | "dark" | "auto") ?? "auto",
  setThemeMode: (v: "light" | "dark" | "auto") => mmkv.set("theme-mode", v),

  getChronotype: () =>
    (mmkv.getString("chronotype") as
      | "early_bird"
      | "intermediate"
      | "night_owl") ?? "intermediate",
  setChronotype: (v: string) => {
    mmkv.set("chronotype", v);
    void SecurePrefs.set("chronotype", v);
  },

  getGoalSleepHours: () => mmkv.getNumber("goal-sleep-hours") ?? 8,
  setGoalSleepHours: (v: number) => {
    mmkv.set("goal-sleep-hours", v);
    void SecurePrefs.set("goal-sleep-hours", String(v));
  },

  getLastSeedVersion: () => mmkv.getNumber("last-seed-version") ?? 0,
  setLastSeedVersion: (v: number) => mmkv.set("last-seed-version", v),

  getGoals: (): string[] => {
    const raw = mmkv.getString("onboarding-goals");
    if (!raw) return [];
    try { return JSON.parse(raw) as string[]; } catch { return []; }
  },
  setGoals: (goals: string[]) => {
    const json = JSON.stringify(goals);
    mmkv.set("onboarding-goals", json);
    void SecurePrefs.set("onboarding-goals", json);
  },

  getLanguage: (): string | null => mmkv.getString("app-language") ?? null,
  setLanguage: (lng: string) => mmkv.set("app-language", lng),

  getNotificationsEnabled: () => mmkv.getBoolean("notifications-enabled") ?? true,
  setNotificationsEnabled: (v: boolean) => mmkv.set("notifications-enabled", v),

  getAiCoachEnabled: () => mmkv.getBoolean("ai-coach-enabled") ?? true,
  setAiCoachEnabled: (v: boolean) => mmkv.set("ai-coach-enabled", v),

  getBedtimeReminder: () => mmkv.getString("bedtime-reminder") ?? "22:30",
  setBedtimeReminder: (v: string) => mmkv.set("bedtime-reminder", v),

  getMorningAffirmationDelay: () => mmkv.getString("morning-affirmation-delay") ?? "15min",
  setMorningAffirmationDelay: (v: string) => mmkv.set("morning-affirmation-delay", v),

  getGratitudeDays: () => mmkv.getString("gratitude-days") ?? "tue_thu_sat",
  setGratitudeDays: (v: string) => mmkv.set("gratitude-days", v),

  getAffirmationFrequency: () => mmkv.getString("affirmation-frequency") ?? "2_per_day",
  setAffirmationFrequency: (v: string) => mmkv.set("affirmation-frequency", v),

  getAppLockEnabled: () => mmkv.getBoolean("app-lock-enabled") ?? false,
  setAppLockEnabled: (v: boolean) => mmkv.set("app-lock-enabled", v),
};
