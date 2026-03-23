import { db } from "@amanecer/db/client";

jest.mock("@amanecer/shared-utils", () => ({
  ulid: jest.fn(() => "test-ulid-aff-001"),
  getTimeOfDay: jest.fn(() => "morning"),
}));

// Mock the personalization service to avoid complex DB calls
jest.mock("../../../ai-coach/services/personalizationService", () => ({
  buildUserContext: jest.fn().mockResolvedValue({
    chronotype: "intermediate",
    goals: ["sleep", "gratitude"],
    language: "es",
    sleepAvgScore: 75,
    sleepAvgDuration: 420,
    sleepTrend: "stable",
    moodAvg: 3,
    moodTrend: "stable",
    gratitudeStreak: 5,
    gratitudeTopThemes: [],
    favoriteCategories: ["cat_calm"],
    timeOfDay: "morning",
    dayOfWeek: 1,
    overallConsistency: "building",
  }),
}));

import {
  getTodayAffirmation,
  getByCategory,
  getCategories,
  toggleFavorite,
  recordView,
  getNextAffirmation,
  getFavorites,
} from "../affirmationService";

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

function makeAffirmation(overrides: Record<string, unknown> = {}) {
  return {
    id: "aff-1",
    userId: null,
    text: "I am worthy of love.",
    source: "system",
    categoryId: "cat_self_love",
    language: "en",
    isFavorite: false,
    viewCount: 0,
    lastViewedAt: null,
    createdAt: new Date("2026-01-01"),
    ...overrides,
  };
}

function makeCategory(overrides: Record<string, unknown> = {}) {
  return {
    id: "cat_self_love",
    name: "self_love",
    icon: "heart",
    color: "#E91E63",
    sortOrder: 0,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("affirmationService", () => {
  describe("getTodayAffirmation()", () => {
    it("returns an affirmation from the personalized flow", async () => {
      const affirmation = makeAffirmation();

      // The function makes multiple DB calls:
      // 1. getCategories -> select().from().orderBy()
      // 2. AI unseen query -> select().from().where().orderBy().limit()
      // We need select to return appropriate chains for each call

      let callCount = 0;
      mockedDb.select.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          // getCategories call
          const chain = mockChain([makeCategory()]);
          chain.orderBy = jest.fn(() => Promise.resolve([makeCategory()]));
          return chain as never;
        }
        // AI unseen or category unseen calls — return affirmation on first match
        return mockChain([affirmation]) as never;
      });

      const result = await getTodayAffirmation();

      expect(result).not.toBeNull();
      expect(result!.id).toBe("aff-1");
    });

    it("falls back to any unseen affirmation when personalization fails", async () => {
      const { buildUserContext } = require("../../../ai-coach/services/personalizationService");
      buildUserContext.mockRejectedValueOnce(new Error("Context build failed"));

      const affirmation = makeAffirmation({ id: "fallback-aff" });
      const chain = mockChain([affirmation]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getTodayAffirmation();

      expect(result).not.toBeNull();
    });

    it("returns least recently viewed when all have been seen", async () => {
      // All queries return empty until the last resort query
      let callCount = 0;
      mockedDb.select.mockImplementation(() => {
        callCount++;
        // getCategories returns categories
        if (callCount === 1) {
          const chain = mockChain([makeCategory()]);
          chain.orderBy = jest.fn(() => Promise.resolve([makeCategory()]));
          return chain as never;
        }
        // AI unseen, category unseen, fallback unseen all return empty
        if (callCount <= 4) {
          return mockChain([]) as never;
        }
        // Last resort: least recently viewed
        const oldAff = makeAffirmation({ id: "old-aff", lastViewedAt: new Date("2025-01-01") });
        return mockChain([oldAff]) as never;
      });

      const result = await getTodayAffirmation();

      expect(result).not.toBeNull();
    });

    it("returns null when no affirmations exist at all", async () => {
      mockedDb.select.mockImplementation(() => {
        return mockChain([]) as never;
      });

      const result = await getTodayAffirmation();

      expect(result).toBeNull();
    });
  });

  describe("getByCategory()", () => {
    it("returns affirmations filtered by category", async () => {
      const affs = [
        makeAffirmation({ id: "a1", categoryId: "cat_calm" }),
        makeAffirmation({ id: "a2", categoryId: "cat_calm" }),
      ];
      const chain = mockChain(affs);
      chain.orderBy = jest.fn(() => Promise.resolve(affs));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getByCategory("cat_calm");

      expect(result).toHaveLength(2);
      expect(mockedDb.select).toHaveBeenCalled();
      expect(chain.from).toHaveBeenCalled();
      expect(chain.where).toHaveBeenCalled();
    });

    it("returns empty array for unknown category", async () => {
      const chain = mockChain([]);
      chain.orderBy = jest.fn(() => Promise.resolve([]));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getByCategory("cat_nonexistent");

      expect(result).toEqual([]);
    });
  });

  describe("getCategories()", () => {
    it("returns all categories sorted by sortOrder", async () => {
      const categories = [
        makeCategory({ id: "cat1", sortOrder: 0 }),
        makeCategory({ id: "cat2", sortOrder: 1, name: "confidence" }),
      ];
      const chain = mockChain(categories);
      chain.orderBy = jest.fn(() => Promise.resolve(categories));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getCategories();

      expect(result).toHaveLength(2);
      expect(result[0]!.id).toBe("cat1");
    });
  });

  describe("toggleFavorite()", () => {
    it("toggles isFavorite from false to true", async () => {
      // First select: get current state
      const selectChain = mockChain([{ isFavorite: false }]);
      mockedDb.select.mockReturnValue(selectChain as never);

      // Then update
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await toggleFavorite("aff-1");

      expect(result).toBe(true);
      expect(updateChain.set).toHaveBeenCalledWith({ isFavorite: true });
    });

    it("toggles isFavorite from true to false", async () => {
      const selectChain = mockChain([{ isFavorite: true }]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await toggleFavorite("aff-1");

      expect(result).toBe(false);
      expect(updateChain.set).toHaveBeenCalledWith({ isFavorite: false });
    });

    it("throws when affirmation not found", async () => {
      const selectChain = mockChain([]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await expect(toggleFavorite("nonexistent")).rejects.toThrow(
        "Affirmation not found: nonexistent",
      );
    });
  });

  describe("recordView()", () => {
    it("inserts a view record and updates affirmation counters", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await recordView("aff-1", "alarm");

      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-aff-001",
          affirmationId: "aff-1",
          surface: "alarm",
          interacted: false,
        }),
      );

      expect(mockedDb.update).toHaveBeenCalled();
    });
  });

  describe("getFavorites()", () => {
    it("returns favorited affirmations", async () => {
      const favs = [makeAffirmation({ isFavorite: true })];
      const chain = mockChain(favs);
      chain.orderBy = jest.fn(() => Promise.resolve(favs));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getFavorites();

      expect(result).toHaveLength(1);
    });
  });

  describe("getNextAffirmation()", () => {
    it("returns the next affirmation after the current one", async () => {
      // First call: get current affirmation's createdAt
      // Second call: get next by createdAt
      let callCount = 0;
      mockedDb.select.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return mockChain([{ createdAt: new Date("2026-01-01") }]) as never;
        }
        return mockChain([makeAffirmation({ id: "next-aff" })]) as never;
      });

      const result = await getNextAffirmation("aff-1");

      expect(result).not.toBeNull();
      expect(result!.id).toBe("next-aff");
    });

    it("wraps around to first affirmation when at the end", async () => {
      let callCount = 0;
      mockedDb.select.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          // Current affirmation exists
          return mockChain([{ createdAt: new Date("2026-12-31") }]) as never;
        }
        if (callCount === 2) {
          // No next affirmation (at the end)
          return mockChain([]) as never;
        }
        // Wrap around to first
        return mockChain([makeAffirmation({ id: "first-aff" })]) as never;
      });

      const result = await getNextAffirmation("last-aff");

      expect(result).not.toBeNull();
      expect(result!.id).toBe("first-aff");
    });

    it("falls back to getTodayAffirmation when current not found", async () => {
      // Current not found, falls back to getTodayAffirmation
      // getTodayAffirmation will make its own DB calls
      mockedDb.select.mockImplementation(() => {
        return mockChain([]) as never;
      });

      const result = await getNextAffirmation("nonexistent");

      // Should not throw; returns null when no affirmations exist
      expect(result).toBeNull();
    });
  });
});
