import { eq, desc, sql, asc } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import {
  affirmations,
  affirmationCategories,
  affirmationViews,
} from "@amanecer/db/schema";
import { ulid } from "@amanecer/shared-utils";
import type { AffirmationSurface } from "@amanecer/shared-types";

/**
 * Get a random affirmation the user hasn't seen in the last 7 days.
 * Falls back to least-recently-viewed if all have been seen recently.
 */
export async function getTodayAffirmation() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Try to find one not seen in 7 days (or never seen)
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

  // Fallback: get the least recently viewed
  const leastRecent = await db
    .select()
    .from(affirmations)
    .orderBy(asc(affirmations.lastViewedAt))
    .limit(1);

  return leastRecent[0] ?? null;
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
