import { sql } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import { mmkv } from "../../../shared/services/storage";
import { useSleepStore } from "../../sleep/stores/sleepStore";
import { useGratitudeStore } from "../../gratitude/stores/gratitudeStore";
import { useAffirmationStore } from "../../affirmations/stores/affirmationStore";
import { useHabitStore } from "../../habits/stores/habitStore";
import { useCoachStore } from "../../ai-coach/stores/coachStore";

/**
 * Delete all user data from all tables and clear MMKV preferences.
 */
export async function deleteAllData(): Promise<void> {
  // Delete from all tables atomically (order matters due to foreign keys)
  await db.run(sql`BEGIN TRANSACTION`);
  try {
    await db.run(sql`DELETE FROM affirmation_views`);
    await db.run(sql`DELETE FROM affirmations`);
    await db.run(sql`DELETE FROM affirmation_categories`);
    await db.run(sql`DELETE FROM sleep_phases`);
    await db.run(sql`DELETE FROM sleep_audio_events`);
    await db.run(sql`DELETE FROM sleep_environment`);
    await db.run(sql`DELETE FROM sleep_sessions`);
    await db.run(sql`DELETE FROM gratitude_entries`);
    await db.run(sql`DELETE FROM mood_records`);
    await db.run(sql`DELETE FROM streaks`);
    await db.run(sql`DELETE FROM habit_completions`);
    await db.run(sql`DELETE FROM habits`);
    await db.run(sql`DELETE FROM ai_messages`);
    await db.run(sql`DELETE FROM ai_conversations`);
    await db.run(sql`DELETE FROM alarms`);
    await db.run(sql`DELETE FROM tags`);
    await db.run(sql`DELETE FROM user_achievements`);
    await db.run(sql`DELETE FROM settings`);
    await db.run(sql`DELETE FROM users`);
    await db.run(sql`COMMIT`);
  } catch (e) {
    await db.run(sql`ROLLBACK`);
    throw e;
  }

  // Clear all MMKV preferences
  mmkv.clearAll();

  // Reset all in-memory Zustand stores
  useSleepStore.setState(useSleepStore.getInitialState());
  useGratitudeStore.setState(useGratitudeStore.getInitialState());
  useAffirmationStore.setState(useAffirmationStore.getInitialState());
  useHabitStore.setState(useHabitStore.getInitialState());
  useCoachStore.setState(useCoachStore.getInitialState());
}
