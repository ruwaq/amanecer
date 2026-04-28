import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { Habit, HabitFrequency } from "@amanecer/shared-types";
import { safeJsonArray } from "@amanecer/shared-utils";
import { habits as habitsTable } from "@amanecer/db/schema";
import { mmkvStorage } from "../../../shared/services/storage";
import { notificationService } from "../../../shared/services/notificationService";
import * as habitService from "../services/habitService";
import type { TodayHabitProgress } from "../services/habitService";
import { invalidateStatsCache } from "../../profile/services/statsService";

const STREAK_MILESTONES = [7, 14, 30, 60, 90, 180, 365] as const;

type HabitState = {
  // Data
  habits: Habit[];
  todayProgress: TodayHabitProgress[];
  completedCount: number;
  totalCount: number;

  // Celebration
  lastMilestone: number | null;

  // Loading & error
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;

  // Actions
  init: () => Promise<void>;
  addHabit: (data: {
    name: string;
    description?: string | null;
    icon?: string;
    color?: string;
    frequency?: HabitFrequency;
    customDays?: number[];
    targetPerDay?: number;
    reminderEnabled?: boolean;
    reminderHour?: number;
    reminderMinute?: number;
  }) => Promise<void>;
  completeHabit: (habitId: string) => Promise<void>;
  updateHabit: (id: string, updates: Partial<{
    name: string;
    description: string | null;
    icon: string;
    color: string;
    frequency: HabitFrequency;
    customDays: number[];
    targetPerDay: number;
    reminderEnabled: boolean;
    reminderHour: number;
    reminderMinute: number;
  }>) => Promise<void>;
  archiveHabit: (id: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  refreshProgress: () => Promise<void>;
  clearMilestone: () => void;
};

type PersistedState = {
  completedCount: number;
  totalCount: number;
};

export const useHabitStore = create<HabitState>()(
  persist(
    (set, get) => ({
      habits: [],
      todayProgress: [],
      completedCount: 0,
      totalCount: 0,
      lastMilestone: null,
      isLoading: false,
      isSaving: false,
      error: null,

      init: async () => {
        set({ isLoading: true, error: null });
        try {
          const [allHabits, progress] = await Promise.all([
            habitService.getHabits(),
            habitService.getTodayProgress(),
          ]);

          const completed = progress.filter((p) => p.isComplete).length;

          set({
            habits: allHabits.map(mapToHabit),
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error: err instanceof Error ? err.message : "Failed to load habits",
          });
        }
      },

      addHabit: async (data) => {
        set({ isSaving: true, error: null });
        try {
          await habitService.createHabit(data);
          const [allHabits, progress] = await Promise.all([
            habitService.getHabits(),
            habitService.getTodayProgress(),
          ]);

          const completed = progress.filter((p) => p.isComplete).length;

          // Schedule habit reminders for all habits with reminders enabled
          const reminders = allHabits
            .filter((h) => h.reminderEnabled)
            .map((h) => ({ name: h.name, hour: h.reminderHour, minute: h.reminderMinute }));
          void notificationService.scheduleHabitReminders(reminders);

          set({
            habits: allHabits.map(mapToHabit),
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
            isSaving: false,
          });
        } catch (err) {
          set({
            isSaving: false,
            error: err instanceof Error ? err.message : "Failed to create habit",
          });
          throw err;
        }
      },

      completeHabit: async (habitId) => {
        // Guard against double-tap
        if (get().isSaving) return;
        set({ isSaving: true, error: null });
        try {
          await habitService.completeHabit(habitId);
          // Only refetch progress and the updated habit — not ALL habits
          const [updatedRow, progress] = await Promise.all([
            habitService.getHabitById(habitId),
            habitService.getTodayProgress(),
          ]);

          const completed = progress.filter((p) => p.isComplete).length;

          // Check for streak milestone
          const milestone =
            updatedRow &&
            STREAK_MILESTONES.includes(
              updatedRow.streakDays as (typeof STREAK_MILESTONES)[number],
            )
              ? updatedRow.streakDays
              : null;

          // Update only the changed habit in the existing array
          const updatedHabits = updatedRow
            ? get().habits.map((h) => h.id === habitId ? mapToHabit(updatedRow) : h)
            : get().habits;

          set({
            habits: updatedHabits,
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
            lastMilestone: milestone,
            isSaving: false,
          });
          invalidateStatsCache();
        } catch (err) {
          set({
            isSaving: false,
            error: err instanceof Error ? err.message : "Failed to complete habit",
          });
        }
      },

      updateHabit: async (id, updates) => {
        set({ isSaving: true, error: null });
        try {
          await habitService.updateHabit(id, updates);
          const [allHabits, progress] = await Promise.all([
            habitService.getHabits(),
            habitService.getTodayProgress(),
          ]);

          const completed = progress.filter((p) => p.isComplete).length;

          // Reschedule reminders after update
          const reminders = allHabits
            .filter((h) => h.reminderEnabled)
            .map((h) => ({ name: h.name, hour: h.reminderHour, minute: h.reminderMinute }));
          void notificationService.scheduleHabitReminders(reminders);

          set({
            habits: allHabits.map(mapToHabit),
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
            isSaving: false,
          });
        } catch (err) {
          set({
            isSaving: false,
            error: err instanceof Error ? err.message : "Failed to update habit",
          });
          throw err;
        }
      },

      archiveHabit: async (id) => {
        try {
          await habitService.archiveHabit(id);
          const [allHabits, progress] = await Promise.all([
            habitService.getHabits(),
            habitService.getTodayProgress(),
          ]);

          const completed = progress.filter((p) => p.isComplete).length;

          set({
            habits: allHabits.map(mapToHabit),
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
          });
        } catch (err) {
          set({
            error: err instanceof Error ? err.message : "Failed to archive habit",
          });
        }
      },

      deleteHabit: async (id) => {
        try {
          await habitService.deleteHabit(id);
          const [allHabits, progress] = await Promise.all([
            habitService.getHabits(),
            habitService.getTodayProgress(),
          ]);

          const completed = progress.filter((p) => p.isComplete).length;

          set({
            habits: allHabits.map(mapToHabit),
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
          });
        } catch (err) {
          set({
            error: err instanceof Error ? err.message : "Failed to delete habit",
          });
        }
      },

      refreshProgress: async () => {
        try {
          const progress = await habitService.getTodayProgress();
          const completed = progress.filter((p) => p.isComplete).length;

          set({
            todayProgress: progress,
            completedCount: completed,
            totalCount: progress.length,
          });
        } catch (err) {
          set({
            error: err instanceof Error ? err.message : "Failed to refresh progress",
          });
        }
      },

      clearMilestone: () => {
        set({ lastMilestone: null });
      },
    }),
    {
      name: "habit-store",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state): PersistedState => ({
        completedCount: state.completedCount,
        totalCount: state.totalCount,
      }),
    },
  ),
);

// ── Mappers ─────────────────────────────────────────

function mapToHabit(row: typeof habitsTable.$inferSelect): Habit {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    description: row.description,
    icon: row.icon,
    color: row.color,
    frequency: row.frequency as HabitFrequency,
    customDays: safeJsonArray<number>(row.customDays),
    targetPerDay: row.targetPerDay,
    reminderEnabled: row.reminderEnabled,
    reminderHour: row.reminderHour,
    reminderMinute: row.reminderMinute,
    streakDays: row.streakDays,
    longestStreak: row.longestStreak,
    totalCompletions: row.totalCompletions,
    isArchived: row.isArchived,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
    syncedAt: row.syncedAt,
  };
}
