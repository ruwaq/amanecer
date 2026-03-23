import { createMMKV, type MMKV } from "react-native-mmkv";
import type { StateStorage } from "zustand/middleware";

// Main MMKV instance for preferences
// Try encrypted first, fall back to unencrypted if device doesn't support it
function initMMKV(): MMKV {
  try {
    return createMMKV({ id: "amanecer-prefs", encryptionKey: "amanecer-v1-key!" });
  } catch {
    // Some devices/ROMs don't support MMKV encryption — fall back gracefully
    return createMMKV({ id: "amanecer-prefs" });
  }
}

export const mmkv: MMKV = initMMKV();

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
  setChronotype: (v: string) => mmkv.set("chronotype", v),

  getGoalSleepHours: () => mmkv.getNumber("goal-sleep-hours") ?? 8,
  setGoalSleepHours: (v: number) => mmkv.set("goal-sleep-hours", v),

  getLastSeedVersion: () => mmkv.getNumber("last-seed-version") ?? 0,
  setLastSeedVersion: (v: number) => mmkv.set("last-seed-version", v),

  getGoals: (): string[] => {
    const raw = mmkv.getString("onboarding-goals");
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  },
  setGoals: (goals: string[]) => mmkv.set("onboarding-goals", JSON.stringify(goals)),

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
};
