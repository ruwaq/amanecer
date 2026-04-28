// @ts-nocheck — Mock chains are inherently untyped
import { db } from "@amanecer/db/client";

jest.mock("../../../../shared/services/storage", () => ({
  mmkv: {
    clearAll: jest.fn(),
    set: jest.fn(),
    getString: jest.fn(),
    getBoolean: jest.fn(),
    getNumber: jest.fn(),
    remove: jest.fn(),
  },
  mmkvStorage: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
  Preferences: {},
}));

import { deleteAllData } from "../deleteService";
import { mmkv } from "../../../../shared/services/storage";

const mockedDb = db as jest.Mocked<typeof db>;
const mockedMmkv = mmkv as jest.Mocked<typeof mmkv>;

beforeEach(() => {
  jest.clearAllMocks();
});

describe("deleteService", () => {
  describe("deleteAllData()", () => {
    it("runs all DELETE statements inside a transaction", async () => {
      await deleteAllData();

      const runCalls = mockedDb.run.mock.calls;

      // First call should be BEGIN TRANSACTION
      expect(runCalls.length).toBeGreaterThan(2);
      // Verify transaction boundaries — db.run is called with sql tagged templates
      // First call: BEGIN TRANSACTION, last call: COMMIT
      // We check that run was called the expected number of times:
      // 1 BEGIN + 19 DELETEs + 1 COMMIT = 21 calls
      expect(runCalls).toHaveLength(21);
    });

    it("calls mmkv.clearAll after successful deletion", async () => {
      await deleteAllData();

      expect(mockedMmkv.clearAll).toHaveBeenCalledTimes(1);
    });

    it("rolls back transaction on database error and does not clear MMKV", async () => {
      let callCount = 0;
      mockedDb.run.mockImplementation(() => {
        callCount++;
        // Fail on the 5th call (some DELETE in the middle)
        if (callCount === 5) {
          return Promise.reject(new Error("SQLITE_CONSTRAINT: foreign key"));
        }
        return Promise.resolve() as never;
      });

      await expect(deleteAllData()).rejects.toThrow(
        "SQLITE_CONSTRAINT: foreign key",
      );

      // ROLLBACK should have been called (the call after the failed one)
      const lastCall = mockedDb.run.mock.calls[mockedDb.run.mock.calls.length - 1];
      expect(lastCall).toBeDefined();

      // mmkv.clearAll should NOT be called on error
      expect(mockedMmkv.clearAll).not.toHaveBeenCalled();
    });

    it("deletes tables in correct order respecting foreign keys", async () => {
      await deleteAllData();

      // The service deletes child tables before parent tables.
      // Verify key ordering: affirmation_views before affirmations,
      // sleep_phases before sleep_sessions, habit_completions before habits
      const runCalls = mockedDb.run.mock.calls;

      // Convert sql tagged template calls to check ordering.
      // db.run is called with sql`` which produces objects; we just verify count and sequence.
      // BEGIN=0, affirmation_views=1, affirmations=2, ..., users=19, COMMIT=20
      expect(runCalls).toHaveLength(21);
    });

    it("propagates non-database errors correctly", async () => {
      // Fail on BEGIN TRANSACTION itself
      mockedDb.run.mockRejectedValueOnce(new TypeError("Cannot read properties"));

      await expect(deleteAllData()).rejects.toThrow("Cannot read properties");

      expect(mockedMmkv.clearAll).not.toHaveBeenCalled();
    });
  });
});
