import { create } from "zustand";
import type { Alarm, SleepSession } from "@amanecer/shared-types";

type SleepState = {
  // Tracking state
  isTracking: boolean;
  currentSession: SleepSession | null;

  // Alarms
  alarms: Alarm[];
  nextAlarm: Alarm | null;

  // Actions
  startTracking: () => void;
  stopTracking: () => void;
  setAlarms: (alarms: Alarm[]) => void;
  addAlarm: (alarm: Alarm) => void;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  removeAlarm: (id: string) => void;
};

export const useSleepStore = create<SleepState>((set, get) => ({
  isTracking: false,
  currentSession: null,
  alarms: [],
  nextAlarm: null,

  startTracking: () => set({ isTracking: true }),

  stopTracking: () => set({ isTracking: false, currentSession: null }),

  setAlarms: (alarms) => {
    const sorted = [...alarms]
      .filter((a) => a.enabled)
      .sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
    set({ alarms, nextAlarm: sorted[0] ?? null });
  },

  addAlarm: (alarm) => {
    const alarms = [...get().alarms, alarm];
    get().setAlarms(alarms);
  },

  updateAlarm: (id, updates) => {
    const alarms = get().alarms.map((a) => (a.id === id ? { ...a, ...updates } : a));
    get().setAlarms(alarms);
  },

  removeAlarm: (id) => {
    const alarms = get().alarms.filter((a) => a.id !== id);
    get().setAlarms(alarms);
  },
}));
