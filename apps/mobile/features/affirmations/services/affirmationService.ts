import { eq, desc, sql, asc, and } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import {
  affirmations,
  affirmationCategories,
  affirmationViews,
} from "@amanecer/db/schema";
import { ulid } from "@amanecer/shared-utils";
import type { AffirmationSurface } from "@amanecer/shared-types";

import { buildUserContext } from "../../ai-coach/services/personalizationService";

// ── Category Relevance Mapping ────────────────────

const CATEGORY_RELEVANCE: Record<
  string,
  {
    moodRange: [number, number];
    timeOfDay: Array<"morning" | "afternoon" | "evening" | "night">;
    sleepDecline: boolean;
  }
> = {
  calm: {
    moodRange: [1, 3],
    timeOfDay: ["evening", "night"],
    sleepDecline: true,
  },
  confidence: {
    moodRange: [1, 3],
    timeOfDay: ["morning", "afternoon", "evening", "night"],
    sleepDecline: false,
  },
  growth: {
    moodRange: [3, 5],
    timeOfDay: ["morning", "afternoon"],
    sleepDecline: false,
  },
  gratitude: {
    moodRange: [2, 5],
    timeOfDay: ["morning", "afternoon", "evening"],
    sleepDecline: false,
  },
  health: {
    moodRange: [1, 5],
    timeOfDay: ["morning", "afternoon", "evening", "night"],
    sleepDecline: true,
  },
};

/**
 * Get today's affirmation with personalization.
 * 1. Builds user context
 * 2. Determines best category based on context
 * 3. Selects affirmation from that category not seen recently
 * 4. Prefers AI-generated affirmations if available
 */
export async function getTodayAffirmation() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  try {
    const context = await buildUserContext();

    // Score categories by relevance to context
    const categories = await getCategories();
    const scoredCategories = categories.map((cat) => {
      const relevance = CATEGORY_RELEVANCE[cat.name];
      let score = 0;

      if (relevance) {
        const mood = context.moodAvg ?? 3;
        if (mood >= relevance.moodRange[0] && mood <= relevance.moodRange[1]) {
          score += 20;
        }
        if (relevance.timeOfDay.includes(context.timeOfDay)) {
          score += 15;
        }
        if (relevance.sleepDecline && context.sleepTrend === "declining") {
          score += 10;
        }
      }

      // Boost favorite categories
      if (context.favoriteCategories.includes(cat.id)) {
        score += 10;
      }

      return { category: cat, score };
    });

    scoredCategories.sort((a, b) => b.score - a.score);
    const bestCategory = scoredCategories[0]?.category;

    if (bestCategory) {
      // Try AI-generated first (source = "ai"), then any from best category
      const aiUnseen = await db
        .select()
        .from(affirmations)
        .where(
          and(
            eq(affirmations.categoryId, bestCategory.id),
            eq(affirmations.source, "ai"),
            sql`${affirmations.lastViewedAt} IS NULL OR ${affirmations.lastViewedAt} < ${Math.floor(sevenDaysAgo.getTime() / 1000)}`,
          ),
        )
        .orderBy(sql`RANDOM()`)
        .limit(1);

      if (aiUnseen[0]) {
        return aiUnseen[0];
      }

      // Try any unseen from best category
      const categoryUnseen = await db
        .select()
        .from(affirmations)
        .where(
          and(
            eq(affirmations.categoryId, bestCategory.id),
            sql`${affirmations.lastViewedAt} IS NULL OR ${affirmations.lastViewedAt} < ${Math.floor(sevenDaysAgo.getTime() / 1000)}`,
          ),
        )
        .orderBy(sql`RANDOM()`)
        .limit(1);

      if (categoryUnseen[0]) {
        return categoryUnseen[0];
      }
    }
  } catch {
    // Fallback to non-personalized selection on any error
  }

  // Fallback: original behavior - any unseen affirmation
  const unseen = await db
    .select()
    .from(affirmations)
    .where(
      sql`${affirmations.lastViewedAt} IS NULL OR ${affirmations.lastViewedAt} < ${Math.floor(sevenDaysAgo.getTime() / 1000)}`,
    )
    .orderBy(sql`RANDOM()`)
    .limit(1);

  if (unseen[0]) {
    return unseen[0];
  }

  // Last resort: least recently viewed
  const leastRecent = await db
    .select()
    .from(affirmations)
    .orderBy(asc(affirmations.lastViewedAt))
    .limit(1);

  return leastRecent[0] ?? null;
}

/** Get N random affirmations for notification scheduling. */
export async function getRandomAffirmations(count: number) {
  return db
    .select()
    .from(affirmations)
    .orderBy(sql`RANDOM()`)
    .limit(count);
}

/** Get all affirmations for a specific category. */
export async function getByCategory(categoryId: string) {
  return db
    .select()
    .from(affirmations)
    .where(eq(affirmations.categoryId, categoryId))
    .orderBy(desc(affirmations.createdAt));
}

/** Get all categories sorted by sortOrder. */
export async function getCategories() {
  return db
    .select()
    .from(affirmationCategories)
    .orderBy(asc(affirmationCategories.sortOrder));
}

/** Get all favorited affirmations. */
export async function getFavorites() {
  return db
    .select()
    .from(affirmations)
    .where(eq(affirmations.isFavorite, true))
    .orderBy(desc(affirmations.createdAt));
}

/** Toggle the isFavorite flag for an affirmation. */
export async function toggleFavorite(id: string) {
  const current = await db
    .select({ isFavorite: affirmations.isFavorite })
    .from(affirmations)
    .where(eq(affirmations.id, id))
    .limit(1);

  if (!current[0]) {
    throw new Error(`Affirmation not found: ${id}`);
  }

  const newValue = !current[0].isFavorite;

  await db
    .update(affirmations)
    .set({ isFavorite: newValue })
    .where(eq(affirmations.id, id));

  return newValue;
}

/** Record a view event for analytics and recency tracking. */
export async function recordView(
  affirmationId: string,
  surface: AffirmationSurface,
) {
  const now = new Date();

  await db.insert(affirmationViews).values({
    id: ulid(),
    affirmationId,
    surface,
    viewedAt: now,
    interacted: false,
  });

  // Update the affirmation's viewCount and lastViewedAt
  await db
    .update(affirmations)
    .set({
      viewCount: sql`${affirmations.viewCount} + 1`,
      lastViewedAt: now,
    })
    .where(eq(affirmations.id, affirmationId));
}

/**
 * Get the next affirmation after the current one, cycling through all.
 * Orders by createdAt for deterministic cycling.
 */
export async function getNextAffirmation(currentId: string) {
  // Get current affirmation's createdAt for ordering
  const current = await db
    .select({ createdAt: affirmations.createdAt })
    .from(affirmations)
    .where(eq(affirmations.id, currentId))
    .limit(1);

  if (!current[0]) {
    return getTodayAffirmation();
  }

  // Get the next one after current
  const next = await db
    .select()
    .from(affirmations)
    .where(sql`${affirmations.createdAt} > ${current[0].createdAt}`)
    .orderBy(asc(affirmations.createdAt))
    .limit(1);

  if (next[0]) {
    return next[0];
  }

  // Wrap around to the first one
  const first = await db
    .select()
    .from(affirmations)
    .orderBy(asc(affirmations.createdAt))
    .limit(1);

  return first[0] ?? null;
}
