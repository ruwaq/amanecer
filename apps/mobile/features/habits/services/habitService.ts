import { eq, desc, and, sql, isNull } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import { habits, habitCompletions } from "@amanecer/db/schema";
import { ulid, toDateString } from "@amanecer/shared-utils";
import type { HabitFrequency } from "@amanecer/shared-types";

const DEFAULT_USER_ID = "local";

// ── Habit CRUD ───────────────────────────────────

export async function getHabits() {
  return db
    .select()
    .from(habits)
    .where(
      and(
        eq(habits.userId, DEFAULT_USER_ID),
        eq(habits.isArchived, false),
        isNull(habits.deletedAt),
      ),
    )
    .orderBy(desc(habits.createdAt));
}

export async function getHabitById(id: string) {
  const result = await db
    .select()
    .from(habits)
    .where(eq(habits.id, id))
    .limit(1);

  return result[0] ?? null;
}

export async function createHabit(data: {
  name: string;
  description?: string | null;
  icon?: string;
  color?: string;
  frequency?: HabitFrequency;
  customDays?: number[];
  targetPerDay?: number;
  reminderEnabled?: boolean;
  reminderHour?: number;
  reminderMinute?: number;
}) {
  const id = ulid();
  const now = new Date();

  await db.insert(habits).values({
    id,
    userId: DEFAULT_USER_ID,
    name: data.name,
    description: data.description ?? null,
    icon: data.icon ?? "checkmark-circle",
    color: data.color ?? "#F59E0B",
    frequency: data.frequency ?? "daily",
    customDays: JSON.stringify(data.customDays ?? []),
    targetPerDay: data.targetPerDay ?? 1,
    reminderEnabled: data.reminderEnabled ?? false,
    reminderHour: data.reminderHour ?? 8,
    reminderMinute: data.reminderMinute ?? 0,
    createdAt: now,
    updatedAt: now,
  });

  const created = await db
    .select()
    .from(habits)
    .where(eq(habits.id, id))
    .limit(1);

  return created[0]!;
}

export async function updateHabit(
  id: string,
  updates: Partial<{
    name: string;
    description: string | null;
    icon: string;
    color: string;
    frequency: HabitFrequency;
    customDays: number[];
    targetPerDay: number;
    reminderEnabled: boolean;
    reminderHour: number;
    reminderMinute: number;
  }>,
) {
  const setValues: Record<string, unknown> = { updatedAt: new Date() };

  if (updates.name !== undefined) setValues.name = updates.name;
  if (updates.description !== undefined) setValues.description = updates.description;
  if (updates.icon !== undefined) setValues.icon = updates.icon;
  if (updates.color !== undefined) setValues.color = updates.color;
  if (updates.frequency !== undefined) setValues.frequency = updates.frequency;
  if (updates.customDays !== undefined) setValues.customDays = JSON.stringify(updates.customDays);
  if (updates.targetPerDay !== undefined) setValues.targetPerDay = updates.targetPerDay;
  if (updates.reminderEnabled !== undefined) setValues.reminderEnabled = updates.reminderEnabled;
  if (updates.reminderHour !== undefined) setValues.reminderHour = updates.reminderHour;
  if (updates.reminderMinute !== undefined) setValues.reminderMinute = updates.reminderMinute;

  await db
    .update(habits)
    .set(setValues)
    .where(eq(habits.id, id));

  const updated = await db
    .select()
    .from(habits)
    .where(eq(habits.id, id))
    .limit(1);

  return updated[0]!;
}

export async function archiveHabit(id: string) {
  await db
    .update(habits)
    .set({ isArchived: true, updatedAt: new Date() })
    .where(eq(habits.id, id));
}

export async function deleteHabit(id: string) {
  await db
    .update(habits)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(habits.id, id));
}

// ── Completions ──────────────────────────────────

export async function completeHabit(habitId: string, count = 1, note: string | null = null) {
  const id = ulid();
  const now = new Date();

  await db.insert(habitCompletions).values({
    id,
    habitId,
    userId: DEFAULT_USER_ID,
    completedAt: now,
    count,
    note,
    createdAt: now,
  });

  // Update total completions on habit
  await db
    .update(habits)
    .set({
      totalCompletions: sql`${habits.totalCompletions} + ${count}`,
      updatedAt: now,
    })
    .where(eq(habits.id, habitId));

  // Update streak
  await updateHabitStreak(habitId);

  const completion = await db
    .select()
    .from(habitCompletions)
    .where(eq(habitCompletions.id, id))
    .limit(1);

  return completion[0]!;
}

export async function getCompletionsForDate(habitId: string, date: Date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  return db
    .select()
    .from(habitCompletions)
    .where(
      and(
        eq(habitCompletions.habitId, habitId),
        sql`${habitCompletions.completedAt} >= ${Math.floor(startOfDay.getTime() / 1000)}`,
        sql`${habitCompletions.completedAt} <= ${Math.floor(endOfDay.getTime() / 1000)}`,
      ),
    )
    .orderBy(desc(habitCompletions.completedAt));
}

export type TodayHabitProgress = {
  habit: typeof habits.$inferSelect;
  completionsToday: number;
  isComplete: boolean;
};

function parseCustomDays(jsonStr: string): number[] {
  try {
    return JSON.parse(jsonStr) as number[];
  } catch {
    return [];
  }
}

function isHabitActiveToday(h: typeof habits.$inferSelect, dayOfWeek: number): boolean {
  if (h.frequency === "daily") return true;
  if (h.frequency === "weekdays") return dayOfWeek >= 1 && dayOfWeek <= 5;
  if (h.frequency === "weekends") return dayOfWeek === 0 || dayOfWeek === 6;
  if (h.frequency === "custom") {
    return parseCustomDays(h.customDays).includes(dayOfWeek);
  }
  return true;
}

export async function getTodayProgress(): Promise<TodayHabitProgress[]> {
  const allHabits = await getHabits();
  const today = new Date();
  const dayOfWeek = today.getDay();

  const activeHabits = allHabits.filter((h) => isHabitActiveToday(h, dayOfWeek));
  if (activeHabits.length === 0) return [];

  // Single query for ALL today's completions (avoid N+1)
  const startOfDay = new Date(today);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(today);
  endOfDay.setHours(23, 59, 59, 999);

  const todayCompletions = await db
    .select()
    .from(habitCompletions)
    .where(
      and(
        eq(habitCompletions.userId, DEFAULT_USER_ID),
        sql`${habitCompletions.completedAt} >= ${Math.floor(startOfDay.getTime() / 1000)}`,
        sql`${habitCompletions.completedAt} <= ${Math.floor(endOfDay.getTime() / 1000)}`,
      ),
    );

  // Group completions by habitId
  const completionsByHabit = new Map<string, number>();
  for (const c of todayCompletions) {
    const prev = completionsByHabit.get(c.habitId) ?? 0;
    completionsByHabit.set(c.habitId, prev + c.count);
  }

  return activeHabits.map((habit) => {
    const totalCount = completionsByHabit.get(habit.id) ?? 0;
    return {
      habit,
      completionsToday: totalCount,
      isComplete: totalCount >= habit.targetPerDay,
    };
  });
}

// ── Weekly Stats ─────────────────────────────────

export type WeeklyStats = {
  day: string; // YYYY-MM-DD
  count: number;
};

export async function getWeeklyStats(habitId: string): Promise<WeeklyStats[]> {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 6);
  weekAgo.setHours(0, 0, 0, 0);

  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);

  // Single query for the whole week
  const weekCompletions = await db
    .select()
    .from(habitCompletions)
    .where(
      and(
        eq(habitCompletions.habitId, habitId),
        sql`${habitCompletions.completedAt} >= ${Math.floor(weekAgo.getTime() / 1000)}`,
        sql`${habitCompletions.completedAt} <= ${Math.floor(endOfToday.getTime() / 1000)}`,
      ),
    );

  // Group by date
  const countByDate = new Map<string, number>();
  for (const c of weekCompletions) {
    const dateStr = toDateString(new Date(c.completedAt));
    countByDate.set(dateStr, (countByDate.get(dateStr) ?? 0) + c.count);
  }

  // Build 7-day array
  const stats: WeeklyStats[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dayStr = toDateString(date);
    stats.push({ day: dayStr, count: countByDate.get(dayStr) ?? 0 });
  }

  return stats;
}

// ── Streak Logic ─────────────────────────────────

async function updateHabitStreak(habitId: string) {
  const habit = await getHabitById(habitId);
  if (!habit) return;

  // Get all completions for the last 400 days in a single query
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 400);

  const allCompletions = await db
    .select({
      completedAt: habitCompletions.completedAt,
      count: habitCompletions.count,
    })
    .from(habitCompletions)
    .where(
      and(
        eq(habitCompletions.habitId, habitId),
        sql`${habitCompletions.completedAt} >= ${Math.floor(cutoff.getTime() / 1000)}`,
      ),
    );

  // Group completions by date string (YYYY-MM-DD)
  const countByDate = new Map<string, number>();
  for (const c of allCompletions) {
    const dateStr = toDateString(new Date(c.completedAt));
    countByDate.set(dateStr, (countByDate.get(dateStr) ?? 0) + c.count);
  }

  // Count consecutive days backwards from today
  let streakDays = 0;
  const now = new Date();

  for (let i = 0; i < 400; i++) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const dateStr = toDateString(date);
    const dayCount = countByDate.get(dateStr) ?? 0;

    if (dayCount >= habit.targetPerDay) {
      streakDays++;
    } else if (i === 0) {
      // Today not yet complete — skip but don't break
      continue;
    } else {
      break;
    }
  }

  const newLongestStreak = Math.max(habit.longestStreak, streakDays);

  await db
    .update(habits)
    .set({
      streakDays,
      longestStreak: newLongestStreak,
      updatedAt: new Date(),
    })
    .where(eq(habits.id, habitId));
}
