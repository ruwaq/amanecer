import { create } from "zustand";
import type { GratitudeEntry, GratitudePrompt } from "@amanecer/shared-types";

type GratitudeState = {
  // Today's prompt
  todayPrompt: GratitudePrompt | null;

  // Recent entries
  recentEntries: GratitudeEntry[];

  // Streak (garden metaphor)
  currentStreak: number;
  gardenLevel: number;

  // Actions
  setTodayPrompt: (prompt: GratitudePrompt) => void;
  addEntry: (entry: GratitudeEntry) => void;
  setRecentEntries: (entries: GratitudeEntry[]) => void;
  updateStreak: (days: number, level: number) => void;
};

export const useGratitudeStore = create<GratitudeState>((set, get) => ({
  todayPrompt: null,
  recentEntries: [],
  currentStreak: 0,
  gardenLevel: 0,

  setTodayPrompt: (prompt) => set({ todayPrompt: prompt }),

  addEntry: (entry) =>
    set({ recentEntries: [entry, ...get().recentEntries].slice(0, 50) }),

  setRecentEntries: (entries) => set({ recentEntries: entries }),

  updateStreak: (days, level) => set({ currentStreak: days, gardenLevel: level }),
}));
