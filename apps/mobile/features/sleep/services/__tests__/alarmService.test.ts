import { db } from "@amanecer/db/client";

// Must mock shared-utils before importing the service
jest.mock("@amanecer/shared-utils", () => ({
  ulid: jest.fn(() => "test-ulid-001"),
  getTimeOfDay: jest.fn(() => "morning"),
  formatTime: jest.fn((h: number, m: number) => `${h}:${m}`),
}));

import {
  createAlarm,
  getAlarms,
  getNextAlarm,
  updateAlarm,
  deleteAlarm,
  toggleAlarm,
} from "../alarmService";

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

function makeAlarm(overrides: Record<string, unknown> = {}) {
  return {
    id: "alarm-1",
    userId: "local",
    hour: 7,
    minute: 30,
    enabled: true,
    label: "Morning",
    daysOfWeek: "[1,2,3,4,5]",
    soundUri: null,
    vibrate: true,
    captchaType: "math",
    smartWakeWindow: 30,
    gradualVolume: true,
    gradualVolumeMinutes: 2,
    snoozeDuration: 9,
    maxSnoozes: 3,
    maxVolume: 1.0,
    nextTriggerAt: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("alarmService", () => {
  describe("getAlarms()", () => {
    it("returns all non-deleted alarms ordered by time", async () => {
      const alarmList = [makeAlarm({ id: "a1" }), makeAlarm({ id: "a2", hour: 8 })];
      const chain = mockChain(alarmList);
      // getAlarms calls select().from().where().orderBy() — orderBy is terminal
      // The chain ends without .limit() so orderBy must return the promise
      chain.orderBy = jest.fn(() => Promise.resolve(alarmList));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getAlarms();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(alarmList[0]);
      expect(mockedDb.select).toHaveBeenCalled();
      expect(chain.from).toHaveBeenCalled();
      expect(chain.where).toHaveBeenCalled();
      expect(chain.orderBy).toHaveBeenCalled();
    });

    it("returns empty array when no alarms exist", async () => {
      const chain = mockChain([]);
      chain.orderBy = jest.fn(() => Promise.resolve([]));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getAlarms();

      expect(result).toEqual([]);
    });
  });

  describe("createAlarm()", () => {
    it("creates alarm with ULID and correct defaults", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const createdAlarm = makeAlarm({ id: "test-ulid-001" });
      const selectChain = mockChain([createdAlarm]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await createAlarm({
        hour: 7,
        minute: 30,
        enabled: true,
        label: "Morning",
        daysOfWeek: [1, 2, 3, 4, 5],
        soundUri: null,
        vibrate: true,
        captchaType: "math",
        smartWakeWindow: 30,
        gradualVolume: true,
        gradualVolumeMinutes: 2,
        snoozeDuration: 9,
        maxSnoozes: 3,
    maxVolume: 1.0,
      });

      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-001",
          userId: "local",
          hour: 7,
          minute: 30,
          enabled: true,
          label: "Morning",
          daysOfWeek: "[1,2,3,4,5]",
          vibrate: true,
          nextTriggerAt: null,
        }),
      );
      expect(result).toEqual(createdAlarm);
    });

    it("serializes daysOfWeek as JSON string", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const selectChain = mockChain([makeAlarm()]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await createAlarm({
        hour: 6,
        minute: 0,
        enabled: true,
        label: "",
        daysOfWeek: [6, 7],
        soundUri: null,
        vibrate: false,
        captchaType: "math",
        smartWakeWindow: 0,
        gradualVolume: false,
        gradualVolumeMinutes: 0,
        snoozeDuration: 5,
        maxSnoozes: 1,
        maxVolume: 0.7,
      });

      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          daysOfWeek: "[6,7]",
        }),
      );
    });

    it("sets createdAt and updatedAt to current time", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const selectChain = mockChain([makeAlarm()]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const before = new Date();
      await createAlarm({
        hour: 7,
        minute: 0,
        enabled: true,
        label: "",
        daysOfWeek: [],
        soundUri: null,
        vibrate: true,
        captchaType: "math",
        smartWakeWindow: 0,
        gradualVolume: false,
        gradualVolumeMinutes: 0,
        snoozeDuration: 9,
        maxSnoozes: 3,
    maxVolume: 1.0,
      });
      const after = new Date();

      const callArgs = (insertChain.values as jest.Mock).mock.calls[0]![0] as Record<string, unknown>;
      const createdAt = callArgs.createdAt as Date;
      const updatedAt = callArgs.updatedAt as Date;

      expect(createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    });
  });

  describe("updateAlarm()", () => {
    it("updates specified fields and sets updatedAt", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const updatedAlarm = makeAlarm({ label: "New Label" });
      const selectChain = mockChain([updatedAlarm]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await updateAlarm("alarm-1", { label: "New Label" });

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          label: "New Label",
        }),
      );
      expect(result).toEqual(updatedAlarm);
    });

    it("returns null when alarm not found", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const selectChain = mockChain([]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const result = await updateAlarm("nonexistent", { label: "Test" });

      expect(result).toBeNull();
    });

    it("only includes provided fields in update", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const selectChain = mockChain([makeAlarm()]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await updateAlarm("alarm-1", { hour: 8, minute: 15 });

      const setArgs = (updateChain.set as jest.Mock).mock.calls[0]![0] as Record<string, unknown>;
      expect(setArgs.hour).toBe(8);
      expect(setArgs.minute).toBe(15);
      expect(setArgs.updatedAt).toBeInstanceOf(Date);
      // label should NOT be in the update since it wasn't provided
      expect(setArgs).not.toHaveProperty("label");
    });

    it("serializes daysOfWeek when updated", async () => {
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const selectChain = mockChain([makeAlarm()]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await updateAlarm("alarm-1", { daysOfWeek: [1, 3, 5] });

      const setArgs = (updateChain.set as jest.Mock).mock.calls[0]![0] as Record<string, unknown>;
      expect(setArgs.daysOfWeek).toBe("[1,3,5]");
    });
  });

  describe("toggleAlarm()", () => {
    it("toggles enabled from true to false", async () => {
      // First call: select to get current state
      const selectChain = mockChain([{ enabled: true }]);
      mockedDb.select.mockReturnValue(selectChain as never);

      // Second call: update
      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await toggleAlarm("alarm-1");

      expect(result).toBe(false);
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: false }),
      );
    });

    it("toggles enabled from false to true", async () => {
      const selectChain = mockChain([{ enabled: false }]);
      mockedDb.select.mockReturnValue(selectChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await toggleAlarm("alarm-1");

      expect(result).toBe(true);
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: true }),
      );
    });

    it("throws when alarm not found", async () => {
      const selectChain = mockChain([]);
      mockedDb.select.mockReturnValue(selectChain as never);

      await expect(toggleAlarm("nonexistent")).rejects.toThrow(
        "Alarm not found: nonexistent",
      );
    });
  });

  describe("deleteAlarm()", () => {
    it("hard deletes the alarm", async () => {
      const deleteChain = mockChain();
      mockedDb.delete.mockReturnValue(deleteChain as never);

      await deleteAlarm("alarm-1");

      expect(mockedDb.delete).toHaveBeenCalled();
      expect(deleteChain.where).toHaveBeenCalled();
    });
  });

  describe("getNextAlarm()", () => {
    it("returns null when no enabled alarms", async () => {
      // First select (enabled alarms) returns empty
      const chain = mockChain([]);
      chain.orderBy = jest.fn(() => Promise.resolve([]));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getNextAlarm();

      expect(result).toBeNull();
    });

    it("returns the first alarm when all alarms are past current time", async () => {
      const earlyAlarm = makeAlarm({ id: "a1", hour: 0, minute: 0 });
      const chain = mockChain([earlyAlarm]);
      chain.orderBy = jest.fn(() => Promise.resolve([earlyAlarm]));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getNextAlarm();

      // When no upcoming alarms today, returns the first one (tomorrow's earliest)
      expect(result).not.toBeNull();
      expect(result!.id).toBe("a1");
    });

    it("returns upcoming alarm that has not passed yet", async () => {
      // Create alarms at 23:00 and 23:59 -- should be upcoming unless test runs late
      const lateAlarm1 = makeAlarm({ id: "a1", hour: 23, minute: 58 });
      const lateAlarm2 = makeAlarm({ id: "a2", hour: 23, minute: 59 });
      const alarmList = [lateAlarm1, lateAlarm2];

      const chain = mockChain(alarmList);
      chain.orderBy = jest.fn(() => Promise.resolve(alarmList));
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getNextAlarm();

      expect(result).not.toBeNull();
    });
  });
});
