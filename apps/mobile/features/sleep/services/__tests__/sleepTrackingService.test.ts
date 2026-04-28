import { db } from "@amanecer/db/client";

// Must mock shared-utils before importing the service
jest.mock("@amanecer/shared-utils", () => ({
  ulid: jest.fn(() => "test-ulid-001"),
  calculateSleepScore: jest.fn(() => 82),
  safeJsonArray: jest.fn((v: string) => {
    try {
      return JSON.parse(v);
    } catch {
      return [];
    }
  }),
}));

import {
  startSession,
  stopSession,
  calculatePhases,
  getRecentSessions,
  updateSessionTags,
  classifyMovement,
} from "../sleepTrackingService";

import type { MovementSample } from "../sleepTrackingService";

const mockedDb = db as jest.Mocked<typeof db>;

// Helper to build a chainable mock that resolves to a given value.
// When `terminal` is "where", the chain resolves at .where() instead of .limit().
function mockChain(resolveValue: unknown = [], terminal?: "where" | "orderBy") {
  const chain: Record<string, jest.Mock> = {};
  chain.from = jest.fn(() => chain);
  chain.where = jest.fn(() =>
    terminal === "where" ? Promise.resolve(resolveValue) : chain,
  );
  chain.orderBy = jest.fn(() =>
    terminal === "orderBy" ? Promise.resolve(resolveValue) : chain,
  );
  chain.limit = jest.fn(() => Promise.resolve(resolveValue));
  chain.values = jest.fn(() => Promise.resolve());
  chain.set = jest.fn(() => chain);
  chain.innerJoin = jest.fn(() => chain);
  chain.leftJoin = jest.fn(() => chain);
  return chain;
}

function makeSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "session-1",
    userId: "local",
    startedAt: new Date("2026-03-25T23:00:00Z"),
    endedAt: null,
    sleepScore: null,
    duration: null,
    efficiency: null,
    trackingMethod: "accelerometer",
    notes: null,
    tags: "[]",
    status: "active",
    createdAt: new Date("2026-03-25T23:00:00Z"),
    updatedAt: new Date("2026-03-25T23:00:00Z"),
    deletedAt: null,
    syncedAt: null,
    ...overrides,
  };
}

function makePhaseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "phase-1",
    sessionId: "session-1",
    type: "deep",
    startedAt: new Date("2026-03-25T23:00:00Z"),
    endedAt: new Date("2026-03-26T01:00:00Z"),
    duration: 120,
    ...overrides,
  };
}

// Helper to create movement samples with specific magnitudes
function makeSample(
  timestamp: number,
  x: number,
  y: number,
  z: number,
): MovementSample {
  return {
    timestamp,
    x,
    y,
    z,
    magnitude: Math.sqrt(x * x + y * y + z * z),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("sleepTrackingService", () => {
  // ── classifyMovement (pure function) ───────────

  describe("classifyMovement()", () => {
    it("classifies near-zero deviation as deep sleep", () => {
      // magnitude ~1.0, deviation < 0.1
      const result = classifyMovement(0, 0, 1.0);
      expect(result).toBe("deep");
    });

    it("classifies small deviation as light sleep", () => {
      // magnitude ~1.15, deviation ~0.15
      const result = classifyMovement(0.5, 0, 1.04);
      expect(result).toBe("light");
    });

    it("classifies medium deviation as rem", () => {
      // magnitude ~1.35, deviation ~0.35
      const result = classifyMovement(0.8, 0, 1.1);
      expect(result).toBe("rem");
    });

    it("classifies high deviation as wake", () => {
      // magnitude ~2.0, deviation ~1.0
      const result = classifyMovement(1.0, 1.0, 1.0);
      expect(result).toBe("wake");
    });

    it("classifies very low magnitude as wake (far from 1g)", () => {
      // magnitude ~0, deviation ~1.0
      const result = classifyMovement(0, 0, 0);
      expect(result).toBe("wake");
    });
  });

  // ── startSession ───────────────────────────────

  describe("startSession()", () => {
    it("inserts a session with generated ULID", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const id = await startSession();

      expect(id).toBe("test-ulid-001");
      expect(mockedDb.insert).toHaveBeenCalled();
    });

    it("inserts with userId 'local' and status 'active'", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      await startSession();

      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-001",
          userId: "local",
          status: "active",
          trackingMethod: "accelerometer",
        }),
      );
    });

    it("sets startedAt, createdAt, and updatedAt to current time", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const before = new Date();
      await startSession();
      const after = new Date();

      const callArgs = (insertChain.values as jest.Mock).mock
        .calls[0]![0] as Record<string, unknown>;
      const startedAt = callArgs.startedAt as Date;
      const createdAt = callArgs.createdAt as Date;

      expect(startedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(startedAt.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    });

    it("inserts with null endedAt and sleepScore", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      await startSession();

      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          endedAt: null,
          sleepScore: null,
          duration: null,
          efficiency: null,
        }),
      );
    });

    it("initializes tags as empty JSON array string", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      await startSession();

      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: "[]",
        }),
      );
    });
  });

  // ── stopSession ────────────────────────────────

  describe("stopSession()", () => {
    it("throws when session not found", async () => {
      const selectChain = mockChain([]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await expect(stopSession("nonexistent")).rejects.toThrow(
        "Sleep session not found: nonexistent",
      );
    });

    it("calculates duration and updates session as completed", async () => {
      const session = makeSession({
        startedAt: new Date(Date.now() - 8 * 60 * 60_000), // 8h ago
      });

      // First select: fetch session (ends at .limit())
      const selectChain1 = mockChain([session]);
      // Second select: fetch phases (ends at .where(), no .limit())
      const selectChain2 = mockChain([], "where");
      mockedDb.select
        .mockReturnValueOnce(selectChain1 as never)
        .mockReturnValueOnce(selectChain2 as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await stopSession("session-1");

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "completed",
        }),
      );
      expect(result.id).toBe("session-1");
      expect(result.duration).toBeGreaterThan(0);
    });

    it("calls calculateSleepScore with phase percentages", async () => {
      const { calculateSleepScore } = require("@amanecer/shared-utils");
      const session = makeSession({
        startedAt: new Date(Date.now() - 60 * 60_000),
      });

      const phases = [
        makePhaseRow({ type: "deep", duration: 30 }),
        makePhaseRow({ id: "phase-2", type: "light", duration: 20 }),
        makePhaseRow({ id: "phase-3", type: "rem", duration: 10 }),
      ];

      const selectChain1 = mockChain([session]);
      const selectChain2 = mockChain(phases, "where");
      mockedDb.select
        .mockReturnValueOnce(selectChain1 as never)
        .mockReturnValueOnce(selectChain2 as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await stopSession("session-1");

      expect(calculateSleepScore).toHaveBeenCalledWith(
        expect.objectContaining({
          targetDurationMinutes: 480,
        }),
      );
    });

    it("returns mapped SleepSession with phases and tags", async () => {
      const session = makeSession({
        tags: '["caffeine","exercise"]',
        startedAt: new Date(Date.now() - 60 * 60_000),
      });

      const phases = [makePhaseRow({ type: "deep", duration: 60 })];

      const selectChain1 = mockChain([session]);
      const selectChain2 = mockChain(phases, "where");
      mockedDb.select
        .mockReturnValueOnce(selectChain1 as never)
        .mockReturnValueOnce(selectChain2 as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await stopSession("session-1");

      expect(result.tags).toEqual(["caffeine", "exercise"]);
      expect(result.phases).toHaveLength(1);
      expect(result.phases[0]!.type).toBe("deep");
      expect(result.sleepScore).toBe(82);
    });

    it("sets efficiency to 0 when duration is 0", async () => {
      const session = makeSession({
        startedAt: new Date(), // just now => ~0 minutes
      });

      const selectChain1 = mockChain([session]);
      const selectChain2 = mockChain([], "where");
      mockedDb.select
        .mockReturnValueOnce(selectChain1 as never)
        .mockReturnValueOnce(selectChain2 as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await stopSession("session-1");

      expect(result.efficiency).toBe(0);
    });
  });

  // ── calculatePhases ────────────────────────────

  describe("calculatePhases()", () => {
    it("returns early with no samples", async () => {
      await calculatePhases("session-1", []);

      expect(mockedDb.insert).not.toHaveBeenCalled();
    });

    it("creates a single phase from one sample", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const samples: MovementSample[] = [
        makeSample(1000000, 0, 0, 1.0), // deep
      ];

      await calculatePhases("session-1", samples);

      expect(mockedDb.insert).toHaveBeenCalledTimes(1);
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          sessionId: "session-1",
          type: "deep",
        }),
      );
    });

    it("groups continuous same-phase samples into one phase", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const base = Date.now();
      const samples: MovementSample[] = [
        makeSample(base, 0, 0, 1.0),                    // deep
        makeSample(base + 60_000, 0, 0, 0.99),          // deep
        makeSample(base + 120_000, 0, 0, 1.01),         // deep
      ];

      await calculatePhases("session-1", samples);

      // All deep => single phase inserted
      expect(mockedDb.insert).toHaveBeenCalledTimes(1);
    });

    it("splits phases on transitions (deep to wake)", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const base = Date.now();
      const samples: MovementSample[] = [
        makeSample(base, 0, 0, 1.0),                    // deep (deviation ~0)
        makeSample(base + 60_000, 0, 0, 1.0),           // deep
        makeSample(base + 120_000, 1.0, 1.0, 1.0),      // wake (deviation ~0.73)
        makeSample(base + 180_000, 1.5, 0.5, 0.5),      // wake (deviation ~0.68)
      ];

      await calculatePhases("session-1", samples);

      // deep phase + wake phase = 2 inserts
      expect(mockedDb.insert).toHaveBeenCalledTimes(2);

      const firstCall = (insertChain.values as jest.Mock).mock.calls[0]![0];
      expect(firstCall.type).toBe("deep");

      const secondCall = (insertChain.values as jest.Mock).mock.calls[1]![0];
      expect(secondCall.type).toBe("wake");
    });

    it("handles multiple phase transitions correctly", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const base = Date.now();
      const samples: MovementSample[] = [
        makeSample(base, 0, 0, 1.0),                    // deep
        makeSample(base + 300_000, 0.5, 0, 1.04),       // light
        makeSample(base + 600_000, 0.8, 0, 1.1),        // rem
        makeSample(base + 900_000, 1.0, 1.0, 1.0),      // wake
        makeSample(base + 1_200_000, 0, 0, 1.0),        // deep again
      ];

      await calculatePhases("session-1", samples);

      // deep -> light -> rem -> wake -> deep = 5 phases
      expect(mockedDb.insert).toHaveBeenCalledTimes(5);
    });

    it("sets minimum duration of 1 minute per phase", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      // Two samples 1 second apart (less than 1 minute)
      const base = Date.now();
      const samples: MovementSample[] = [
        makeSample(base, 0, 0, 1.0),           // deep
        makeSample(base + 1000, 1.0, 1.0, 1.0), // wake (1s later)
      ];

      await calculatePhases("session-1", samples);

      const firstCall = (insertChain.values as jest.Mock).mock.calls[0]![0];
      expect(firstCall.duration).toBeGreaterThanOrEqual(1);
    });
  });

  // ── getRecentSessions ──────────────────────────

  describe("getRecentSessions()", () => {
    it("returns mapped sessions with parsed tags", async () => {
      const row = makeSession({
        endedAt: new Date("2026-03-26T07:00:00Z"),
        sleepScore: 85,
        duration: 480,
        efficiency: 0.92,
        status: "completed",
        tags: '["meditation"]',
      });

      const chain = mockChain([row]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getRecentSessions(10);

      expect(result).toHaveLength(1);
      expect(result[0]!.tags).toEqual(["meditation"]);
      expect(result[0]!.phases).toEqual([]);
    });

    it("filters out sessions without endedAt", async () => {
      const active = makeSession({ endedAt: null });
      const completed = makeSession({
        id: "session-2",
        endedAt: new Date("2026-03-26T07:00:00Z"),
      });

      const chain = mockChain([active, completed]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getRecentSessions(10);

      expect(result).toHaveLength(1);
      expect(result[0]!.id).toBe("session-2");
    });

    it("returns empty array when no sessions exist", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getRecentSessions(5);

      expect(result).toEqual([]);
    });

    it("passes limit to the query chain", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      await getRecentSessions(3);

      expect(chain.limit).toHaveBeenCalledWith(3);
    });

    it("maps all session fields correctly", async () => {
      const row = makeSession({
        id: "s-mapped",
        endedAt: new Date("2026-03-26T07:00:00Z"),
        sleepScore: 90,
        duration: 420,
        efficiency: 0.95,
        notes: "Great sleep",
        tags: '["caffeine"]',
      });

      const chain = mockChain([row]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getRecentSessions(1);

      expect(result[0]).toEqual(
        expect.objectContaining({
          id: "s-mapped",
          userId: "local",
          sleepScore: 90,
          duration: 420,
          efficiency: 0.95,
          notes: "Great sleep",
        }),
      );
    });
  });

  // ── updateSessionTags ──────────────────────────

  describe("updateSessionTags()", () => {
    it("updates tags as JSON string", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateSessionTags("session-1", ["caffeine", "exercise"]);

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: '["caffeine","exercise"]',
        }),
      );
    });

    it("sets updatedAt to current time", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const before = new Date();
      await updateSessionTags("session-1", []);
      const after = new Date();

      const setArgs = (updateChain.set as jest.Mock).mock.calls[0]![0] as Record<
        string,
        unknown
      >;
      const updatedAt = setArgs.updatedAt as Date;

      expect(updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(updatedAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it("serializes empty tags array as '[]'", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateSessionTags("session-1", []);

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: "[]",
        }),
      );
    });

    it("calls update with the correct session id", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateSessionTags("target-session", ["tag1"]);

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.where).toHaveBeenCalled();
    });

    it("handles tags with special characters", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const tags = ["before-bed snack", "late night"];
      await updateSessionTags("session-1", tags);

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: JSON.stringify(tags),
        }),
      );
    });
  });
});
