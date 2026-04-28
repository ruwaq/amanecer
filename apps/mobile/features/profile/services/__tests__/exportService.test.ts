// @ts-nocheck — Mock chains are inherently untyped
import { db } from "@amanecer/db/client";
import { Share, Platform } from "react-native";

// Mock expo-file-system/next
const mockDelete = jest.fn();
const mockWrite = jest.fn();
jest.mock("expo-file-system", () => ({
  File: jest.fn().mockImplementation(() => ({
    write: mockWrite,
    delete: mockDelete,
    uri: "file:///cache/amanecer-export-2026-03-26.json",
  })),
  Paths: { cache: "/cache" },
}));

import { exportAllData } from "../exportService";

const mockedDb = db as jest.Mocked<typeof db>;

beforeEach(() => {
  jest.clearAllMocks();
  (Share.share as jest.Mock) = jest.fn().mockResolvedValue({ action: "sharedAction" });
});

describe("exportService", () => {
  describe("exportAllData()", () => {
    it("queries all 21 GDPR-compliant tables via Promise.all", async () => {
      mockedDb.select.mockImplementation(() => {
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => Promise.resolve([]));
        return c as never;
      });

      await exportAllData();

      expect(mockedDb.select).toHaveBeenCalledTimes(21);
      expect(mockWrite).toHaveBeenCalledTimes(1);
      const writtenJson = mockWrite.mock.calls[0]![0] as string;
      const parsed = JSON.parse(writtenJson);
      expect(parsed).toHaveProperty("exportedAt");
      expect(parsed).toHaveProperty("appVersion", "1.0.0");
    });

    it("generates valid JSON with all required fields", async () => {
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => Promise.resolve([]));
        return c as never;
      });

      await exportAllData();

      const writtenJson = mockWrite.mock.calls[0]![0] as string;
      const parsed = JSON.parse(writtenJson);

      expect(parsed.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(parsed.appVersion).toBe("1.0.0");
      // Verify all 21 GDPR-compliant tables are exported
      const expectedTables = [
        "users", "alarms", "affirmationCategories", "affirmations",
        "affirmationViews", "gratitudePrompts", "gratitudeEntries",
        "sleepSessions", "sleepPhases", "sleepAudioEvents", "sleepEnvironment",
        "moodRecords", "streaks", "habits", "habitCompletions",
        "aiConversations", "aiMessages", "tags", "achievements",
        "userAchievements", "settings",
      ];
      for (const table of expectedTables) {
        expect(parsed.data).toHaveProperty(table);
      }
    });

    it("calls Share.share on Android with message payload", async () => {
      // @ts-expect-error -- reassigning read-only Platform.OS for test
      Platform.OS = "android";

      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => Promise.resolve([]));
        return c as never;
      });

      await exportAllData();

      expect(Share.share).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
          title: expect.stringContaining("Amanecer Export"),
        }),
      );
    });

    it("cleans up cached file in finally block even if Share fails", async () => {
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => Promise.resolve([]));
        return c as never;
      });

      (Share.share as jest.Mock).mockRejectedValueOnce(
        new Error("User cancelled"),
      );

      await expect(exportAllData()).rejects.toThrow("User cancelled");

      // File cleanup should still happen
      expect(mockDelete).toHaveBeenCalledTimes(1);
    });

    it("does not throw if file cleanup itself fails", async () => {
      let callIndex = 0;
      mockedDb.select.mockImplementation(() => {
        callIndex++;
        const c: Record<string, jest.Mock> = {};
        c.from = jest.fn(() => Promise.resolve([]));
        return c as never;
      });

      mockDelete.mockImplementation(() => {
        throw new Error("Permission denied");
      });

      // Should not throw — the cleanup error is swallowed
      await expect(exportAllData()).resolves.toBeUndefined();
    });
  });
});
