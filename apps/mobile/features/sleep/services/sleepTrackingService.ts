import { eq, desc } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import { sleepSessions, sleepPhases } from "@amanecer/db/schema";
import { ulid, calculateSleepScore } from "@amanecer/shared-utils";
import type { SleepSession, SleepPhase, SleepPhaseType } from "@amanecer/shared-types";

const DEFAULT_USER_ID = "local";
const TARGET_DURATION_MINUTES = 480; // 8 hours

// ── Types ─────────────────────────────────────────

export type MovementSample = {
  timestamp: number;
  x: number;
  y: number;
  z: number;
  magnitude: number;
};

export type SessionReport = {
  session: SleepSession;
  phases: SleepPhase[];
  phaseBreakdown: {
    deep: number;
    light: number;
    rem: number;
    wake: number;
  };
};

// ── Movement Classification ───────────────────────

/**
 * Classify movement intensity into a sleep phase.
 * Uses simple threshold-based heuristics on acceleration magnitude.
 */
export function classifyMovement(
  x: number,
  y: number,
  z: number,
): SleepPhaseType {
  // Calculate magnitude deviation from gravity (1g)
  const magnitude = Math.sqrt(x * x + y * y + z * z);
  const deviation = Math.abs(magnitude - 1.0);

  if (deviation < 0.1) return "deep";
  if (deviation < 0.3) return "light";
  if (deviation < 0.5) return "rem";
  return "wake";
}

// ── Session Management ────────────────────────────

/** Start a new sleep session and create a DB record. */
export async function startSession(): Promise<string> {
  const id = ulid();
  const now = new Date();

  await db.insert(sleepSessions).values({
    id,
    userId: DEFAULT_USER_ID,
    startedAt: now,
    endedAt: null,
    sleepScore: null,
    duration: null,
    efficiency: null,
    trackingMethod: "accelerometer",
    notes: null,
    tags: "[]",
    status: "active",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    syncedAt: null,
  });

  return id;
}

/** Stop a session, calculate score, and finalize. */
export async function stopSession(
  sessionId: string,
): Promise<SleepSession> {
  const now = new Date();

  // Fetch session
  const rows = await db
    .select()
    .from(sleepSessions)
    .where(eq(sleepSessions.id, sessionId))
    .limit(1);

  const session = rows[0];
  if (!session) {
    throw new Error(`Sleep session not found: ${sessionId}`);
  }

  // Calculate duration in minutes
  const durationMs = now.getTime() - session.startedAt.getTime();
  const durationMinutes = Math.round(durationMs / 60_000);

  // Fetch phases for score calculation
  const phaseRows = await db
    .select()
    .from(sleepPhases)
    .where(eq(sleepPhases.sessionId, sessionId));

  const totalPhaseMinutes = phaseRows.reduce(
    (sum, p) => sum + p.duration,
    0,
  );

  const deepMinutes = phaseRows
    .filter((p) => p.type === "deep")
    .reduce((sum, p) => sum + p.duration, 0);
  const remMinutes = phaseRows
    .filter((p) => p.type === "rem")
    .reduce((sum, p) => sum + p.duration, 0);
  const wakeMinutes = phaseRows
    .filter((p) => p.type === "wake")
    .reduce((sum, p) => sum + p.duration, 0);

  const safeDivisor = totalPhaseMinutes > 0 ? totalPhaseMinutes : 1;
  const deepPercent = (deepMinutes / safeDivisor) * 100;
  const remPercent = (remMinutes / safeDivisor) * 100;
  const wakePercent = (wakeMinutes / safeDivisor) * 100;
  const efficiency =
    durationMinutes > 0
      ? Math.max(0, (durationMinutes - wakeMinutes) / durationMinutes)
      : 0;

  const sleepScore = calculateSleepScore({
    durationMinutes,
    targetDurationMinutes: TARGET_DURATION_MINUTES,
    deepSleepPercent: deepPercent,
    remSleepPercent: remPercent,
    wakePercent,
    efficiency,
  });

  // Update session in DB
  await db
    .update(sleepSessions)
    .set({
      endedAt: now,
      duration: durationMinutes,
      sleepScore,
      efficiency,
      status: "completed",
      updatedAt: now,
    })
    .where(eq(sleepSessions.id, sessionId));

  const mappedPhases: SleepPhase[] = phaseRows.map((p) => ({
    id: p.id,
    sessionId: p.sessionId,
    type: p.type as SleepPhaseType,
    startedAt: p.startedAt,
    endedAt: p.endedAt,
    duration: p.duration,
  }));

  const stopTags: string[] = session.tags
    ? (JSON.parse(session.tags) as string[])
    : [];

  return {
    id: session.id,
    userId: session.userId,
    startedAt: session.startedAt,
    endedAt: now,
    sleepScore,
    duration: durationMinutes,
    efficiency,
    phases: mappedPhases,
    tags: stopTags,
    notes: session.notes,
    createdAt: session.createdAt,
    updatedAt: now,
    deletedAt: null,
    syncedAt: null,
  };
}

// ── Phase Calculation ─────────────────────────────

/**
 * Process a buffer of movement samples into sleep phases.
 * Groups continuous same-phase periods into phase records and saves to DB.
 */
export async function calculatePhases(
  sessionId: string,
  movements: MovementSample[],
): Promise<void> {
  if (movements.length === 0) return;

  // Classify each sample
  const classified = movements.map((m) => ({
    timestamp: m.timestamp,
    phase: classifyMovement(m.x, m.y, m.z),
  }));

  // Group continuous same-phase periods
  const phases: {
    type: SleepPhaseType;
    startedAt: number;
    endedAt: number;
  }[] = [];

  let currentPhase = classified[0]!;
  let phaseStart = currentPhase.timestamp;

  for (let i = 1; i < classified.length; i++) {
    const sample = classified[i]!;
    if (sample.phase !== currentPhase.phase) {
      phases.push({
        type: currentPhase.phase,
        startedAt: phaseStart,
        endedAt: sample.timestamp,
      });
      currentPhase = sample;
      phaseStart = sample.timestamp;
    }
  }

  // Close the last phase
  const lastSample = classified[classified.length - 1]!;
  phases.push({
    type: currentPhase.phase,
    startedAt: phaseStart,
    endedAt: lastSample.timestamp,
  });

  // Save phases to DB
  for (const phase of phases) {
    const durationMs = phase.endedAt - phase.startedAt;
    const durationMinutes = Math.max(1, Math.round(durationMs / 60_000));

    await db.insert(sleepPhases).values({
      id: ulid(),
      sessionId,
      type: phase.type,
      startedAt: new Date(phase.startedAt),
      endedAt: new Date(phase.endedAt),
      duration: durationMinutes,
    });
  }
}

// ── Reporting ─────────────────────────────────────

/** Get a session with all phases for the report screen. */
export async function getSessionReport(
  sessionId: string,
): Promise<SessionReport | null> {
  const rows = await db
    .select()
    .from(sleepSessions)
    .where(eq(sleepSessions.id, sessionId))
    .limit(1);

  const session = rows[0];
  if (!session) return null;

  const phaseRows = await db
    .select()
    .from(sleepPhases)
    .where(eq(sleepPhases.sessionId, sessionId));

  const mappedPhases: SleepPhase[] = phaseRows.map((p) => ({
    id: p.id,
    sessionId: p.sessionId,
    type: p.type as SleepPhaseType,
    startedAt: p.startedAt,
    endedAt: p.endedAt,
    duration: p.duration,
  }));

  const totalMinutes = mappedPhases.reduce((s, p) => s + p.duration, 0);
  const safeDivisor = totalMinutes > 0 ? totalMinutes : 1;

  const phaseBreakdown = {
    deep: mappedPhases
      .filter((p) => p.type === "deep")
      .reduce((s, p) => s + p.duration, 0) / safeDivisor * 100,
    light: mappedPhases
      .filter((p) => p.type === "light")
      .reduce((s, p) => s + p.duration, 0) / safeDivisor * 100,
    rem: mappedPhases
      .filter((p) => p.type === "rem")
      .reduce((s, p) => s + p.duration, 0) / safeDivisor * 100,
    wake: mappedPhases
      .filter((p) => p.type === "wake")
      .reduce((s, p) => s + p.duration, 0) / safeDivisor * 100,
  };

  const parsedTags: string[] = session.tags
    ? (JSON.parse(session.tags) as string[])
    : [];

  const mapped: SleepSession = {
    id: session.id,
    userId: session.userId,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    sleepScore: session.sleepScore,
    duration: session.duration,
    efficiency: session.efficiency,
    phases: mappedPhases,
    tags: parsedTags,
    notes: session.notes,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    deletedAt: session.deletedAt,
    syncedAt: session.syncedAt,
  };

  return { session: mapped, phases: mappedPhases, phaseBreakdown };
}

/** Update the tags for a sleep session. */
export async function updateSessionTags(
  sessionId: string,
  tags: string[],
): Promise<void> {
  await db
    .update(sleepSessions)
    .set({
      tags: JSON.stringify(tags),
      updatedAt: new Date(),
    })
    .where(eq(sleepSessions.id, sessionId));
}

/** Get recent completed sessions for history display. */
export async function getRecentSessions(
  limit: number,
): Promise<SleepSession[]> {
  const rows = await db
    .select()
    .from(sleepSessions)
    .where(eq(sleepSessions.userId, DEFAULT_USER_ID))
    .orderBy(desc(sleepSessions.createdAt))
    .limit(limit);

  return rows
    .filter((r) => r.endedAt !== null)
    .map((r) => ({
      id: r.id,
      userId: r.userId,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
      sleepScore: r.sleepScore,
      duration: r.duration,
      efficiency: r.efficiency,
      phases: [],
      tags: r.tags ? (JSON.parse(r.tags) as string[]) : [],
      notes: r.notes,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      deletedAt: r.deletedAt,
      syncedAt: r.syncedAt,
    }));
}
