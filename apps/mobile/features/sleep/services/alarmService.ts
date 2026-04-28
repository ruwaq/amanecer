import { eq, and, asc } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import { alarms } from "@amanecer/db/schema";
import { ulid } from "@amanecer/shared-utils";
import type { Alarm } from "@amanecer/shared-types";

const DEFAULT_USER_ID = "local";

/** Get all non-deleted alarms for the local user. */
export async function getAlarms() {
  return db
    .select()
    .from(alarms)
    .where(eq(alarms.userId, DEFAULT_USER_ID))
    .orderBy(asc(alarms.hour), asc(alarms.minute));
}

/** Create a new alarm with a ULID. */
export async function createAlarm(
  data: Omit<Alarm, "id" | "userId" | "createdAt" | "updatedAt">,
) {
  const id = ulid();
  const now = new Date();

  await db.insert(alarms).values({
    id,
    userId: DEFAULT_USER_ID,
    hour: data.hour,
    minute: data.minute,
    enabled: data.enabled,
    label: data.label,
    daysOfWeek: JSON.stringify(data.daysOfWeek),
    soundUri: data.soundUri,
    vibrate: data.vibrate,
    captchaType: data.captchaType,
    smartWakeWindow: data.smartWakeWindow,
    gradualVolume: data.gradualVolume,
    gradualVolumeMinutes: data.gradualVolumeMinutes,
    snoozeDuration: data.snoozeDuration,
    maxSnoozes: data.maxSnoozes,
    maxVolume: data.maxVolume ?? 1.0,
    nextTriggerAt: null,
    createdAt: now,
    updatedAt: now,
  });

  const created = await db
    .select()
    .from(alarms)
    .where(eq(alarms.id, id))
    .limit(1);

  return created[0]!;
}

/** Update specific fields of an alarm. */
export async function updateAlarm(
  id: string,
  data: Partial<
    Omit<Alarm, "id" | "userId" | "createdAt" | "updatedAt">
  >,
) {
  const updates: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (data.hour !== undefined) updates.hour = data.hour;
  if (data.minute !== undefined) updates.minute = data.minute;
  if (data.enabled !== undefined) updates.enabled = data.enabled;
  if (data.label !== undefined) updates.label = data.label;
  if (data.daysOfWeek !== undefined)
    updates.daysOfWeek = JSON.stringify(data.daysOfWeek);
  if (data.soundUri !== undefined) updates.soundUri = data.soundUri;
  if (data.vibrate !== undefined) updates.vibrate = data.vibrate;
  if (data.captchaType !== undefined)
    updates.captchaType = data.captchaType;
  if (data.smartWakeWindow !== undefined)
    updates.smartWakeWindow = data.smartWakeWindow;
  if (data.gradualVolume !== undefined)
    updates.gradualVolume = data.gradualVolume;
  if (data.gradualVolumeMinutes !== undefined)
    updates.gradualVolumeMinutes = data.gradualVolumeMinutes;
  if (data.snoozeDuration !== undefined)
    updates.snoozeDuration = data.snoozeDuration;
  if (data.maxSnoozes !== undefined)
    updates.maxSnoozes = data.maxSnoozes;
  if (data.maxVolume !== undefined)
    updates.maxVolume = data.maxVolume;

  await db.update(alarms).set(updates).where(eq(alarms.id, id));

  const updated = await db
    .select()
    .from(alarms)
    .where(eq(alarms.id, id))
    .limit(1);

  return updated[0] ?? null;
}

/** Toggle the enabled state of an alarm. */
export async function toggleAlarm(id: string) {
  const current = await db
    .select({ enabled: alarms.enabled })
    .from(alarms)
    .where(eq(alarms.id, id))
    .limit(1);

  if (!current[0]) {
    throw new Error(`Alarm not found: ${id}`);
  }

  const newEnabled = !current[0].enabled;

  await db
    .update(alarms)
    .set({ enabled: newEnabled, updatedAt: new Date() })
    .where(eq(alarms.id, id));

  return newEnabled;
}

/** Soft-delete an alarm by removing it from results. */
export async function deleteAlarm(id: string) {
  // Hard delete since alarms table has no deletedAt column
  await db.delete(alarms).where(eq(alarms.id, id));
}

/**
 * Get the next enabled alarm based on time of day.
 * Returns the earliest enabled alarm or null.
 */
export async function getNextAlarm() {
  const enabled = await db
    .select()
    .from(alarms)
    .where(
      and(
        eq(alarms.userId, DEFAULT_USER_ID),
        eq(alarms.enabled, true),
      ),
    )
    .orderBy(asc(alarms.hour), asc(alarms.minute));

  if (enabled.length === 0) return null;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Find the next alarm that hasn't passed today
  const upcoming = enabled.find((a) => {
    const alarmMinutes = a.hour * 60 + a.minute;
    return alarmMinutes > currentMinutes;
  });

  // If none found today, the next alarm is tomorrow's earliest
  return upcoming ?? enabled[0] ?? null;
}
