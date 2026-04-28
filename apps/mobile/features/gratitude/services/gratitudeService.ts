import { eq, desc, and, sql, isNull, asc } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import {
  gratitudeEntries,
  gratitudePrompts,
  streaks,
} from "@amanecer/db/schema";
import { ulid, toDateString } from "@amanecer/shared-utils";
import type { MoodLevel } from "@amanecer/shared-types";

import { buildUserContext } from "../../ai-coach/services/personalizationService";

const DEFAULT_USER_ID = "local";

// ── Prompt Category Mapping ───────────────────────

type PromptTimeCategory = "morning" | "evening" | "general";

/**
 * Map context to optimal prompt category considering mood trend.
 * Low mood trend: prefer "subtraction" or "person" prompts.
 * Stable/improving: prefer time-appropriate prompts.
 */
function selectPromptCategory(
  timeOfDay: "morning" | "afternoon" | "evening" | "night",
  moodTrend: "improving" | "declining" | "stable" | "insufficient_data",
): PromptTimeCategory {
  // When mood is declining, evening/subtraction prompts can help with perspective
  if (moodTrend === "declining") {
    return "evening"; // Evening prompts focus on reflection
  }

  if (timeOfDay === "morning") return "morning";
  if (timeOfDay === "evening" || timeOfDay === "night") return "evening";
  return "general";
}

/**
 * Get a prompt for the given time of day with personalization.
 * 1. Builds user context
 * 2. Selects prompt category based on time + mood trend
 * 3. Avoids recently used prompts
 */
export async function getTodayPrompt(
  timeOfDay: PromptTimeCategory,
) {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  // Try personalized selection
  try {
    const context = await buildUserContext();
    const personalizedCategory = selectPromptCategory(
      context.timeOfDay,
      context.moodTrend,
    );

    // Use personalized category (override the passed timeOfDay if we have context)
    const effectiveCategory = personalizedCategory;

    const categoryFilter = sql`(${gratitudePrompts.category} = ${effectiveCategory} OR ${gratitudePrompts.category} = 'general')`;

    // Try prompts not used recently
    const fresh = await db
      .select()
      .from(gratitudePrompts)
      .where(
        and(
          categoryFilter,
          sql`(${gratitudePrompts.lastUsedAt} IS NULL OR ${gratitudePrompts.lastUsedAt} < ${Math.floor(fourteenDaysAgo.getTime() / 1000)})`,
        ),
      )
      .orderBy(sql`RANDOM()`)
      .limit(1);

    if (fresh[0]) {
      return fresh[0];
    }

    // Fallback: least recently used prompt matching personalized category
    const leastRecent = await db
      .select()
      .from(gratitudePrompts)
      .where(categoryFilter)
      .orderBy(asc(gratitudePrompts.lastUsedAt))
      .limit(1);

    if (leastRecent[0]) {
      return leastRecent[0];
    }
  } catch {
    // Fallback to non-personalized selection on any error
  }

  // Fallback: original behavior
  const categoryFilter =
    timeOfDay === "general"
      ? sql`1 = 1`
      : sql`(${gratitudePrompts.category} = ${timeOfDay} OR ${gratitudePrompts.category} = 'general')`;

  const fresh = await db
    .select()
    .from(gratitudePrompts)
    .where(
      and(
        categoryFilter,
        sql`(${gratitudePrompts.lastUsedAt} IS NULL OR ${gratitudePrompts.lastUsedAt} < ${Math.floor(fourteenDaysAgo.getTime() / 1000)})`,
      ),
    )
    .orderBy(sql`RANDOM()`)
    .limit(1);

  if (fresh[0]) {
    return fresh[0];
  }

  const leastRecent = await db
    .select()
    .from(gratitudePrompts)
    .where(categoryFilter)
    .orderBy(asc(gratitudePrompts.lastUsedAt))
    .limit(1);

  return leastRecent[0] ?? null;
}

/** Create a new gratitude entry and mark the prompt as used. */
export async function createEntry(
  content: string,
  mood: MoodLevel | null,
  promptId: string | null,
  photoUris: string[] = [],
  voiceNoteUri: string | null = null,
  tags: string[] = [],
) {
  const now = new Date();
  const id = ulid();

  await db.insert(gratitudeEntries).values({
    id,
    userId: DEFAULT_USER_ID,
    content,
    mood,
    promptId,
    photoUris: JSON.stringify(photoUris),
    voiceNoteUri,
    tags: JSON.stringify(tags),
    isEncrypted: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    syncedAt: null,
  });

  // Mark prompt as used
  if (promptId) {
    await db
      .update(gratitudePrompts)
      .set({
        lastUsedAt: now,
        timesUsed: sql`${gratitudePrompts.timesUsed} + 1`,
      })
      .where(eq(gratitudePrompts.id, promptId));
  }

  // Return the created entry
  const entry = await db
    .select()
    .from(gratitudeEntries)
    .where(eq(gratitudeEntries.id, id))
    .limit(1);

  return entry[0]!;
}

/** Get recent gratitude entries, most recent first. */
export async function getRecentEntries(limit = 50) {
  return db
    .select()
    .from(gratitudeEntries)
    .where(
      and(
        eq(gratitudeEntries.userId, DEFAULT_USER_ID),
        isNull(gratitudeEntries.deletedAt),
      ),
    )
    .orderBy(desc(gratitudeEntries.createdAt))
    .limit(limit);
}

/** Get or create the streak record for gratitude. */
export async function getStreak() {
  const existing = await db
    .select()
    .from(streaks)
    .where(
      and(
        eq(streaks.userId, DEFAULT_USER_ID),
        eq(streaks.feature, "gratitude"),
      ),
    )
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  // Create a new streak record
  const id = ulid();
  const now = new Date();

  await db.insert(streaks).values({
    id,
    userId: DEFAULT_USER_ID,
    feature: "gratitude",
    currentDays: 0,
    longestDays: 0,
    lastActiveDate: null,
    gardenLevel: 0,
    gardenStage: "seed",
    graceDaysUsed: 0,
    maxGraceDays: 1,
    createdAt: now,
    updatedAt: now,
  });

  const created = await db
    .select()
    .from(streaks)
    .where(eq(streaks.id, id))
    .limit(1);

  return created[0]!;
}

/**
 * Update the gratitude streak based on today's date.
 * Increments if today is a new day, resets if more than 1 day
 * was missed (respecting grace days).
 */
export async function updateStreak() {
  const streak = await getStreak();
  const today = toDateString(new Date());
  const now = new Date();

  // Already active today
  if (streak.lastActiveDate === today) {
    return streak;
  }

  let newCurrentDays = streak.currentDays;
  let newGraceDaysUsed = streak.graceDaysUsed;

  if (streak.lastActiveDate) {
    const lastDate = new Date(streak.lastActiveDate);
    const todayDate = new Date(today);
    const diffMs = todayDate.getTime() - lastDate.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffDays === 1) {
      // Consecutive day
      newCurrentDays += 1;
      newGraceDaysUsed = 0;
    } else if (
      diffDays === 2 &&
      newGraceDaysUsed < streak.maxGraceDays
    ) {
      // Missed 1 day, use grace
      newCurrentDays += 1;
      newGraceDaysUsed += 1;
    } else {
      // Streak broken
      newCurrentDays = 1;
      newGraceDaysUsed = 0;
    }
  } else {
    // First ever entry
    newCurrentDays = 1;
  }

  const newLongestDays = Math.max(streak.longestDays, newCurrentDays);
  const newGardenLevel = computeGardenLevel(newCurrentDays);
  const newGardenStage = computeGardenStage(newGardenLevel);

  await db
    .update(streaks)
    .set({
      currentDays: newCurrentDays,
      longestDays: newLongestDays,
      lastActiveDate: today,
      gardenLevel: newGardenLevel,
      gardenStage: newGardenStage,
      graceDaysUsed: newGraceDaysUsed,
      updatedAt: now,
    })
    .where(eq(streaks.id, streak.id));

  const updated = await db
    .select()
    .from(streaks)
    .where(eq(streaks.id, streak.id))
    .limit(1);

  return updated[0]!;
}

/** Soft-delete a gratitude entry by setting deletedAt. */
export async function deleteEntry(id: string) {
  await db
    .update(gratitudeEntries)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(gratitudeEntries.id, id));
}

function computeGardenLevel(days: number): number {
  if (days >= 30) return 4;
  if (days >= 14) return 3;
  if (days >= 7) return 2;
  if (days >= 3) return 1;
  return 0;
}

function computeGardenStage(
  level: number,
): "seed" | "sprout" | "bloom" | "tree" | "forest" {
  const stages = ["seed", "sprout", "bloom", "tree", "forest"] as const;
  return stages[Math.min(level, stages.length - 1)]!;
}
