import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationVisibility,
  SchedulableTriggerInputTypes,
} from "expo-notifications";

import { Preferences } from "./storage";

// ── Chronotype-based defaults ──────────────────────
// Used when no explicit alarm/wake time is available

type ChronotypeDefaults = {
  wakeHour: number;
  wakeMinute: number;
  bedtimeHour: number;
  bedtimeMinute: number;
};

const CHRONOTYPE_DEFAULTS: Record<string, ChronotypeDefaults> = {
  early_bird: { wakeHour: 6, wakeMinute: 0, bedtimeHour: 22, bedtimeMinute: 0 },
  intermediate: { wakeHour: 7, wakeMinute: 0, bedtimeHour: 23, bedtimeMinute: 0 },
  night_owl: { wakeHour: 8, wakeMinute: 30, bedtimeHour: 0, bedtimeMinute: 0 },
};

function getChronotypeDefaults(): ChronotypeDefaults {
  const chronotype = Preferences.getChronotype();
  const defaults = CHRONOTYPE_DEFAULTS[chronotype];
  if (defaults) return defaults;
  // Fallback to intermediate defaults
  return { wakeHour: 7, wakeMinute: 0, bedtimeHour: 23, bedtimeMinute: 0 };
}

// ── Channel setup (Android) ────────────────────────

async function setupChannels(): Promise<void> {
  if (Platform.OS !== "android") return;

  await Promise.all([
    Notifications.setNotificationChannelAsync("alarm", {
      name: "Alarmas",
      importance: AndroidImportance.MAX,
      bypassDnd: true,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      enableLights: true,
      lightColor: "#FFC107",
      sound: "default",
    }),
    Notifications.setNotificationChannelAsync("sleep-tracking", {
      name: "Seguimiento de sueno",
      importance: AndroidImportance.LOW,
      sound: undefined,
      enableVibrate: false,
    }),
    Notifications.setNotificationChannelAsync("bedtime", {
      name: "Recordatorio para dormir",
      importance: AndroidImportance.DEFAULT,
      enableVibrate: true,
      vibrationPattern: [0, 200],
      sound: "default",
    }),
    Notifications.setNotificationChannelAsync("affirmations", {
      name: "Afirmaciones diarias",
      importance: AndroidImportance.DEFAULT,
      sound: undefined,
      enableVibrate: false,
    }),
    Notifications.setNotificationChannelAsync("gratitude", {
      name: "Recordatorios de gratitud",
      importance: AndroidImportance.DEFAULT,
      sound: undefined,
      enableVibrate: true,
      vibrationPattern: [0, 100],
    }),
    Notifications.setNotificationChannelAsync("insights", {
      name: "Informes de sueno",
      importance: AndroidImportance.LOW,
      sound: undefined,
      enableVibrate: false,
    }),
    Notifications.setNotificationChannelAsync("achievements", {
      name: "Logros",
      importance: AndroidImportance.DEFAULT,
      enableVibrate: true,
      sound: "default",
    }),
    Notifications.setNotificationChannelAsync("coach", {
      name: "Coach de bienestar",
      importance: AndroidImportance.LOW,
      sound: undefined,
      enableVibrate: false,
    }),
  ]);
}

// ── Permissions ────────────────────────────────────

async function requestPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === "granted") return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

// ── Schedule bedtime reminder ──────────────────────
// Fires 30 min before calculated bedtime.
// Bedtime = alarm time - desired sleep hours - 30 min buffer.

async function scheduleBedtimeReminder(
  alarmHour: number,
  alarmMinute: number,
  sleepHours: number,
): Promise<void> {
  try {
    // Total minutes before alarm to be in bed
    const totalMinsBefore = sleepHours * 60 + 30;

    // Calculate bedtime
    let bedtimeMinutes = alarmHour * 60 + alarmMinute - totalMinsBefore;
    if (bedtimeMinutes < 0) bedtimeMinutes += 24 * 60;

    // Reminder fires 30 min before bedtime
    let reminderMinutes = bedtimeMinutes - 30;
    if (reminderMinutes < 0) reminderMinutes += 24 * 60;

    const reminderHour = Math.floor(reminderMinutes / 60) % 24;
    const reminderMinute = reminderMinutes % 60;

    // Cancel existing bedtime reminders
    await cancelNotificationsWithTag("bedtime-reminder");

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Hora de prepararte para dormir",
        body: "Tu hora de descanso se acerca. Empieza tu rutina nocturna.",
        data: { screen: "/(tabs)/sleep", tag: "bedtime-reminder" },
        ...(Platform.OS === "android" ? { channelId: "bedtime" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: reminderHour,
        minute: reminderMinute,
        ...(Platform.OS === "android" ? { channelId: "bedtime" } : {}),
      },
    });
  } catch {
    // Silent failure — don't crash if notifications can't be scheduled
  }
}

// ── Schedule morning affirmation ───────────────────
// 15 min after wake time

async function scheduleMorningAffirmation(
  wakeHour: number,
  wakeMinute: number,
): Promise<void> {
  try {
    let totalMinutes = wakeHour * 60 + wakeMinute + 15;
    if (totalMinutes >= 24 * 60) totalMinutes -= 24 * 60;

    const hour = Math.floor(totalMinutes / 60) % 24;
    const minute = totalMinutes % 60;

    await cancelNotificationsWithTag("morning-affirmation");

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Tu afirmacion de la manana",
        body: "Empieza el dia con una intencion positiva.",
        data: { screen: "/(tabs)/affirmations", tag: "morning-affirmation" },
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
    });
  } catch {
    // Silent failure
  }
}

// ── Schedule evening affirmation ───────────────────
// 2 hours before bedtime

async function scheduleEveningAffirmation(
  bedtimeHour: number,
  bedtimeMinute: number,
): Promise<void> {
  try {
    let totalMinutes = bedtimeHour * 60 + bedtimeMinute - 120;
    if (totalMinutes < 0) totalMinutes += 24 * 60;

    const hour = Math.floor(totalMinutes / 60) % 24;
    const minute = totalMinutes % 60;

    await cancelNotificationsWithTag("evening-affirmation");

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Reflexion de la noche",
        body: "Un momento de calma antes de dormir.",
        data: { screen: "/(tabs)/affirmations", tag: "evening-affirmation" },
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
    });
  } catch {
    // Silent failure
  }
}

// ── Schedule gratitude reminders ───────────────────
// Science says weekly > daily for gratitude journaling.
// Default: Wednesday (4) and Sunday (1) evenings.
// expo-notifications weekday: 1=Sunday, 2=Monday, ..., 7=Saturday

async function scheduleGratitudeReminders(
  hour: number,
  minute: number,
  days: number[],
): Promise<void> {
  try {
    await cancelNotificationsWithTag("gratitude-reminder");

    for (const weekday of days) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Momento de gratitud",
          body: "Que hizo especial este dia? Tomate un momento para reflexionar.",
          data: { screen: "/(modals)/quick-gratitude", tag: "gratitude-reminder" },
          ...(Platform.OS === "android" ? { channelId: "gratitude" } : {}),
        },
        trigger: {
          type: SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour,
          minute,
          ...(Platform.OS === "android" ? { channelId: "gratitude" } : {}),
        },
      });
    }
  } catch {
    // Silent failure
  }
}

// ── Schedule weekly sleep insight (Monday 9am) ─────

async function scheduleWeeklyInsight(): Promise<void> {
  try {
    await cancelNotificationsWithTag("weekly-insight");

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Tu resumen semanal de sueno",
        body: "Mira como mejoro tu descanso esta semana.",
        data: { screen: "/(tabs)/sleep", tag: "weekly-insight" },
        ...(Platform.OS === "android" ? { channelId: "insights" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.WEEKLY,
        weekday: 2, // Monday (1=Sunday in expo-notifications)
        hour: 9,
        minute: 0,
        ...(Platform.OS === "android" ? { channelId: "insights" } : {}),
      },
    });
  } catch {
    // Silent failure
  }
}

// ── Reschedule all ─────────────────────────────────
// Called when user finishes onboarding or changes settings.

async function rescheduleAll(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const defaults = getChronotypeDefaults();
    const sleepHours = Preferences.getGoalSleepHours();

    // Bedtime reminder based on chronotype wake time
    await scheduleBedtimeReminder(
      defaults.wakeHour,
      defaults.wakeMinute,
      sleepHours,
    );

    // Morning affirmation: 15 min after wake
    await scheduleMorningAffirmation(
      defaults.wakeHour,
      defaults.wakeMinute,
    );

    // Evening affirmation: 2h before bedtime
    await scheduleEveningAffirmation(
      defaults.bedtimeHour,
      defaults.bedtimeMinute,
    );

    // Gratitude reminders: Wednesday and Sunday evenings (1h before bedtime)
    let gratitudeHour = defaults.bedtimeHour - 1;
    if (gratitudeHour < 0) gratitudeHour += 24;
    await scheduleGratitudeReminders(
      gratitudeHour,
      defaults.bedtimeMinute,
      [1, 4], // Sunday=1, Wednesday=4
    );

    // Weekly sleep insight: Monday 9am
    await scheduleWeeklyInsight();
  } catch {
    // Silent failure
  }
}

// ── Notification response handler ──────────────────
// Navigates to the correct screen when user taps a notification.

function setupResponseHandler(router: {
  push: (href: string) => void;
}): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    try {
      const data = response.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      const screen = data?.screen;
      if (typeof screen === "string" && screen.length > 0) {
        router.push(screen);
      }
    } catch {
      // Silent failure — navigation error shouldn't crash
    }
  });
}

// ── Helpers ────────────────────────────────────────

async function cancelNotificationsWithTag(tag: string): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const toCancel = scheduled.filter(
      (n) => (n.content.data as Record<string, unknown> | undefined)?.tag === tag,
    );
    await Promise.all(
      toCancel.map((n) =>
        Notifications.cancelScheduledNotificationAsync(n.identifier),
      ),
    );
  } catch {
    // Silent failure
  }
}

// ── Public API ─────────────────────────────────────

async function cancelAll(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Silent failure
  }
}

export const notificationService = {
  setupChannels,
  requestPermissions,
  scheduleBedtimeReminder,
  scheduleMorningAffirmation,
  scheduleEveningAffirmation,
  scheduleGratitudeReminders,
  scheduleWeeklyInsight,
  rescheduleAll,
  cancelAll,
  setupResponseHandler,
};
