import { useGratitudeStore } from "../gratitudeStore";

jest.mock("../../services/gratitudeService");

import * as gratitudeService from "../../services/gratitudeService";

const mocked = gratitudeService as jest.Mocked<typeof gratitudeService>;

function makeDbPrompt(overrides: Record<string, unknown> = {}) {
  return {
    id: "prompt-1",
    text: "What made you smile today?",
    source: "system",
    category: "evening",
    language: "en",
    timesUsed: 0,
    lastUsedAt: null,
    createdAt: new Date("2026-01-01"),
    ...overrides,
  };
}

function makeDbEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: "entry-1",
    userId: "local",
    content: "My morning coffee",
    mood: 4,
    promptId: "prompt-1",
    photoUris: "[]",
    voiceNoteUri: null,
    tags: "[]",
    isEncrypted: false,
    createdAt: new Date("2026-03-22"),
    updatedAt: new Date("2026-03-22"),
    deletedAt: null,
    syncedAt: null,
    ...overrides,
  };
}

function makeDbStreak(overrides: Record<string, unknown> = {}) {
  return {
    id: "streak-1",
    userId: "local",
    feature: "gratitude",
    currentDays: 5,
    longestDays: 10,
    lastActiveDate: "2026-03-21",
    gardenLevel: 2,
    gardenStage: "bloom",
    graceDaysUsed: 0,
    maxGraceDays: 1,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-03-21"),
    ...overrides,
  };
}

beforeEach(() => {
  useGratitudeStore.setState({
    todayPrompt: null,
    recentEntries: [],
    currentStreak: 0,
    gardenLevel: 0,
    streak: null,
    lastMilestone: null,
    isLoading: false,
    isSaving: false,
    error: null,
  });
  jest.clearAllMocks();
});

describe("useGratitudeStore", () => {
  describe("init()", () => {
    it("loads prompt, entries, and streak", async () => {
      const prompt = makeDbPrompt();
      const entry = makeDbEntry();
      const streak = makeDbStreak();

      mocked.getTodayPrompt.mockResolvedValue(prompt as never);
      mocked.getRecentEntries.mockResolvedValue([entry as never]);
      mocked.getStreak.mockResolvedValue(streak as never);

      await useGratitudeStore.getState().init();

      const state = useGratitudeStore.getState();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.todayPrompt).not.toBeNull();
      expect(state.todayPrompt!.id).toBe("prompt-1");
      expect(state.recentEntries).toHaveLength(1);
      expect(state.currentStreak).toBe(5);
      expect(state.gardenLevel).toBe(2);
      expect(state.streak).not.toBeNull();
      expect(state.streak!.longestDays).toBe(10);
    });

    it("handles null prompt gracefully", async () => {
      mocked.getTodayPrompt.mockResolvedValue(null as never);
      mocked.getRecentEntries.mockResolvedValue([]);
      mocked.getStreak.mockResolvedValue(makeDbStreak() as never);

      await useGratitudeStore.getState().init();

      expect(useGratitudeStore.getState().todayPrompt).toBeNull();
      expect(useGratitudeStore.getState().error).toBeNull();
    });

    it("sets error on failure", async () => {
      mocked.getTodayPrompt.mockRejectedValue(new Error("DB error"));
      mocked.getRecentEntries.mockRejectedValue(new Error("DB error"));
      mocked.getStreak.mockRejectedValue(new Error("DB error"));

      await useGratitudeStore.getState().init();

      expect(useGratitudeStore.getState().isLoading).toBe(false);
      expect(useGratitudeStore.getState().error).toBe("DB error");
    });
  });

  describe("saveEntry()", () => {
    it("persists entry and refreshes state", async () => {
      const createdEntry = makeDbEntry({ id: "entry-new" });
      const updatedStreak = makeDbStreak({ currentDays: 6, gardenLevel: 2 });
      const entries = [
        makeDbEntry({ id: "entry-new" }),
        makeDbEntry({ id: "entry-old" }),
      ];

      mocked.createEntry.mockResolvedValue(createdEntry as never);
      mocked.updateStreak.mockResolvedValue(updatedStreak as never);
      mocked.getRecentEntries.mockResolvedValue(entries as never[]);

      await useGratitudeStore.getState().saveEntry("Grateful for sun", 5, "prompt-1");

      const state = useGratitudeStore.getState();
      expect(state.isSaving).toBe(false);
      expect(state.recentEntries).toHaveLength(2);
      expect(state.currentStreak).toBe(6);
      expect(mocked.createEntry).toHaveBeenCalledWith(
        "Grateful for sun",
        5,
        "prompt-1",
        undefined,
        undefined,
        undefined,
      );
    });

    it("sets isSaving during save and clears after", async () => {
      let savingDuringCall = false;
      mocked.createEntry.mockImplementation(async () => {
        savingDuringCall = useGratitudeStore.getState().isSaving;
        return makeDbEntry() as never;
      });
      mocked.updateStreak.mockResolvedValue(makeDbStreak() as never);
      mocked.getRecentEntries.mockResolvedValue([]);

      await useGratitudeStore.getState().saveEntry("test", null, null);

      expect(savingDuringCall).toBe(true);
      expect(useGratitudeStore.getState().isSaving).toBe(false);
    });

    it("sets error and re-throws on failure", async () => {
      mocked.createEntry.mockRejectedValue(new Error("Write failed"));

      await expect(
        useGratitudeStore.getState().saveEntry("test", null, null),
      ).rejects.toThrow("Write failed");

      expect(useGratitudeStore.getState().isSaving).toBe(false);
      expect(useGratitudeStore.getState().error).toBe("Write failed");
    });

    it("sets lastMilestone when streak hits a milestone", async () => {
      const updatedStreak = makeDbStreak({ currentDays: 7, gardenLevel: 2 });

      mocked.createEntry.mockResolvedValue(makeDbEntry() as never);
      mocked.updateStreak.mockResolvedValue(updatedStreak as never);
      mocked.getRecentEntries.mockResolvedValue([]);

      await useGratitudeStore.getState().saveEntry("test", null, null);

      expect(useGratitudeStore.getState().lastMilestone).toBe(7);
    });

    it("does not set lastMilestone for non-milestone streaks", async () => {
      const updatedStreak = makeDbStreak({ currentDays: 8, gardenLevel: 2 });

      mocked.createEntry.mockResolvedValue(makeDbEntry() as never);
      mocked.updateStreak.mockResolvedValue(updatedStreak as never);
      mocked.getRecentEntries.mockResolvedValue([]);

      await useGratitudeStore.getState().saveEntry("test", null, null);

      expect(useGratitudeStore.getState().lastMilestone).toBeNull();
    });
  });

  describe("clearMilestone()", () => {
    it("clears the lastMilestone", () => {
      useGratitudeStore.setState({ lastMilestone: 30 });

      useGratitudeStore.getState().clearMilestone();

      expect(useGratitudeStore.getState().lastMilestone).toBeNull();
    });
  });

  describe("refreshStreak()", () => {
    it("updates streak from service", async () => {
      const streak = makeDbStreak({ currentDays: 14, gardenLevel: 3 });
      mocked.getStreak.mockResolvedValue(streak as never);

      await useGratitudeStore.getState().refreshStreak();

      expect(useGratitudeStore.getState().currentStreak).toBe(14);
      expect(useGratitudeStore.getState().gardenLevel).toBe(3);
    });

    it("sets error on failure without crashing", async () => {
      mocked.getStreak.mockRejectedValue(new Error("Streak query failed"));

      await useGratitudeStore.getState().refreshStreak();

      expect(useGratitudeStore.getState().error).toBe("Streak query failed");
    });
  });

  describe("refreshEntries()", () => {
    it("reloads entries from service", async () => {
      const entries = [makeDbEntry({ id: "e1" }), makeDbEntry({ id: "e2" })];
      mocked.getRecentEntries.mockResolvedValue(entries as never[]);

      await useGratitudeStore.getState().refreshEntries();

      expect(useGratitudeStore.getState().recentEntries).toHaveLength(2);
    });

    it("sets error on failure", async () => {
      mocked.getRecentEntries.mockRejectedValue(new Error("Query failed"));

      await useGratitudeStore.getState().refreshEntries();

      expect(useGratitudeStore.getState().error).toBe("Query failed");
    });
  });

  describe("loadPrompt()", () => {
    it("loads prompt for a given time of day", async () => {
      const prompt = makeDbPrompt({ category: "morning" });
      mocked.getTodayPrompt.mockResolvedValue(prompt as never);

      await useGratitudeStore.getState().loadPrompt("morning");

      expect(useGratitudeStore.getState().todayPrompt!.id).toBe("prompt-1");
      expect(mocked.getTodayPrompt).toHaveBeenCalledWith("morning");
    });
  });
});
