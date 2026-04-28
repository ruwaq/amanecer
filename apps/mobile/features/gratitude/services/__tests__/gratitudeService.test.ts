import { db } from "@amanecer/db/client";

jest.mock("@amanecer/shared-utils", () => ({
  ulid: jest.fn(() => "test-ulid-grat-001"),
  getTimeOfDay: jest.fn(() => "morning"),
  toDateString: jest.fn((date: Date) => {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, "0");
    const d = date.getDate().toString().padStart(2, "0");
    return `${y}-${m}-${d}`;
  }),
}));

// Mock personalization service
jest.mock("../../../ai-coach/services/personalizationService", () => ({
  buildUserContext: jest.fn().mockResolvedValue({
    chronotype: "intermediate",
    goals: ["gratitude"],
    language: "es",
    sleepAvgScore: null,
    sleepAvgDuration: null,
    sleepTrend: "insufficient_data",
    moodAvg: 4,
    moodTrend: "stable",
    gratitudeStreak: 3,
    gratitudeTopThemes: [],
    favoriteCategories: [],
    timeOfDay: "morning",
    dayOfWeek: 1,
    overallConsistency: "building",
  }),
}));

import {
  createEntry,
  getRecentEntries,
  getStreak,
  getTodayPrompt,
  updateStreak,
} from "../gratitudeService";

const mockedDb = db as jest.Mocked<typeof db>;

function mockChain(resolveValue: unknown = []) {
  const chain: Record<string, jest.Mock> = {};
  chain.from = jest.fn(() => chain);
  chain.where = jest.fn(() => chain);
  chain.orderBy = jest.fn(() => chain);
  chain.limit = jest.fn(() => Promise.resolve(resolveValue));
  chain.values = jest.fn(() => Promise.resolve());
  chain.set = jest.fn(() => chain);
  chain.innerJoin = jest.fn(() => chain);
  chain.leftJoin = jest.fn(() => chain);
  return chain;
}

function makeEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: "entry-1",
    userId: "local",
    content: "Grateful for sunshine",
    mood: 4,
    promptId: "prompt-1",
    photoUris: "[]",
    voiceNoteUri: null,
    tags: "[]",
    isEncrypted: false,
    createdAt: new Date("2026-03-23"),
    updatedAt: new Date("2026-03-23"),
    deletedAt: null,
    syncedAt: null,
    ...overrides,
  };
}

function makeStreak(overrides: Record<string, unknown> = {}) {
  return {
    id: "streak-1",
    userId: "local",
    feature: "gratitude",
    currentDays: 5,
    longestDays: 10,
    lastActiveDate: "2026-03-22",
    gardenLevel: 2,
    gardenStage: "bloom",
    graceDaysUsed: 0,
    maxGraceDays: 1,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-03-22"),
    ...overrides,
  };
}

function makePrompt(overrides: Record<string, unknown> = {}) {
  return {
    id: "prompt-1",
    text: "What made you smile today?",
    source: "system",
    category: "morning",
    language: "en",
    timesUsed: 0,
    lastUsedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("gratitudeService", () => {
  describe("createEntry()", () => {
    it("saves entry to DB with correct fields", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      // Update chain for marking prompt as used
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      // Select chain for returning the created entry
      const createdEntry = makeEntry({ id: "test-ulid-grat-001" });
      const selectChain = mockChain([createdEntry]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await createEntry(
        "Grateful for sunshine",
        4,
        "prompt-1",
        [],
        null,
      );

      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-grat-001",
          userId: "local",
          content: "Grateful for sunshine",
          mood: 4,
          promptId: "prompt-1",
          photoUris: "[]",
          voiceNoteUri: null,
          tags: "[]",
          isEncrypted: false,
          deletedAt: null,
          syncedAt: null,
        }),
      );
      expect(result).toEqual(createdEntry);
    });

    it("marks prompt as used when promptId is provided", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const selectChain = mockChain([makeEntry()]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await createEntry("Test", 3, "prompt-1");

      // update should be called to mark prompt as used
      expect(mockedDb.update).toHaveBeenCalled();
    });

    it("does not update prompt when promptId is null", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const selectChain = mockChain([makeEntry({ promptId: null })]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await createEntry("Free-form gratitude", 5, null);

      // insert is called, but update should NOT be called for prompts
      expect(mockedDb.insert).toHaveBeenCalled();
      expect(mockedDb.update).not.toHaveBeenCalled();
    });

    it("serializes photoUris as JSON string", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const selectChain = mockChain([makeEntry()]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await createEntry("Test", 4, null, ["file:///photo1.jpg", "file:///photo2.jpg"]);

      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          photoUris: '["file:///photo1.jpg","file:///photo2.jpg"]',
        }),
      );
    });
  });

  describe("getRecentEntries()", () => {
    it("returns entries ordered by date descending", async () => {
      const entries = [
        makeEntry({ id: "e2", createdAt: new Date("2026-03-23") }),
        makeEntry({ id: "e1", createdAt: new Date("2026-03-22") }),
      ];
      const chain = mockChain(entries);
      // getRecentEntries ends with .limit()
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getRecentEntries();

      expect(result).toHaveLength(2);
      expect(mockedDb.select).toHaveBeenCalled();
      expect(chain.from).toHaveBeenCalled();
      expect(chain.where).toHaveBeenCalled();
      expect(chain.orderBy).toHaveBeenCalled();
      expect(chain.limit).toHaveBeenCalledWith(50);
    });

    it("respects custom limit parameter", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      await getRecentEntries(10);

      expect(chain.limit).toHaveBeenCalledWith(10);
    });

    it("returns empty array when no entries exist", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getRecentEntries();

      expect(result).toEqual([]);
    });
  });

  describe("getStreak()", () => {
    it("returns existing streak record", async () => {
      const streak = makeStreak();
      const selectChain = mockChain([streak]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await getStreak();

      expect(result).toEqual(streak);
      expect(result.currentDays).toBe(5);
      expect(result.gardenStage).toBe("bloom");
    });

    it("creates new streak when none exists", async () => {
      // First call: select returns empty (no existing streak)
      let callCount = 0;
      mockedDb.select.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return mockChain([]) as never;
        }
        // Second call: return the newly created streak
        return mockChain([makeStreak({ currentDays: 0, longestDays: 0, gardenStage: "seed" })]) as never;
      });

      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const result = await getStreak();

      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "local",
          feature: "gratitude",
          currentDays: 0,
          longestDays: 0,
          gardenStage: "seed",
        }),
      );
      expect(result.currentDays).toBe(0);
    });
  });

  describe("updateStreak()", () => {
    it("increments streak for consecutive day", async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0]!;

      const streak = makeStreak({
        currentDays: 5,
        longestDays: 10,
        lastActiveDate: yesterdayStr,
        graceDaysUsed: 0,
      });

      // getStreak select
      let selectCallCount = 0;
      mockedDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return mockChain([streak]) as never;
        }
        // After update, return updated streak
        return mockChain([{ ...streak, currentDays: 6, lastActiveDate: new Date().toISOString().split("T")[0] }]) as never;
      });

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateStreak();

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          currentDays: 6,
          graceDaysUsed: 0,
        }),
      );
    });

    it("uses grace day when one day is missed", async () => {
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      const twoDaysAgoStr = twoDaysAgo.toISOString().split("T")[0]!;

      const streak = makeStreak({
        currentDays: 5,
        lastActiveDate: twoDaysAgoStr,
        graceDaysUsed: 0,
        maxGraceDays: 1,
      });

      let selectCallCount = 0;
      mockedDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return mockChain([streak]) as never;
        }
        return mockChain([{ ...streak, currentDays: 6, graceDaysUsed: 1 }]) as never;
      });

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateStreak();

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          currentDays: 6,
          graceDaysUsed: 1,
        }),
      );
    });

    it("resets streak when more than one day missed and no grace left", async () => {
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
      const fiveDaysAgoStr = fiveDaysAgo.toISOString().split("T")[0]!;

      const streak = makeStreak({
        currentDays: 10,
        longestDays: 15,
        lastActiveDate: fiveDaysAgoStr,
        graceDaysUsed: 0,
      });

      let selectCallCount = 0;
      mockedDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return mockChain([streak]) as never;
        }
        return mockChain([{ ...streak, currentDays: 1 }]) as never;
      });

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateStreak();

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          currentDays: 1,
          graceDaysUsed: 0,
        }),
      );
    });

    it("does not update when already active today", async () => {
      const today = new Date().toISOString().split("T")[0]!;
      const streak = makeStreak({ lastActiveDate: today });

      const selectChain = mockChain([streak]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await updateStreak();

      // Should not call update since already active today
      expect(mockedDb.update).not.toHaveBeenCalled();
      expect(result).toEqual(streak);
    });

    it("starts streak at 1 for first ever entry", async () => {
      const streak = makeStreak({
        currentDays: 0,
        longestDays: 0,
        lastActiveDate: null,
      });

      let selectCallCount = 0;
      mockedDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return mockChain([streak]) as never;
        }
        return mockChain([{ ...streak, currentDays: 1 }]) as never;
      });

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateStreak();

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          currentDays: 1,
        }),
      );
    });

    it("updates longest streak when current exceeds it", async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0]!;

      const streak = makeStreak({
        currentDays: 10,
        longestDays: 10,
        lastActiveDate: yesterdayStr,
      });

      let selectCallCount = 0;
      mockedDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return mockChain([streak]) as never;
        }
        return mockChain([{ ...streak, currentDays: 11, longestDays: 11 }]) as never;
      });

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateStreak();

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          currentDays: 11,
          longestDays: 11,
        }),
      );
    });

    it("computes garden stage correctly for streak milestones", async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0]!;

      // 29 -> 30 days = forest level (gardenLevel 4)
      const streak = makeStreak({
        currentDays: 29,
        longestDays: 29,
        lastActiveDate: yesterdayStr,
      });

      let selectCallCount = 0;
      mockedDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return mockChain([streak]) as never;
        }
        return mockChain([{ ...streak, currentDays: 30, gardenStage: "forest" }]) as never;
      });

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await updateStreak();

      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          gardenLevel: 4,
          gardenStage: "forest",
        }),
      );
    });
  });

  describe("getTodayPrompt()", () => {
    it("returns a prompt for the given time category", async () => {
      const prompt = makePrompt();
      const chain = mockChain([prompt]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getTodayPrompt("morning");

      expect(result).not.toBeNull();
    });

    it("falls back to non-personalized selection on context error", async () => {
      const { buildUserContext } = require("../../../ai-coach/services/personalizationService");
      buildUserContext.mockRejectedValueOnce(new Error("Context failed"));

      const prompt = makePrompt({ category: "general" });
      const chain = mockChain([prompt]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getTodayPrompt("general");

      expect(result).not.toBeNull();
    });

    it("returns null when no prompts exist", async () => {
      const { buildUserContext } = require("../../../ai-coach/services/personalizationService");
      buildUserContext.mockRejectedValueOnce(new Error("fail"));

      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getTodayPrompt("morning");

      expect(result).toBeNull();
    });
  });
});
