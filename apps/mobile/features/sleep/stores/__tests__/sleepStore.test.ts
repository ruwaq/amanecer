import { useSleepStore } from "../sleepStore";

// Mock the entire alarm service module
jest.mock("../../services/alarmService");

// Import mocked module for type-safe manipulation
import * as alarmService from "../../services/alarmService";

const mockedAlarmService = alarmService as jest.Mocked<typeof alarmService>;

// Factory to create a DB alarm row (matches the shape mapToAlarm expects)
function makeDbAlarm(overrides: Record<string, unknown> = {}) {
  return {
    id: "alarm-1",
    userId: "local",
    hour: 7,
    minute: 0,
    enabled: true,
    label: "Wake up",
    daysOfWeek: "[1,2,3,4,5]",
    soundUri: null,
    vibrate: true,
    captchaType: "swipe",
    smartWakeWindow: 30,
    gradualVolume: true,
    gradualVolumeMinutes: 2,
    snoozeDuration: 9,
    maxSnoozes: 3,
    maxVolume: 1.0,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    nextTriggerAt: null,
    ...overrides,
  };
}

// Reset store and mocks between tests
beforeEach(() => {
  useSleepStore.setState({
    isTracking: false,
    currentSession: null,
    alarms: [],
    nextAlarm: null,
    isLoading: false,
    error: null,
  });
  jest.clearAllMocks();
});

describe("useSleepStore", () => {
  describe("init()", () => {
    it("loads alarms from service and sets state", async () => {
      const dbAlarm = makeDbAlarm();
      mockedAlarmService.getAlarms.mockResolvedValue([dbAlarm as never]);
      mockedAlarmService.getNextAlarm.mockResolvedValue(dbAlarm as never);

      await useSleepStore.getState().init();

      const state = useSleepStore.getState();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.alarms).toHaveLength(1);
      expect(state.alarms[0]!.id).toBe("alarm-1");
      expect(state.alarms[0]!.daysOfWeek).toEqual([1, 2, 3, 4, 5]);
      expect(state.nextAlarm).not.toBeNull();
    });

    it("sets error when service fails", async () => {
      mockedAlarmService.getAlarms.mockRejectedValue(
        new Error("DB connection failed"),
      );
      mockedAlarmService.getNextAlarm.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await useSleepStore.getState().init();

      const state = useSleepStore.getState();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe("DB connection failed");
      expect(state.alarms).toHaveLength(0);
    });

    it("sets generic error message for non-Error throws", async () => {
      mockedAlarmService.getAlarms.mockRejectedValue("unknown");
      mockedAlarmService.getNextAlarm.mockRejectedValue("unknown");

      await useSleepStore.getState().init();

      expect(useSleepStore.getState().error).toBe("Failed to load alarms");
    });
  });

  describe("toggleAlarm()", () => {
    it("optimistically toggles enabled and calls service", async () => {
      const dbAlarm = makeDbAlarm({ id: "a1", enabled: true });
      mockedAlarmService.getAlarms.mockResolvedValue([dbAlarm as never]);
      mockedAlarmService.getNextAlarm.mockResolvedValue(null);
      await useSleepStore.getState().init();

      mockedAlarmService.toggleAlarm.mockResolvedValue(false as never);
      mockedAlarmService.getNextAlarm.mockResolvedValue(null);

      await useSleepStore.getState().toggleAlarm("a1");

      // Alarm should now be disabled
      expect(useSleepStore.getState().alarms[0]!.enabled).toBe(false);
      expect(mockedAlarmService.toggleAlarm).toHaveBeenCalledWith("a1");
    });

    it("reverts optimistic update on service failure", async () => {
      const dbAlarm = makeDbAlarm({ id: "a1", enabled: true });
      mockedAlarmService.getAlarms.mockResolvedValue([dbAlarm as never]);
      mockedAlarmService.getNextAlarm.mockResolvedValue(null);
      await useSleepStore.getState().init();

      mockedAlarmService.toggleAlarm.mockRejectedValue(
        new Error("Network error"),
      );

      await expect(
        useSleepStore.getState().toggleAlarm("a1"),
      ).rejects.toThrow("Network error");

      // Should revert to original enabled=true
      expect(useSleepStore.getState().alarms[0]!.enabled).toBe(true);
      expect(useSleepStore.getState().error).toBe("Network error");
    });
  });

  describe("addAlarm()", () => {
    it("adds alarm to local state and calls service", async () => {
      const createdRow = makeDbAlarm({ id: "new-alarm" });
      mockedAlarmService.createAlarm.mockResolvedValue(createdRow as never);
      mockedAlarmService.getNextAlarm.mockResolvedValue(createdRow as never);

      await useSleepStore.getState().addAlarm({
        hour: 7,
        minute: 0,
        enabled: true,
        label: "Wake up",
        daysOfWeek: [1, 2, 3, 4, 5],
        soundUri: null,
        vibrate: true,
        captchaType: "affirmation_write",
        smartWakeWindow: 30,
        gradualVolume: true,
        gradualVolumeMinutes: 2,
        snoozeDuration: 9,
        maxSnoozes: 3,
    maxVolume: 1.0,
      });

      const state = useSleepStore.getState();
      expect(state.alarms).toHaveLength(1);
      expect(state.alarms[0]!.id).toBe("new-alarm");
      expect(state.nextAlarm).not.toBeNull();
    });

    it("sets error on service failure", async () => {
      mockedAlarmService.createAlarm.mockRejectedValue(
        new Error("Insert failed"),
      );

      await expect(
        useSleepStore.getState().addAlarm({
          hour: 7,
          minute: 0,
          enabled: true,
          label: "Test",
          daysOfWeek: [],
          soundUri: null,
          vibrate: true,
          captchaType: "affirmation_write",
          smartWakeWindow: 30,
          gradualVolume: true,
          gradualVolumeMinutes: 2,
          snoozeDuration: 9,
          maxSnoozes: 3,
    maxVolume: 1.0,
        }),
      ).rejects.toThrow("Insert failed");

      expect(useSleepStore.getState().error).toBe("Insert failed");
    });
  });

  describe("removeAlarm()", () => {
    it("removes from local state and calls service", async () => {
      const dbAlarm = makeDbAlarm({ id: "a1" });
      mockedAlarmService.getAlarms.mockResolvedValue([dbAlarm as never]);
      mockedAlarmService.getNextAlarm.mockResolvedValue(null);
      await useSleepStore.getState().init();
      expect(useSleepStore.getState().alarms).toHaveLength(1);

      mockedAlarmService.deleteAlarm.mockResolvedValue(undefined as never);
      mockedAlarmService.getNextAlarm.mockResolvedValue(null);

      await useSleepStore.getState().removeAlarm("a1");

      expect(useSleepStore.getState().alarms).toHaveLength(0);
      expect(mockedAlarmService.deleteAlarm).toHaveBeenCalledWith("a1");
    });

    it("reverts on service failure (rollback)", async () => {
      const dbAlarm = makeDbAlarm({ id: "a1" });
      mockedAlarmService.getAlarms.mockResolvedValue([dbAlarm as never]);
      mockedAlarmService.getNextAlarm.mockResolvedValue(null);
      await useSleepStore.getState().init();

      mockedAlarmService.deleteAlarm.mockRejectedValue(
        new Error("Delete failed"),
      );

      await expect(
        useSleepStore.getState().removeAlarm("a1"),
      ).rejects.toThrow("Delete failed");

      // Should revert — alarm still present
      expect(useSleepStore.getState().alarms).toHaveLength(1);
      expect(useSleepStore.getState().error).toBe("Delete failed");
    });
  });

  describe("startTracking() / stopTracking()", () => {
    it("toggles tracking state", () => {
      useSleepStore.getState().startTracking();
      expect(useSleepStore.getState().isTracking).toBe(true);

      useSleepStore.getState().stopTracking();
      expect(useSleepStore.getState().isTracking).toBe(false);
      expect(useSleepStore.getState().currentSession).toBeNull();
    });
  });
});
