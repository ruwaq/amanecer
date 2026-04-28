import { and, eq, desc, sql, isNull, gte } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import {
  sleepSessions,
  gratitudeEntries,
  moodRecords,
  affirmations,
  streaks,
} from "@amanecer/db/schema";
import { getTimeOfDay } from "@amanecer/shared-utils";

import { Preferences } from "../../../shared/services/storage";

// ── Types ─────────────────────────────────────────

const DEFAULT_USER_ID = "local";

export type UserContext = {
  chronotype: string;
  goals: string[];
  language: string;
  // Sleep summary (last 7 days)
  sleepAvgScore: number | null;
  sleepAvgDuration: number | null;
  sleepTrend: "improving" | "declining" | "stable" | "insufficient_data";
  // Mood summary
  moodAvg: number | null;
  moodTrend: "improving" | "declining" | "stable" | "insufficient_data";
  // Gratitude
  gratitudeStreak: number;
  gratitudeTopThemes: string[]; // extracted from tags, NOT from content
  // Affirmation engagement
  favoriteCategories: string[];
  // Time context
  timeOfDay: "morning" | "afternoon" | "evening" | "night";
  dayOfWeek: number;
  // Streak status
  overallConsistency:
    | "new"
    | "building"
    | "consistent"
    | "returning";
};

export type SleepPattern = {
  tag: string;
  avgScoreWith: number;
  avgScoreWithout: number;
  sampleSize: number;
  impact: "positive" | "negative" | "neutral";
};

// ── Helpers ───────────────────────────────────────

function computeTrend(
  values: number[],
): "improving" | "declining" | "stable" | "insufficient_data" {
  if (values.length < 3) return "insufficient_data";

  // Split into first half and second half, compare averages
  const mid = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, mid);
  const secondHalf = values.slice(mid);

  const firstAvg =
    firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg =
    secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  const diff = secondAvg - firstAvg;
  const threshold = firstAvg * 0.05; // 5% change threshold

  if (diff > threshold) return "improving";
  if (diff < -threshold) return "declining";
  return "stable";
}

function safeParseJsonArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is string => typeof item === "string",
      );
    }
    return [];
  } catch {
    return [];
  }
}

// ── Core Functions ────────────────────────────────

/**
 * Build anonymized user context for AI personalization.
 * NEVER sends raw text, PII, or audio - only aggregates.
 */
export async function buildUserContext(): Promise<UserContext> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const now = new Date();

  // 1. Query sleep sessions (last 7 days)
  const recentSleep = await db
    .select({
      sleepScore: sleepSessions.sleepScore,
      duration: sleepSessions.duration,
      createdAt: sleepSessions.createdAt,
    })
    .from(sleepSessions)
    .where(
      and(
        eq(sleepSessions.userId, DEFAULT_USER_ID),
        sql`${sleepSessions.endedAt} IS NOT NULL`,
        gte(sleepSessions.createdAt, sevenDaysAgo),
      ),
    )
    .orderBy(desc(sleepSessions.createdAt));

  const sleepScores = recentSleep
    .map((s) => s.sleepScore)
    .filter((s): s is number => s !== null);
  const sleepDurations = recentSleep
    .map((s) => s.duration)
    .filter((d): d is number => d !== null);

  const sleepAvgScore =
    sleepScores.length > 0
      ? Math.round(
          sleepScores.reduce((a, b) => a + b, 0) / sleepScores.length,
        )
      : null;
  const sleepAvgDuration =
    sleepDurations.length > 0
      ? Math.round(
          sleepDurations.reduce((a, b) => a + b, 0) /
            sleepDurations.length,
        )
      : null;

  // 2. Query mood records (last 7 days)
  const recentMoods = await db
    .select({
      level: moodRecords.level,
      createdAt: moodRecords.createdAt,
    })
    .from(moodRecords)
    .where(
      and(
        eq(moodRecords.userId, DEFAULT_USER_ID),
        gte(moodRecords.createdAt, sevenDaysAgo),
      ),
    )
    .orderBy(desc(moodRecords.createdAt));

  const moodLevels = recentMoods.map((m) => m.level);
  const moodAvg =
    moodLevels.length > 0
      ? Math.round(
          (moodLevels.reduce((a, b) => a + b, 0) / moodLevels.length) *
            10,
        ) / 10
      : null;

  // 3. Gratitude streak
  const streakRecord = await db
    .select({
      currentDays: streaks.currentDays,
    })
    .from(streaks)
    .where(
      and(
        eq(streaks.userId, DEFAULT_USER_ID),
        eq(streaks.feature, "gratitude"),
      ),
    )
    .limit(1);
  const gratitudeStreak = streakRecord[0]?.currentDays ?? 0;

  // 4. Gratitude top themes (from tags, NOT content)
  const recentGratitude = await db
    .select({ tags: gratitudeEntries.tags })
    .from(gratitudeEntries)
    .where(
      and(
        eq(gratitudeEntries.userId, DEFAULT_USER_ID),
        isNull(gratitudeEntries.deletedAt),
        gte(gratitudeEntries.createdAt, sevenDaysAgo),
      ),
    );

  const tagCounts = new Map<string, number>();
  for (const entry of recentGratitude) {
    const tags = safeParseJsonArray(entry.tags);
    for (const tag of tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const gratitudeTopThemes = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag]) => tag);

  // 5. Favorite affirmation categories
  const favoriteCats = await db
    .select({ categoryId: affirmations.categoryId })
    .from(affirmations)
    .where(eq(affirmations.isFavorite, true));
  const favoriteCategories = [
    ...new Set(favoriteCats.map((f) => f.categoryId)),
  ];

  // 6. Preferences
  const chronotype = Preferences.getChronotype();
  const goals = Preferences.getGoals();

  // 7. Calculate overall consistency
  const allStreaks = await db
    .select({
      feature: streaks.feature,
      currentDays: streaks.currentDays,
      lastActiveDate: streaks.lastActiveDate,
    })
    .from(streaks)
    .where(eq(streaks.userId, DEFAULT_USER_ID));

  const overallConsistency = computeConsistency(allStreaks, now);

  return {
    chronotype,
    goals,
    language: "es",
    sleepAvgScore,
    sleepAvgDuration,
    sleepTrend: computeTrend(sleepScores),
    moodAvg,
    moodTrend: computeTrend(moodLevels),
    gratitudeStreak,
    gratitudeTopThemes,
    favoriteCategories,
    timeOfDay: getTimeOfDay(now.getHours()),
    dayOfWeek: now.getDay(),
    overallConsistency,
  };
}

function computeConsistency(
  allStreaks: Array<{
    feature: string;
    currentDays: number;
    lastActiveDate: string | null;
  }>,
  now: Date,
): "new" | "building" | "consistent" | "returning" {
  if (allStreaks.length === 0) return "new";

  const maxStreak = Math.max(...allStreaks.map((s) => s.currentDays));
  const hasRecentActivity = allStreaks.some((s) => {
    if (!s.lastActiveDate) return false;
    const lastDate = new Date(s.lastActiveDate);
    const diffDays = Math.floor(
      (now.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000),
    );
    return diffDays <= 2;
  });
  const hasOlderActivity = allStreaks.some((s) => {
    if (!s.lastActiveDate) return false;
    const lastDate = new Date(s.lastActiveDate);
    const diffDays = Math.floor(
      (now.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000),
    );
    return diffDays > 2 && diffDays <= 14;
  });

  if (maxStreak >= 7 && hasRecentActivity) return "consistent";
  if (maxStreak >= 1 && hasRecentActivity) return "building";
  if (hasOlderActivity) return "returning";
  return "new";
}

const PATTERNS_CACHE_TTL = 60 * 60 * 1000; // 1 hour
let patternsCache: SleepPattern[] | null = null;
let patternsCacheTimestamp = 0;

/** Invalidate sleep patterns cache (call after new session is saved) */
export function invalidatePatternsCache(): void {
  patternsCache = null;
  patternsCacheTimestamp = 0;
}

/**
 * Detect patterns in sleep data by analyzing tag correlations.
 * Groups sleep sessions by notes (as tags proxy), compares scores.
 * Only includes patterns with 3+ data points.
 * Results cached for 1 hour.
 */
export async function detectSleepPatterns(): Promise<SleepPattern[]> {
  if (patternsCache && Date.now() - patternsCacheTimestamp < PATTERNS_CACHE_TTL) {
    return patternsCache;
  }
  // Get all completed sessions with scores and notes
  const allSessions = await db
    .select({
      sleepScore: sleepSessions.sleepScore,
      notes: sleepSessions.notes,
    })
    .from(sleepSessions)
    .where(
      and(
        eq(sleepSessions.userId, DEFAULT_USER_ID),
        sql`${sleepSessions.endedAt} IS NOT NULL`,
        sql`${sleepSessions.sleepScore} IS NOT NULL`,
      ),
    );

  if (allSessions.length < 3) return [];

  // Calculate global average score
  const allScores = allSessions
    .map((s) => s.sleepScore)
    .filter((s): s is number => s !== null);
  const globalAvg =
    allScores.reduce((a, b) => a + b, 0) / allScores.length;

  // Extract tags from notes field (comma or newline separated keywords)
  // Common sleep tags: cafeina, ejercicio, estres, alcohol, pantallas, etc.
  const knownTags = [
    "cafeina",
    "cafe",
    "ejercicio",
    "estres",
    "alcohol",
    "pantallas",
    "meditacion",
    "lectura",
    "cena_tarde",
    "siesta",
  ];

  const tagScores = new Map<string, number[]>();
  const tagAbsentScores = new Map<string, number[]>();

  for (const session of allSessions) {
    if (session.sleepScore === null) continue;
    const noteText = (session.notes ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    const presentTags = new Set<string>();
    for (const tag of knownTags) {
      if (noteText.includes(tag)) {
        presentTags.add(tag);
        const existing = tagScores.get(tag) ?? [];
        existing.push(session.sleepScore);
        tagScores.set(tag, existing);
      }
    }

    // Track sessions where tag was absent
    for (const tag of knownTags) {
      if (!presentTags.has(tag)) {
        const existing = tagAbsentScores.get(tag) ?? [];
        existing.push(session.sleepScore);
        tagAbsentScores.set(tag, existing);
      }
    }
  }

  // Build patterns for tags with 3+ data points
  const patterns: SleepPattern[] = [];

  for (const [tag, scores] of tagScores) {
    if (scores.length < 3) continue;

    const avgWith =
      Math.round(
        (scores.reduce((a, b) => a + b, 0) / scores.length) * 10,
      ) / 10;
    const absentScores = tagAbsentScores.get(tag) ?? [];
    const avgWithout =
      absentScores.length > 0
        ? Math.round(
            (absentScores.reduce((a, b) => a + b, 0) /
              absentScores.length) *
              10,
          ) / 10
        : globalAvg;

    const diff = avgWith - avgWithout;
    const impact: SleepPattern["impact"] =
      diff > 3 ? "positive" : diff < -3 ? "negative" : "neutral";

    patterns.push({
      tag,
      avgScoreWith: avgWith,
      avgScoreWithout: avgWithout,
      sampleSize: scores.length,
      impact,
    });
  }

  // Sort by absolute impact magnitude (largest impact first)
  patterns.sort(
    (a, b) =>
      Math.abs(b.avgScoreWith - b.avgScoreWithout) -
      Math.abs(a.avgScoreWith - a.avgScoreWithout),
  );

  patternsCache = patterns;
  patternsCacheTimestamp = Date.now();

  return patterns;
}

/**
 * Build a personalized affirmation prompt based on user context.
 * Returns a description of what type of affirmation to generate.
 */
export function buildAffirmationPrompt(context: UserContext): string {
  const parts: string[] = [];

  // Mood-based guidance
  if (context.moodAvg !== null && context.moodAvg <= 2) {
    parts.push(
      "Focus on self-compassion and acceptance. Avoid aspirational language.",
    );
  } else if (context.moodAvg !== null && context.moodAvg >= 4) {
    parts.push(
      "Use growth-oriented and celebratory language. User is in a positive state.",
    );
  }

  // Sleep-based guidance
  if (context.sleepTrend === "declining") {
    parts.push(
      "Include rest and self-care themes. User's sleep has been declining.",
    );
  } else if (context.sleepTrend === "improving") {
    parts.push(
      "Acknowledge progress. User's sleep is improving.",
    );
  }

  // Time-based guidance
  if (context.timeOfDay === "morning") {
    parts.push(
      "Morning tone: energizing, intention-setting, forward-looking.",
    );
  } else if (context.timeOfDay === "night") {
    parts.push(
      "Night tone: calming, reflective, gentle.",
    );
  }

  // Consistency-based guidance
  if (context.overallConsistency === "consistent") {
    parts.push(
      "User is consistent. Use affirmations that celebrate discipline and growth.",
    );
  } else if (context.overallConsistency === "returning") {
    parts.push(
      "User is returning after a break. Be welcoming, not pressuring.",
    );
  } else if (context.overallConsistency === "new") {
    parts.push(
      "User is new. Keep affirmations gentle, believable, and encouraging.",
    );
  }

  // Goals
  if (context.goals.length > 0) {
    parts.push(`User goals: ${context.goals.join(", ")}.`);
  }

  // Chronotype
  parts.push(`Chronotype: ${context.chronotype}.`);

  return parts.join(" ");
}

/**
 * Build a personalized gratitude prompt based on user context.
 * Returns guidance for prompt selection/generation.
 */
export function buildGratitudePrompt(context: UserContext): string {
  const parts: string[] = [];

  // Time-based category
  if (context.timeOfDay === "morning") {
    parts.push(
      "Category: morning intentions. Focus on anticipation and hope.",
    );
  } else if (
    context.timeOfDay === "evening" ||
    context.timeOfDay === "night"
  ) {
    parts.push("Category: evening reflection. Focus on the day's gifts.");
  } else {
    parts.push("Category: general. Open-ended gratitude reflection.");
  }

  // Mood-based adjustment
  if (context.moodAvg !== null && context.moodAvg <= 2) {
    parts.push(
      "Use subtraction prompts ('how would life be without...?') to help see what's present.",
    );
  }

  // Themes to avoid repeating
  if (context.gratitudeTopThemes.length > 0) {
    parts.push(
      `Recent themes: ${context.gratitudeTopThemes.join(", ")}. Suggest different angles.`,
    );
  }

  // Streak-based depth
  if (context.gratitudeStreak >= 7) {
    parts.push(
      "User is experienced. Use deeper, more specific prompts.",
    );
  } else if (context.gratitudeStreak === 0) {
    parts.push(
      "User is starting out. Keep prompts simple and inviting.",
    );
  }

  return parts.join(" ");
}

/**
 * Get a personalized recommendation based on user context.
 * Rule-based, works fully offline.
 */
export async function getPersonalizedRecommendation(
  context: UserContext,
): Promise<string> {
  // Priority-based recommendation system
  // 1. Sleep declining + low mood = focus on rest
  if (
    context.sleepTrend === "declining" &&
    context.moodAvg !== null &&
    context.moodAvg <= 2.5
  ) {
    return "Tu descanso ha disminuido esta semana y tu animo lo refleja. Prioriza dormir bien esta noche: sin pantallas 30 min antes, y una respiracion 4-7-8 al acostarte.";
  }

  // 2. Good sleep + improving mood = celebrate
  if (
    context.sleepTrend === "improving" &&
    context.moodTrend === "improving"
  ) {
    return "Vas muy bien! Tu sueno y tu animo estan mejorando. Sigue con tus habitos actuales, estan funcionando.";
  }

  // 3. Returning user = welcome back
  if (context.overallConsistency === "returning") {
    return "Bienvenido/a de vuelta! Lo importante es retomar, no la racha. Hoy es un buen dia para empezar de nuevo.";
  }

  // 4. New user = guide to features
  if (context.overallConsistency === "new") {
    if (context.timeOfDay === "morning") {
      return "Buenos dias! Un buen comienzo: lee tu afirmacion del dia y establece una intencion simple para hoy.";
    }
    if (
      context.timeOfDay === "evening" ||
      context.timeOfDay === "night"
    ) {
      return "Buenas noches! Antes de dormir, intenta escribir algo por lo que estes agradecido/a hoy. No tiene que ser grande.";
    }
    return "Bienvenido/a a Amanecer! Explora las afirmaciones, escribe tu primera gratitud, o configura tu alarma inteligente.";
  }

  // 5. Consistent user with low sleep
  if (
    context.sleepAvgScore !== null &&
    context.sleepAvgScore < 60
  ) {
    return "Tu score de sueno esta por debajo de lo habitual. Revisa tus patrones: quizas la cafeina o las pantallas estan afectando tu descanso.";
  }

  // 6. Strong gratitude streak
  if (context.gratitudeStreak >= 7) {
    return `Llevas ${context.gratitudeStreak} dias de gratitud! Tu jardin interior esta floreciendo. Hoy intenta profundizar: piensa en una persona especifica.`;
  }

  // 7. Time-based defaults
  if (context.timeOfDay === "morning") {
    return "Comienza tu dia con intencion. Lee tu afirmacion y respira profundo tres veces.";
  }
  if (context.timeOfDay === "night") {
    return "Es hora de descansar. Anota una gratitud del dia y deja que tu mente se relaje.";
  }

  return "Cada pequeno paso cuenta. Elige algo que te haga bien hoy: una afirmacion, un momento de gratitud, o simplemente respirar.";
}
