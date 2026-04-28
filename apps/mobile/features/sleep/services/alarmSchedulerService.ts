import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { SchedulableTriggerInputTypes } from "expo-notifications";

import type { Alarm } from "@amanecer/shared-types";
import { safeJsonArray } from "@amanecer/shared-utils";

import { errorTrackingService } from "../../../shared/services/errorTrackingService";
import { mmkv } from "../../../shared/services/storage";
import * as alarmService from "./alarmService";

// ── MMKV keys for storing notification identifiers ───
const NOTIFICATION_IDS_KEY = "alarm-notification-ids";

// ── Notification ID storage ──────────────────────────

function getNotificationIds(): Record<string, string> {
  try {
    const raw = mmkv.getString(NOTIFICATION_IDS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function setNotificationId(alarmId: string, notificationId: string): void {
  const ids = getNotificationIds();
  ids[alarmId] = notificationId;
  mmkv.set(NOTIFICATION_IDS_KEY, JSON.stringify(ids));
}

function removeNotificationId(alarmId: string): void {
  const ids = getNotificationIds();
  delete ids[alarmId];
  mmkv.set(NOTIFICATION_IDS_KEY, JSON.stringify(ids));
}

function clearAllNotificationIds(): void {
  mmkv.set(NOTIFICATION_IDS_KEY, JSON.stringify({}));
}

// ── Core scheduling ──────────────────────────────────

/**
 * Compute the next trigger date for an alarm based on its time and days of week.
 */
function computeNextTriggerDate(alarm: Alarm): Date {
  const now = new Date();
  const today = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const alarmMinutes = alarm.hour * 60 + alarm.minute;

  // No repeat days = one-time alarm
  if (alarm.daysOfWeek.length === 0) {
    const trigger = new Date(now);
    trigger.setHours(alarm.hour, alarm.minute, 0, 0);

    // If time already passed today, schedule for tomorrow
    if (alarmMinutes <= currentMinutes) {
      trigger.setDate(trigger.getDate() + 1);
    }
    return trigger;
  }

  // Repeating alarm: find the next matching day
  for (let offset = 0; offset < 7; offset++) {
    const candidateDay = (today + offset) % 7;

    if (alarm.daysOfWeek.includes(candidateDay)) {
      // If it's today but time already passed, skip to next occurrence
      if (offset === 0 && alarmMinutes <= currentMinutes) {
        continue;
      }

      const trigger = new Date(now);
      trigger.setDate(trigger.getDate() + offset);
      trigger.setHours(alarm.hour, alarm.minute, 0, 0);
      return trigger;
    }
  }

  // Fallback: schedule for the first matching day next week
  const firstDay = alarm.daysOfWeek[0] ?? 0;
  let daysUntil = (firstDay - today + 7) % 7;
  if (daysUntil === 0) daysUntil = 7;

  const trigger = new Date(now);
  trigger.setDate(trigger.getDate() + daysUntil);
  trigger.setHours(alarm.hour, alarm.minute, 0, 0);
  return trigger;
}

/**
 * Schedule a single alarm as a notification with a DATE trigger.
 */
async function scheduleAlarm(alarm: Alarm): Promise<void> {
  if (!alarm.enabled) return;

  try {
    // Cancel any existing notification for this alarm
    await cancelScheduledAlarm(alarm.id);

    const triggerDate = computeNextTriggerDate(alarm);

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: alarm.label,
        body: `${alarm.hour.toString().padStart(2, "0")}:${alarm.minute.toString().padStart(2, "0")}`,
        data: {
          tag: "alarm-trigger",
          alarmId: alarm.id,
          captchaType: alarm.captchaType,
        },
        sound: "default",
        priority: Notifications.AndroidNotificationPriority.MAX,
        ...(Platform.OS === "android" ? { channelId: "alarm" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        ...(Platform.OS === "android" ? { channelId: "alarm" } : {}),
      },
    });

    setNotificationId(alarm.id, notificationId);

    // Update nextTriggerAt in DB
    await alarmService.updateAlarm(alarm.id, {}).catch((err) => {
      errorTrackingService.captureException(err, {
        feature: "sleep",
        tags: { operation: "scheduleAlarm-dbUpdate" },
      });
    });
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "scheduleAlarm" },
    });
  }
}

/**
 * Cancel a scheduled alarm notification by alarm ID.
 */
async function cancelScheduledAlarm(alarmId: string): Promise<void> {
  try {
    const ids = getNotificationIds();
    const notificationId = ids[alarmId];

    if (notificationId) {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      removeNotificationId(alarmId);
    }
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "cancelScheduledAlarm" },
    });
    removeNotificationId(alarmId);
  }
}

/**
 * Schedule a snooze: reschedule alarm for +snoozeDuration minutes from now.
 */
async function scheduleSnooze(
  alarm: Alarm,
  snoozeCount: number,
): Promise<void> {
  try {
    // Cancel existing notification
    await cancelScheduledAlarm(alarm.id);

    const snoozeDate = new Date();
    snoozeDate.setMinutes(snoozeDate.getMinutes() + alarm.snoozeDuration);

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: alarm.label,
        body: `Snooze ${snoozeCount}/${alarm.maxSnoozes}`,
        data: {
          tag: "alarm-trigger",
          alarmId: alarm.id,
          captchaType: alarm.captchaType,
        },
        sound: "default",
        priority: Notifications.AndroidNotificationPriority.MAX,
        ...(Platform.OS === "android" ? { channelId: "alarm" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: snoozeDate,
        ...(Platform.OS === "android" ? { channelId: "alarm" } : {}),
      },
    });

    setNotificationId(alarm.id, notificationId);
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "scheduleSnooze" },
    });
  }
}

/**
 * After dismissing a recurring alarm, schedule the next occurrence.
 */
async function rescheduleRecurringAlarm(alarm: Alarm): Promise<void> {
  if (!alarm.enabled || alarm.daysOfWeek.length === 0) return;

  try {
    // Cancel the current notification
    await cancelScheduledAlarm(alarm.id);

    // Schedule next occurrence (computeNextTriggerDate already handles
    // finding the next valid date after now)
    await scheduleAlarm(alarm);
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "rescheduleRecurringAlarm" },
    });
  }
}

/**
 * Schedule all enabled alarms. Called on app start.
 */
async function scheduleAllAlarms(): Promise<void> {
  try {
    const dbAlarms = await alarmService.getAlarms();

    for (const row of dbAlarms) {
      const alarm = mapRowToAlarm(row);
      if (alarm.enabled) {
        await scheduleAlarm(alarm);
      }
    }
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "scheduleAllAlarms" },
    });
  }
}

/**
 * Cancel all scheduled alarm notifications.
 */
async function cancelAllAlarms(): Promise<void> {
  try {
    const ids = getNotificationIds();

    await Promise.all(
      Object.values(ids).map((notifId) =>
        Notifications.cancelScheduledNotificationAsync(notifId),
      ),
    );

    clearAllNotificationIds();
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "cancelAllAlarms" },
    });
    clearAllNotificationIds();
  }
}

// ── Alarm row mapper (same shape as alarmService) ────

function mapRowToAlarm(row: {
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

export const alarmSchedulerService = {
  computeNextTriggerDate,
  scheduleAlarm,
  cancelScheduledAlarm,
  scheduleSnooze,
  rescheduleRecurringAlarm,
  scheduleAllAlarms,
  cancelAllAlarms,
};
