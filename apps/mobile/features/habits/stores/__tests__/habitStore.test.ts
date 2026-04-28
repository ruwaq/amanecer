import { useHabitStore } from "../habitStore";

jest.mock("../../services/habitService");
jest.mock("../../../../shared/services/notificationService", () => ({
  notificationService: {
    scheduleHabitReminders: jest.fn(),
  },
}));
jest.mock("../../../../shared/services/storage", () => ({
  mmkvStorage: {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));

import * as habitService from "../../services/habitService";

const mocked = habitService as jest.Mocked<typeof habitService>;

function makeDbHabit(overrides: Record<string, unknown> = {}) {
  return {
    id: "habit-1",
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
    streakDays: 3,
    longestStreak: 7,
    totalCompletions: 15,
    isArchived: false,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    syncedAt: null,
    ...overrides,
  };
}

function makeProgress(overrides: Record<string, unknown> = {}) {
  return {
    habit: makeDbHabit(),
    completionsToday: 0,
    isComplete: false,
    ...overrides,
  };
}

beforeEach(() => {
  useHabitStore.setState({
    habits: [],
    todayProgress: [],
    completedCount: 0,
    totalCount: 0,
    lastMilestone: null,
    isLoading: false,
    isSaving: false,
    error: null,
  });
  jest.clearAllMocks();
});

describe("useHabitStore", () => {
  describe("init()", () => {
    it("loads habits and today progress", async () => {
      const habit = makeDbHabit();
      const progress = makeProgress();

      mocked.getHabits.mockResolvedValue([habit as never]);
      mocked.getTodayProgress.mockResolvedValue([progress as never]);

      await useHabitStore.getState().init();

      const state = useHabitStore.getState();
      expect(state.isLoading).toBe(false);
      expect(state.habits).toHaveLength(1);
      expect(state.habits[0]!.name).toBe("Meditate");
      expect(state.todayProgress).toHaveLength(1);
      expect(state.totalCount).toBe(1);
      expect(state.completedCount).toBe(0);
    });

    it("counts completed habits", async () => {
      const progress = makeProgress({ isComplete: true });

      mocked.getHabits.mockResolvedValue([makeDbHabit() as never]);
      mocked.getTodayProgress.mockResolvedValue([progress as never]);

      await useHabitStore.getState().init();

      expect(useHabitStore.getState().completedCount).toBe(1);
    });

    it("sets error on failure", async () => {
      mocked.getHabits.mockRejectedValue(new Error("DB error"));

      await useHabitStore.getState().init();

      expect(useHabitStore.getState().error).toBe("DB error");
      expect(useHabitStore.getState().isLoading).toBe(false);
    });
  });

  describe("addHabit()", () => {
    it("creates habit and refreshes state", async () => {
      const newHabit = makeDbHabit({ id: "habit-new", name: "Exercise" });

      mocked.createHabit.mockResolvedValue(newHabit as never);
      mocked.getHabits.mockResolvedValue([newHabit as never]);
      mocked.getTodayProgress.mockResolvedValue([
        makeProgress({ habit: newHabit }) as never,
      ]);

      await useHabitStore.getState().addHabit({ name: "Exercise" });

      const state = useHabitStore.getState();
      expect(state.isSaving).toBe(false);
      expect(state.habits).toHaveLength(1);
      expect(mocked.createHabit).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Exercise" }),
      );
    });

    it("sets error on failure and rethrows", async () => {
      mocked.createHabit.mockRejectedValue(new Error("Insert failed"));

      await expect(
        useHabitStore.getState().addHabit({ name: "Test" }),
      ).rejects.toThrow("Insert failed");

      expect(useHabitStore.getState().isSaving).toBe(false);
      expect(useHabitStore.getState().error).toBe("Insert failed");
    });
  });

  describe("completeHabit()", () => {
    it("completes habit and updates progress", async () => {
      const habit = makeDbHabit({ streakDays: 5 });

      mocked.completeHabit.mockResolvedValue({} as never);
      mocked.getHabitById.mockResolvedValue(habit as never);
      mocked.getTodayProgress.mockResolvedValue([
        makeProgress({ isComplete: true, completionsToday: 1 }) as never,
      ]);

      await useHabitStore.getState().completeHabit("habit-1");

      const state = useHabitStore.getState();
      expect(state.completedCount).toBe(1);
      expect(state.isSaving).toBe(false);
    });

    it("detects streak milestones", async () => {
      const habit = makeDbHabit({ streakDays: 7 });

      mocked.completeHabit.mockResolvedValue({} as never);
      mocked.getHabitById.mockResolvedValue(habit as never);
      mocked.getTodayProgress.mockResolvedValue([
        makeProgress({ isComplete: true }) as never,
      ]);

      await useHabitStore.getState().completeHabit("habit-1");

      expect(useHabitStore.getState().lastMilestone).toBe(7);
    });

    it("guards against double-tap via isSaving", async () => {
      useHabitStore.setState({ isSaving: true });

      await useHabitStore.getState().completeHabit("habit-1");

      expect(mocked.completeHabit).not.toHaveBeenCalled();
    });
  });

  describe("archiveHabit()", () => {
    it("archives habit and refreshes state", async () => {
      mocked.archiveHabit.mockResolvedValue(undefined);
      mocked.getHabits.mockResolvedValue([]);
      mocked.getTodayProgress.mockResolvedValue([]);

      await useHabitStore.getState().archiveHabit("habit-1");

      expect(mocked.archiveHabit).toHaveBeenCalledWith("habit-1");
      expect(useHabitStore.getState().habits).toHaveLength(0);
    });
  });

  describe("clearMilestone()", () => {
    it("clears the milestone", () => {
      useHabitStore.setState({ lastMilestone: 30 });
      useHabitStore.getState().clearMilestone();
      expect(useHabitStore.getState().lastMilestone).toBeNull();
    });
  });
});
