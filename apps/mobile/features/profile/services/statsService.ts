import { sql, count, avg } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import {
  sleepSessions,
  affirmationViews,
  gratitudeEntries,
  habits,
  habitCompletions,
} from "@amanecer/db/schema";

export type ProfileStats = {
  totalNights: number;
  avgSleepScore: number;
  totalAffirmationsViewed: number;
  totalGratitudeEntries: number;
  totalHabits: number;
  totalHabitCompletions: number;
};

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
let cachedStats: ProfileStats | null = null;
let cacheTimestamp = 0;

/** Invalidate stats cache (call after data mutations) */
export function invalidateStatsCache(): void {
  cachedStats = null;
  cacheTimestamp = 0;
}

/**
 * Aggregate real stats from the database.
 * Returns cached result if less than 5 minutes old.
 */
export async function getStats(): Promise<ProfileStats> {
  if (cachedStats && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedStats;
  }

  try {
    const [
      nightsResult,
      scoreResult,
      affirmationsResult,
      gratitudeResult,
      habitsResult,
      habitCompletionsResult,
    ] = await Promise.all([
        // Total completed sleep sessions
        db
          .select({ total: count() })
          .from(sleepSessions)
          .where(sql`${sleepSessions.endedAt} IS NOT NULL`),

        // Average sleep score (only from sessions with a score)
        db
          .select({ avg: avg(sleepSessions.sleepScore) })
          .from(sleepSessions)
          .where(sql`${sleepSessions.sleepScore} IS NOT NULL`),

        // Total affirmation views
        db.select({ total: count() }).from(affirmationViews),

        // Total gratitude entries (not deleted)
        db
          .select({ total: count() })
          .from(gratitudeEntries)
          .where(sql`${gratitudeEntries.deletedAt} IS NULL`),

        // Total active habits
        db
          .select({ total: count() })
          .from(habits)
          .where(sql`${habits.deletedAt} IS NULL AND ${habits.isArchived} = 0`),

        // Total habit completions
        db.select({ total: count() }).from(habitCompletions),
      ]);

    const totalNights = nightsResult[0]?.total ?? 0;
    const avgRaw = scoreResult[0]?.avg;
    const avgSleepScore =
      avgRaw != null ? Math.round(Number(avgRaw)) : 0;
    const totalAffirmationsViewed = affirmationsResult[0]?.total ?? 0;
    const totalGratitudeEntries = gratitudeResult[0]?.total ?? 0;
    const totalHabits = habitsResult[0]?.total ?? 0;
    const totalHabitCompletions = habitCompletionsResult[0]?.total ?? 0;

    const stats: ProfileStats = {
      totalNights,
      avgSleepScore,
      totalAffirmationsViewed,
      totalGratitudeEntries,
      totalHabits,
      totalHabitCompletions,
    };

    cachedStats = stats;
    cacheTimestamp = Date.now();

    return stats;
  } catch (error) {
    // On DB error, return zeros rather than crashing the profile screen
    if (error instanceof Error) {
      throw new Error(`Error al cargar estadisticas: ${error.message}`);
    }
    throw error;
  }
}
