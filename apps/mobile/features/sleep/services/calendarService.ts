import * as Calendar from "expo-calendar";
import { Platform } from "react-native";

import type { Alarm } from "@amanecer/shared-types";

import { errorTrackingService } from "../../../shared/services/errorTrackingService";

const CALENDAR_TITLE = "Amanecer";

/**
 * Get or create the Amanecer calendar.
 * Returns the calendar ID, or throws if permission is denied.
 */
async function getOrCreateCalendar(): Promise<string> {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Calendar permission not granted");
  }

  const calendars = await Calendar.getCalendarsAsync(
    Calendar.EntityTypes.EVENT,
  );
  const existing = calendars.find((c) => c.title === CALENDAR_TITLE);
  if (existing) return existing.id;

  // Create new calendar
  const defaultCalendarSource =
    Platform.OS === "ios"
      ? calendars.find((c) => c.source?.isLocalAccount)?.source
      : {
          isLocalAccount: true,
          name: CALENDAR_TITLE,
          type: Calendar.CalendarType.LOCAL as string,
        };

  const newCalendarId = await Calendar.createCalendarAsync({
    title: CALENDAR_TITLE,
    color: "#F59E0B", // Amber primary
    entityType: Calendar.EntityTypes.EVENT,
    sourceId: (defaultCalendarSource as Record<string, string> | undefined)?.id,
    source: defaultCalendarSource as Calendar.Source,
    name: "amanecer",
    ownerAccount: "amanecer",
    accessLevel: Calendar.CalendarAccessLevel.OWNER,
  });

  return newCalendarId;
}

/**
 * Sync an alarm to the phone calendar.
 * Creates an event for the next occurrence of the alarm.
 * Non-critical: silently fails if calendar access is unavailable.
 */
export async function syncAlarmToCalendar(alarm: Alarm): Promise<void> {
  try {
    const calendarId = await getOrCreateCalendar();

    if (!alarm.enabled) {
      await removeAlarmFromCalendar(alarm.id);
      return;
    }

    // Compute next occurrence
    const now = new Date();
    const eventDate = new Date();
    eventDate.setHours(alarm.hour, alarm.minute, 0, 0);

    if (eventDate <= now) {
      eventDate.setDate(eventDate.getDate() + 1);
    }

    const endDate = new Date(eventDate);
    endDate.setMinutes(endDate.getMinutes() + 30); // 30-minute event

    const title = alarm.label || "Alarma Amanecer";
    const timeStr = `${alarm.hour.toString().padStart(2, "0")}:${alarm.minute.toString().padStart(2, "0")}`;

    await Calendar.createEventAsync(calendarId, {
      title: `${title} (${timeStr})`,
      startDate: eventDate,
      endDate: endDate,
      notes: `Alarm ID: ${alarm.id}`,
      alarms: [], // No calendar alarms -- the app handles notifications
    });
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "syncAlarmToCalendar" },
    });
  }
}

/**
 * Remove all calendar events associated with an alarm ID.
 * Non-critical: silently fails if calendar access is unavailable.
 */
export async function removeAlarmFromCalendar(alarmId: string): Promise<void> {
  try {
    const calendarId = await getOrCreateCalendar();
    const start = new Date();
    const end = new Date();
    end.setFullYear(end.getFullYear() + 1);

    const events = await Calendar.getEventsAsync([calendarId], start, end);
    const alarmEvents = events.filter((e) => e.notes?.includes(alarmId));

    for (const event of alarmEvents) {
      await Calendar.deleteEventAsync(event.id);
    }
  } catch (err) {
    errorTrackingService.captureException(err, {
      feature: "sleep",
      tags: { operation: "removeAlarmFromCalendar" },
    });
  }
}
