import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { Alarm, SleepSession } from "@amanecer/shared-types";
import { safeJsonArray } from "@amanecer/shared-utils";
import { mmkvStorage } from "../../../shared/services/storage";
import * as alarmService from "../services/alarmService";
import * as sleepTrackingService from "../services/sleepTrackingService";
import { alarmSchedulerService } from "../services/alarmSchedulerService";
import {
  syncAlarmToCalendar,
  removeAlarmFromCalendar,
} from "../services/calendarService";

type SleepState = {
  // Tracking state (in-memory only, not persisted)
  isTracking: boolean;
  currentSession: SleepSession | null;
  currentSessionId: string | null;

  // Alarm ringing state (in-memory only)
  ringingAlarmId: string | null;
  snoozeCount: number;

  // Sessions from DB
  sessions: SleepSession[];

  // Alarms from DB
  alarms: Alarm[];
  nextAlarm: Alarm | null;

  // Loading & error
  isLoading: boolean;
  error: string | null;

  // Actions
  init: () => Promise<void>;
  startTracking: () => void;
  stopTracking: () => void;
  loadSessions: () => Promise<void>;
  addAlarm: (
    data: Omit<Alarm, "id" | "userId" | "createdAt" | "updatedAt">,
  ) => Promise<void>;
  updateAlarm: (id: string, updates: Partial<Alarm>) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
  toggleAlarm: (id: string) => Promise<void>;
  refreshAlarms: () => Promise<void>;
  startRinging: (alarmId: string) => void;
  snooze: () => void;
  dismiss: () => void;
};

type PersistedState = {
  nextAlarm: Alarm | null;
};

export const useSleepStore = create<SleepState>()(
  persist(
    (set, get) => ({
      isTracking: false,
      currentSession: null,
      currentSessionId: null,
      ringingAlarmId: null,
      snoozeCount: 0,
      sessions: [],
      alarms: [],
      nextAlarm: null,
      isLoading: false,
      error: null,

      init: async () => {
        set({ isLoading: true, error: null });
        try {
          const [dbAlarms, next] = await Promise.all([
            alarmService.getAlarms(),
            alarmService.getNextAlarm(),
          ]);

          const mappedAlarms = dbAlarms.map(mapToAlarm);
          const mappedNext = next ? mapToAlarm(next) : null;

          set({
            alarms: mappedAlarms,
            nextAlarm: mappedNext,
            isLoading: false,
          });

          // Schedule all enabled alarms on init
          void alarmSchedulerService.scheduleAllAlarms();

          // Load sessions in background (non-blocking)
          void get().loadSessions();
        } catch (err) {
          set({
            isLoading: false,
            error:
              err instanceof Error
                ? err.message
                : "Failed to load alarms",
          });
        }
      },

      loadSessions: async () => {
        try {
          const recentSessions =
            await sleepTrackingService.getRecentSessions(10);
          set({ sessions: recentSessions });
        } catch (err) {
          // Silently fail — sessions are supplementary data
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to load sessions",
          });
        }
      },

      startTracking: () => set({ isTracking: true }),

      stopTracking: () =>
        set({ isTracking: false, currentSession: null, currentSessionId: null }),

      addAlarm: async (data) => {
        set({ error: null });
        try {
          const created = await alarmService.createAlarm(data);
          const next = await alarmService.getNextAlarm();

          const newAlarm = mapToAlarm(created);
          set({
            alarms: [...get().alarms, newAlarm],
            nextAlarm: next ? mapToAlarm(next) : null,
          });

          // Sync to phone calendar (fire-and-forget)
          void syncAlarmToCalendar(newAlarm);
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to create alarm",
          });
          throw err;
        }
      },

      updateAlarm: async (id, updates) => {
        // Optimistic update
        const previousAlarms = get().alarms;
        set({
          alarms: previousAlarms.map((a) =>
            a.id === id ? { ...a, ...updates } : a,
          ),
          error: null,
        });

        try {
          await alarmService.updateAlarm(id, updates);
          const next = await alarmService.getNextAlarm();
          set({ nextAlarm: next ? mapToAlarm(next) : null });
        } catch (err) {
          // Revert on failure
          set({ alarms: previousAlarms });
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to update alarm",
          });
          throw err;
        }
      },

      removeAlarm: async (id) => {
        // Optimistic update
        const previousAlarms = get().alarms;
        set({
          alarms: previousAlarms.filter((a) => a.id !== id),
          error: null,
        });

        try {
          await alarmService.deleteAlarm(id);
          const next = await alarmService.getNextAlarm();
          set({ nextAlarm: next ? mapToAlarm(next) : null });

          // Remove from phone calendar (fire-and-forget)
          void removeAlarmFromCalendar(id);
        } catch (err) {
          // Revert on failure
          set({ alarms: previousAlarms });
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to delete alarm",
          });
          throw err;
        }
      },

      toggleAlarm: async (id) => {
        // Optimistic update
        const previousAlarms = get().alarms;
        set({
          alarms: previousAlarms.map((a) =>
            a.id === id ? { ...a, enabled: !a.enabled } : a,
          ),
          error: null,
        });

        try {
          await alarmService.toggleAlarm(id);
          const next = await alarmService.getNextAlarm();
          set({ nextAlarm: next ? mapToAlarm(next) : null });

          // Sync updated state to phone calendar (fire-and-forget)
          const toggled = get().alarms.find((a) => a.id === id);
          if (toggled) {
            void syncAlarmToCalendar(toggled);
          }
        } catch (err) {
          // Revert on failure
          set({ alarms: previousAlarms });
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to toggle alarm",
          });
          throw err;
        }
      },

      refreshAlarms: async () => {
        try {
          const [dbAlarms, next] = await Promise.all([
            alarmService.getAlarms(),
            alarmService.getNextAlarm(),
          ]);

          set({
            alarms: dbAlarms.map(mapToAlarm),
            nextAlarm: next ? mapToAlarm(next) : null,
          });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to refresh alarms",
          });
        }
      },

      startRinging: (alarmId: string) => {
        set({
          ringingAlarmId: alarmId,
          snoozeCount: 0,
        });
      },

      snooze: () => {
        const { ringingAlarmId, snoozeCount, alarms: currentAlarms } = get();
        if (!ringingAlarmId) return;

        const alarm = currentAlarms.find((a) => a.id === ringingAlarmId);
        if (!alarm) return;

        const newSnoozeCount = snoozeCount + 1;
        set({ snoozeCount: newSnoozeCount, ringingAlarmId: null });

        // Schedule the snooze notification
        void alarmSchedulerService.scheduleSnooze(alarm, newSnoozeCount);
      },

      dismiss: () => {
        const { ringingAlarmId, alarms: currentAlarms } = get();
        if (!ringingAlarmId) return;

        const alarm = currentAlarms.find((a) => a.id === ringingAlarmId);

        set({ ringingAlarmId: null, snoozeCount: 0 });

        // Reschedule recurring alarm for next occurrence
        if (alarm) {
          void alarmSchedulerService.rescheduleRecurringAlarm(alarm);
        }
      },
    }),
    {
      name: "sleep-store",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state): PersistedState => ({
        nextAlarm: state.nextAlarm,
      }),
    },
  ),
);

// ── Mapper ──────────────────────────────────────────

/** Map a DB alarm row to the shared Alarm type. */
function mapToAlarm(row: {
  id: string;
  userId: string;
  hour: number;
  minute: number;
  enabled: boolean;
  label: string;
  daysOfWeek: string;
  soundUri: string | null;
  vibrate: boolean;
  captchaType: string;
  smartWakeWindow: number;
  gradualVolume: boolean;
  gradualVolumeMinutes: number;
  snoozeDuration: number;
  maxSnoozes: number;
  maxVolume?: number;
  createdAt: Date;
  updatedAt: Date;
}): Alarm {
  return {
    id: row.id,
    userId: row.userId,
    hour: row.hour,
    minute: row.minute,
    enabled: row.enabled,
    label: row.label,
    daysOfWeek: safeJsonArray<number>(row.daysOfWeek),
    soundUri: row.soundUri,
    vibrate: row.vibrate,
    captchaType: row.captchaType as Alarm["captchaType"],
    smartWakeWindow: row.smartWakeWindow,
    gradualVolume: row.gradualVolume,
    gradualVolumeMinutes: row.gradualVolumeMinutes,
    snoozeDuration: row.snoozeDuration,
    maxSnoozes: row.maxSnoozes,
    maxVolume: row.maxVolume ?? 1.0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
