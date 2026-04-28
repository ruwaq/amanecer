import { db } from "@amanecer/db/client";

jest.mock("@amanecer/shared-utils", () => ({
  ulid: jest.fn(() => "test-ulid-habit-001"),
}));

import {
  createHabit,
  deleteHabit,
  archiveHabit,
} from "../habitService";

const mockedDb = db as jest.Mocked<typeof db>;

function makeHabit(overrides: Record<string, unknown> = {}) {
  return {
    id: "test-ulid-habit-001",
    userId: "local",
    name: "Meditate",
    description: null,
    icon: "flower-outline",
    color: "#F59E0B",
    frequency: "daily",
    customDays: "[]",
    targetPerDay: 1,
    reminderEnabled: false,
    reminderHour: 8,
    reminderMinute: 0,
    streakDays: 0,
    longestStreak: 0,
    totalCompletions: 0,
    isArchived: false,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    syncedAt: null,
    ...overrides,
  };
}

function mockChain(resolveValue: unknown = []) {
  const chain: Record<string, jest.Mock> = {};
  chain.from = jest.fn(() => chain);
  chain.where = jest.fn(() => chain);
  chain.orderBy = jest.fn(() => chain);
  chain.limit = jest.fn(() => Promise.resolve(resolveValue));
  chain.values = jest.fn(() => Promise.resolve());
  chain.set = jest.fn(() => chain);
  return chain;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("habitService", () => {
  describe("createHabit()", () => {
    it("inserts and returns created habit", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const createdHabit = makeHabit();
      const selectChain = mockChain([createdHabit]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await createHabit({ name: "Meditate" });

      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-habit-001",
          name: "Meditate",
          userId: "local",
        }),
      );
      expect(result).toEqual(createdHabit);
    });
  });

  describe("deleteHabit()", () => {
    it("soft deletes by setting deletedAt", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await deleteHabit("habit-1");

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          deletedAt: expect.any(Date),
          updatedAt: expect.any(Date),
        }),
      );
    });
  });

  describe("archiveHabit()", () => {
    it("sets isArchived to true", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await archiveHabit("habit-1");

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          isArchived: true,
        }),
      );
    });
  });
});
