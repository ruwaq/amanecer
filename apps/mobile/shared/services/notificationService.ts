import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationVisibility,
  SchedulableTriggerInputTypes,
} from "expo-notifications";

import { errorTrackingService } from "./errorTrackingService";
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
      importance: AndroidImportance.LOW, // Silent: no sound, no vibration, no heads-up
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
    Notifications.setNotificationChannelAsync("habits", {
      name: "Recordatorios de habitos",
      importance: AndroidImportance.DEFAULT,
      enableVibrate: true,
      vibrationPattern: [0, 100],
      sound: "default",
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
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "requestPermissions" },
    });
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
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "scheduleBedtimeReminder" },
    });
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
        data: { screen: "/(tabs)/affirm", tag: "morning-affirmation" },
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
    });
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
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
        data: { screen: "/(tabs)/affirm", tag: "evening-affirmation" },
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
    });
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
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
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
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
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
  }
}

// ── Reschedule all ─────────────────────────────────
// Called when user finishes onboarding or changes settings.

// ── Map user preference strings to weekday arrays ──
// expo-notifications weekday: 1=Sunday, 2=Monday, ..., 7=Saturday

function parseGratitudeDays(pref: string): number[] {
  switch (pref) {
    case "mon_wed_fri":
      return [2, 4, 6]; // Mon, Wed, Fri
    case "tue_thu_sat":
      return [3, 5, 7]; // Tue, Thu, Sat
    case "every_day":
      return [1, 2, 3, 4, 5, 6, 7];
    case "twice_week":
      return [1, 4]; // Sun, Wed
    default:
      return [3, 5, 7]; // Default: Tue, Thu, Sat
  }
}

function parseMorningDelay(pref: string): number {
  switch (pref) {
    case "on_wake":
      return 0;
    case "15min":
      return 15;
    case "30min":
      return 30;
    case "1h":
      return 60;
    default:
      return 15;
  }
}

// ── Schedule habit reminders ─────────────────────
// Per-habit reminders based on each habit's configured time

async function scheduleHabitReminders(
  habitReminders: Array<{ name: string; hour: number; minute: number }>,
): Promise<void> {
  try {
    await cancelNotificationsWithTag("habit-reminder");

    for (const habit of habitReminders) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: habit.name,
          body: "Es hora de completar tu habito.",
          data: { screen: "/(tabs)/habits", tag: "habit-reminder" },
          ...(Platform.OS === "android" ? { channelId: "habits" } : {}),
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DAILY,
          hour: habit.hour,
          minute: habit.minute,
          ...(Platform.OS === "android" ? { channelId: "habits" } : {}),
        },
      });
    }
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
  }
}

async function rescheduleAll(): Promise<void> {
  try {
    // Check if notifications are enabled
    if (!Preferences.getNotificationsEnabled()) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const defaults = getChronotypeDefaults();
    const sleepHours = Preferences.getGoalSleepHours();

    // 1. Bedtime reminder — use user's bedtime preference
    const bedtimeStr = Preferences.getBedtimeReminder(); // "HH:mm"
    const [bedH, bedM] = bedtimeStr.split(":").map(Number) as [number, number];
    // Schedule reminder 30 min before bedtime
    let reminderMin = bedH * 60 + bedM - 30;
    if (reminderMin < 0) reminderMin += 24 * 60;
    await scheduleBedtimeReminder(
      defaults.wakeHour,
      defaults.wakeMinute,
      sleepHours,
    );

    // 2. Morning affirmation — use user's delay preference
    const delayMinutes = parseMorningDelay(Preferences.getMorningAffirmationDelay());
    let wakeTotal = defaults.wakeHour * 60 + defaults.wakeMinute + delayMinutes;
    if (wakeTotal >= 24 * 60) wakeTotal -= 24 * 60;

    await cancelNotificationsWithTag("morning-affirmation");
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Tu afirmacion de la manana",
        body: "Empieza el dia con una intencion positiva.",
        data: { screen: "/(tabs)/affirm", tag: "morning-affirmation" },
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: Math.floor(wakeTotal / 60) % 24,
        minute: wakeTotal % 60,
        ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
      },
    });

    // 3. Evening affirmation: 2h before bedtime
    await scheduleEveningAffirmation(bedH, bedM);

    // 4. Gratitude reminders — use user's day pattern preference
    const gratitudeDays = parseGratitudeDays(Preferences.getGratitudeDays());
    let gratitudeHour = bedH - 1;
    if (gratitudeHour < 0) gratitudeHour += 24;
    await scheduleGratitudeReminders(
      gratitudeHour,
      bedM,
      gratitudeDays,
    );

    // 5. Weekly sleep insight: Monday 9am
    await scheduleWeeklyInsight();

    // 6. Silent affirmation notifications are scheduled separately
    // via notificationService.scheduleAffirmationNotifications()
    // called from the affirmation store with real DB texts.
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
  }
}

// ── Silent affirmation notifications ─────────────
// Delivers affirmations as silent notifications throughout the day.
// Science: 2-3 per day at varied times maximizes impact without fatigue.
// Morning (post-wake), midday, and early evening are optimal windows.

// Varied titles to keep notifications feeling personal, not robotic
const AFFIRMATION_TITLES = [
  "Un momento para ti",
  "Respira",
  "Para ti",
  "Recuerda",
  "Momento de calma",
];

function pickTitle(): string {
  return AFFIRMATION_TITLES[Math.floor(Math.random() * AFFIRMATION_TITLES.length)]!;
}

// Random minute within a time window to prevent habituation
function randomMinuteInWindow(startHour: number, endHour: number): { hour: number; minute: number } {
  const totalMinutes = (endHour - startHour) * 60;
  const randomOffset = Math.floor(Math.random() * totalMinutes);
  return {
    hour: startHour + Math.floor(randomOffset / 60),
    minute: randomOffset % 60,
  };
}

async function scheduleAffirmationNotifications(
  affirmationTexts: string[],
  _wakeHour: number,
): Promise<void> {
  try {
    await cancelNotificationsWithTag("silent-affirmation");

    if (affirmationTexts.length === 0) return;

    // Schedule for the next 7 days with different affirmations each day
    // This avoids iOS 64-notification limit (7 days × 2/day = 14 notifications)
    // and provides rotation without repeats
    const DAYS_AHEAD = 7;
    let textIdx = 0;

    // 2 time windows per day (science-backed):
    // - Midday (12:00-13:30): cognitive refresh
    // - Late afternoon (17:00-18:30): pre-evening reflection
    const windows = [
      { startHour: 12, endHour: 13 },
      { startHour: 17, endHour: 18 },
    ];

    for (let day = 0; day < DAYS_AHEAD; day++) {
      for (const window of windows) {
        const text = affirmationTexts[textIdx % affirmationTexts.length]!;
        textIdx++;

        const { hour, minute } = randomMinuteInWindow(window.startHour, window.endHour);

        // Calculate the exact date for this notification
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + day);
        targetDate.setHours(hour, minute, 0, 0);

        // Skip if in the past
        if (targetDate <= new Date()) continue;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: pickTitle(),
            body: text,
            sound: false,
            data: { screen: "/(tabs)/affirm", tag: "silent-affirmation" },
            ...(Platform.OS === "android"
              ? { channelId: "affirmations" }
              : {}),
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: targetDate,
            ...(Platform.OS === "android" ? { channelId: "affirmations" } : {}),
          },
        });
      }
    }
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
  }
}

// ── Notification response handler ──────────────────
// Navigates to the correct screen when user taps a notification.

function setupResponseHandler(router: {
  push: (href: string) => void;
}): Notifications.EventSubscription {
  // Only these screen routes are allowed from notification data
  const VALID_SCREENS = new Set([
    "/(tabs)/sleep", "/(tabs)/affirm", "/(tabs)/gratitude",
    "/(tabs)/habits", "/(tabs)/profile",
    "/(modals)/quick-gratitude", "/(modals)/ai-coach",
  ]);

  // Only these keys are allowed in notification data (reject unknown params)
  const ALLOWED_DATA_KEYS = new Set(["screen", "tag"]);

  return Notifications.addNotificationResponseReceivedListener((response) => {
    try {
      const data = response.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      if (!data) return;

      // Reject notifications with unexpected data keys
      const dataKeys = Object.keys(data);
      if (dataKeys.some((key) => !ALLOWED_DATA_KEYS.has(key))) return;

      const screen = data.screen;
      if (typeof screen === "string" && VALID_SCREENS.has(screen)) {
        router.push(screen);
      }
    } catch (err) {
      errorTrackingService.captureException(err, {
        feature: "shared",
        tags: { operation: "notificationResponseHandler" },
      });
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
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
  }
}

// ── Public API ─────────────────────────────────────

async function cancelAll(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "shared",
      tags: { operation: "notificationScheduling" },
    });
  }
}

export const notificationService = {
  setupChannels,
  requestPermissions,
  scheduleBedtimeReminder,
  scheduleMorningAffirmation,
  scheduleEveningAffirmation,
  scheduleGratitudeReminders,
  scheduleHabitReminders,
  scheduleAffirmationNotifications,
  scheduleWeeklyInsight,
  rescheduleAll,
  cancelAll,
  setupResponseHandler,
};
