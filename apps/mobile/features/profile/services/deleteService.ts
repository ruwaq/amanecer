import { sql } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import { mmkv } from "../../../shared/services/storage";

/**
 * Delete all user data from all tables and clear MMKV preferences.
 */
export async function deleteAllData(): Promise<void> {
  // Delete from all tables (order matters due to foreign keys)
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
  await db.run(sql`DELETE FROM ai_messages`);
  await db.run(sql`DELETE FROM ai_conversations`);
  await db.run(sql`DELETE FROM alarms`);
  await db.run(sql`DELETE FROM tags`);
  await db.run(sql`DELETE FROM user_achievements`);
  await db.run(sql`DELETE FROM settings`);
  await db.run(sql`DELETE FROM users`);

  // Clear all MMKV preferences
  mmkv.clearAll();
}
