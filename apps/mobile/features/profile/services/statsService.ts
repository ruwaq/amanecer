import { sql, count, avg } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import {
  sleepSessions,
  affirmationViews,
  gratitudeEntries,
} from "@amanecer/db/schema";

export type ProfileStats = {
  totalNights: number;
  avgSleepScore: number;
  totalAffirmationsViewed: number;
  totalGratitudeEntries: number;
};

/**
 * Aggregate real stats from the database.
 * Returns zero-based defaults when no data exists.
 */
export async function getStats(): Promise<ProfileStats> {
  try {
    const [nightsResult, scoreResult, affirmationsResult, gratitudeResult] =
      await Promise.all([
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
      ]);

    const totalNights = nightsResult[0]?.total ?? 0;
    const avgRaw = scoreResult[0]?.avg;
    const avgSleepScore =
      avgRaw != null ? Math.round(Number(avgRaw)) : 0;
    const totalAffirmationsViewed = affirmationsResult[0]?.total ?? 0;
    const totalGratitudeEntries = gratitudeResult[0]?.total ?? 0;

    return {
      totalNights,
      avgSleepScore,
      totalAffirmationsViewed,
      totalGratitudeEntries,
    };
  } catch (error) {
    // On DB error, return zeros rather than crashing the profile screen
    if (error instanceof Error) {
      throw new Error(`Error al cargar estadisticas: ${error.message}`);
    }
    throw error;
  }
}
