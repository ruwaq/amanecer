// @ts-nocheck — Mock chains are inherently untyped
import { db } from "@amanecer/db/client";

import { getStats, invalidateStatsCache } from "../statsService";

const mockedDb = db as jest.Mocked<typeof db>;

// Helper to build a chainable mock that resolves to a given value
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

beforeEach(() => {
  jest.clearAllMocks();
  invalidateStatsCache();
});

describe("statsService", () => {
  describe("getStats()", () => {
    it("returns correct aggregations from all tables", async () => {
      // getStats calls 6 Promise.all selects; each select chain ends at .where() or .from()
      // The chains resolve in order: nights, score, affirmations, gratitude, habits, habitCompletions
      const chains = [
        mockChain([{ total: 15 }]),   // totalNights
        mockChain([{ avg: "72.5" }]), // avgSleepScore
        mockChain([{ total: 200 }]),  // totalAffirmationsViewed
        mockChain([{ total: 42 }]),   // totalGratitudeEntries
        mockChain([{ total: 5 }]),    // totalHabits
        mockChain([{ total: 130 }]),  // totalHabitCompletions
      ];

      // Make .where() and .from() resolve to the expected values (terminal calls)
      for (const chain of chains) {
        chain.where = jest.fn(() => Promise.resolve(chain));
        chain.from = jest.fn(() => Promise.resolve(chain));
      }

      // Each select() call returns the next chain
      // Promise.all resolves when each chain's terminal method resolves
      // The terminal is .where() for nights/score/gratitude/habits, .from() for affirmations/habitCompletions
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        const idx = callIndex++;
        const chain = chains[idx]!;
        // .from() needs to return the chain for further chaining (.where)
        // .where() is the terminal for 4 of the 6 queries
        // .from() is the terminal for affirmations (idx=2) and habitCompletions (idx=5)
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => {
          // For queries without .where(), from() is terminal
          if (idx === 2 || idx === 5) {
            return Promise.resolve([chain.from.mock.results?.[0]?.value ?? Object.values(chains[idx]!)[0]]);
          }
          return c;
        });
        c.where = jest.fn(() => {
          const resolveMap: Record<number, unknown> = {
            0: [{ total: 15 }],
            1: [{ avg: "72.5" }],
            3: [{ total: 42 }],
            4: [{ total: 5 }],
          };
          return Promise.resolve(resolveMap[idx]);
        });
        // For affirmations and habitCompletions, .from() is terminal
        if (idx === 2) {
          c.from = jest.fn(() => Promise.resolve([{ total: 200 }]));
        }
        if (idx === 5) {
          c.from = jest.fn(() => Promise.resolve([{ total: 130 }]));
        }
        return c as never;
      });

      const stats = await getStats();

      expect(stats.totalNights).toBe(15);
      expect(stats.avgSleepScore).toBe(73); // Math.round(72.5)
      expect(stats.totalAffirmationsViewed).toBe(200);
      expect(stats.totalGratitudeEntries).toBe(42);
      expect(stats.totalHabits).toBe(5);
      expect(stats.totalHabitCompletions).toBe(130);
      expect(mockedDb.select).toHaveBeenCalledTimes(6);
    });

    it("returns zeros when all tables are empty", async () => {
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        const idx = callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => {
          // Terminal for affirmations (idx=2) and habitCompletions (idx=5)
          if (idx === 2 || idx === 5) {
            return Promise.resolve([{ total: 0 }]);
          }
          return c;
        });
        c.where = jest.fn(() => {
          if (idx === 1) return Promise.resolve([{ avg: null }]);
          return Promise.resolve([{ total: 0 }]);
        });
        return c as never;
      });

      const stats = await getStats();

      expect(stats.totalNights).toBe(0);
      expect(stats.avgSleepScore).toBe(0);
      expect(stats.totalAffirmationsViewed).toBe(0);
      expect(stats.totalGratitudeEntries).toBe(0);
      expect(stats.totalHabits).toBe(0);
      expect(stats.totalHabitCompletions).toBe(0);
    });

    it("returns cached result within TTL window", async () => {
      // First call: populate cache
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        const idx = callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => {
          if (idx === 2 || idx === 5) return Promise.resolve([{ total: 10 }]);
          return c;
        });
        c.where = jest.fn(() => {
          if (idx === 1) return Promise.resolve([{ avg: "80" }]);
          return Promise.resolve([{ total: 10 }]);
        });
        return c as never;
      });

      const first = await getStats();
      const selectCallCount = mockedDb.select.mock.calls.length;

      // Second call: should use cache, no new DB calls
      const second = await getStats();

      expect(second).toEqual(first);
      expect(mockedDb.select.mock.calls.length).toBe(selectCallCount);
    });

    it("invalidates cache when invalidateStatsCache is called", async () => {
      // First call
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        const idx = callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => {
          if (idx % 6 === 2 || idx % 6 === 5) return Promise.resolve([{ total: 5 }]);
          return c;
        });
        c.where = jest.fn(() => {
          if (idx % 6 === 1) return Promise.resolve([{ avg: "50" }]);
          return Promise.resolve([{ total: 5 }]);
        });
        return c as never;
      });

      await getStats();
      expect(mockedDb.select).toHaveBeenCalledTimes(6);

      invalidateStatsCache();

      // Should hit DB again
      await getStats();
      expect(mockedDb.select).toHaveBeenCalledTimes(12);
    });

    it("throws descriptive error when database query fails", async () => {
      mockedDb.select.mockImplementation(() => {
        throw new Error("SQLITE_ERROR: no such table");
      });

      await expect(getStats()).rejects.toThrow(
        "Error al cargar estadisticas: SQLITE_ERROR: no such table",
      );
    });
  });
});
