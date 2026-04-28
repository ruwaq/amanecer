import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type {
  GratitudeEntry,
  GratitudePrompt,
  MoodLevel,
  Streak,
} from "@amanecer/shared-types";
import { safeJsonArray } from "@amanecer/shared-utils";
import { mmkvStorage } from "../../../shared/services/storage";
import * as gratitudeService from "../services/gratitudeService";
import { invalidateStatsCache } from "../../profile/services/statsService";

const STREAK_MILESTONES = [7, 14, 30, 60, 90, 180, 365] as const;

type GratitudeState = {
  // Data
  todayPrompt: GratitudePrompt | null;
  recentEntries: GratitudeEntry[];
  currentStreak: number;
  gardenLevel: number;
  streak: Streak | null;

  // Celebration
  lastMilestone: number | null;

  // Loading & error
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;

  // Actions
  init: () => Promise<void>;
  loadPrompt: (timeOfDay: "morning" | "evening" | "general") => Promise<void>;
  saveEntry: (
    content: string,
    mood: MoodLevel | null,
    promptId: string | null,
    voiceNoteUri?: string | null,
    photoUris?: string[],
    tags?: string[],
  ) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  refreshEntries: () => Promise<void>;
  refreshStreak: () => Promise<void>;
  clearMilestone: () => void;
};

type PersistedState = {
  currentStreak: number;
  gardenLevel: number;
};

export const useGratitudeStore = create<GratitudeState>()(
  persist(
    (set, _get) => ({
      todayPrompt: null,
      recentEntries: [],
      currentStreak: 0,
      gardenLevel: 0,
      streak: null,
      lastMilestone: null,
      isLoading: false,
      isSaving: false,
      error: null,

      init: async () => {
        set({ isLoading: true, error: null });
        try {
          const hour = new Date().getHours();
          const timeOfDay: "morning" | "evening" | "general" =
            hour < 12 ? "morning" : hour < 18 ? "general" : "evening";

          const [prompt, entries, streak] = await Promise.all([
            gratitudeService.getTodayPrompt(timeOfDay),
            gratitudeService.getRecentEntries(50),
            gratitudeService.getStreak(),
          ]);

          set({
            todayPrompt: prompt ? mapToPrompt(prompt) : null,
            recentEntries: entries.map(mapToEntry),
            currentStreak: streak.currentDays,
            gardenLevel: streak.gardenLevel,
            streak: mapToStreak(streak),
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error:
              err instanceof Error
                ? err.message
                : "Failed to load gratitude data",
          });
        }
      },

      loadPrompt: async (timeOfDay) => {
        try {
          const prompt =
            await gratitudeService.getTodayPrompt(timeOfDay);
          set({ todayPrompt: prompt ? mapToPrompt(prompt) : null });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to load prompt",
          });
        }
      },

      saveEntry: async (content, mood, promptId, voiceNoteUri, photoUris, tags) => {
        set({ isSaving: true, error: null });
        try {
          await gratitudeService.createEntry(content, mood, promptId, photoUris, voiceNoteUri, tags);
          const updatedStreak = await gratitudeService.updateStreak();

          // Refresh entries from DB
          const entries =
            await gratitudeService.getRecentEntries(50);

          // Check if the new streak hit a milestone
          const milestone = STREAK_MILESTONES.includes(
            updatedStreak.currentDays as (typeof STREAK_MILESTONES)[number],
          )
            ? updatedStreak.currentDays
            : null;

          set({
            recentEntries: entries.map(mapToEntry),
            currentStreak: updatedStreak.currentDays,
            gardenLevel: updatedStreak.gardenLevel,
            streak: mapToStreak(updatedStreak),
            lastMilestone: milestone,
            isSaving: false,
          });
        } catch (err) {
          set({
            isSaving: false,
            error:
              err instanceof Error
                ? err.message
                : "Failed to save entry",
          });
          throw err;
        }
      },

      deleteEntry: async (id) => {
        try {
          await gratitudeService.deleteEntry(id);
          const entries = await gratitudeService.getRecentEntries(50);
          set({ recentEntries: entries.map(mapToEntry) });
          invalidateStatsCache();
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to delete entry",
          });
          throw err;
        }
      },

      refreshEntries: async () => {
        try {
          const entries =
            await gratitudeService.getRecentEntries(50);
          set({ recentEntries: entries.map(mapToEntry) });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to refresh entries",
          });
        }
      },

      refreshStreak: async () => {
        try {
          const streak = await gratitudeService.getStreak();
          set({
            currentStreak: streak.currentDays,
            gardenLevel: streak.gardenLevel,
            streak: mapToStreak(streak),
          });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to refresh streak",
          });
        }
      },

      clearMilestone: () => {
        set({ lastMilestone: null });
      },
    }),
    {
      name: "gratitude-store",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state): PersistedState => ({
        currentStreak: state.currentStreak,
        gardenLevel: state.gardenLevel,
      }),
    },
  ),
);

// ── Mappers ─────────────────────────────────────────

function mapToPrompt(row: {
  id: string;
  text: string;
  source: string;
  category: string;
  language: string;
}): GratitudePrompt {
  return {
    id: row.id,
    text: row.text,
    source: row.source as GratitudePrompt["source"],
    category: row.category as GratitudePrompt["category"],
    language: row.language,
  };
}

function mapToEntry(row: {
  id: string;
  userId: string;
  content: string;
  mood: number | null;
  promptId: string | null;
  photoUris: string;
  voiceNoteUri: string | null;
  tags: string;
  isEncrypted: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  syncedAt: Date | null;
}): GratitudeEntry {
  return {
    id: row.id,
    userId: row.userId,
    content: row.content,
    mood: row.mood as MoodLevel | null,
    promptId: row.promptId,
    photoUris: safeJsonArray<string>(row.photoUris),
    voiceNoteUri: row.voiceNoteUri,
    tags: safeJsonArray<string>(row.tags),
    isEncrypted: row.isEncrypted,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
    syncedAt: row.syncedAt,
  };
}

function mapToStreak(row: {
  id: string;
  userId: string;
  feature: string;
  currentDays: number;
  longestDays: number;
  lastActiveDate: string | null;
  gardenLevel: number;
  gardenStage: string;
  createdAt: Date;
  updatedAt: Date;
}): Streak {
  return {
    id: row.id,
    userId: row.userId,
    feature: row.feature as Streak["feature"],
    currentDays: row.currentDays,
    longestDays: row.longestDays,
    lastActiveDate: row.lastActiveDate ?? "",
    gardenLevel: row.gardenLevel,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
