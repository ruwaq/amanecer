import * as Calendar from "expo-calendar";

import { syncAlarmToCalendar, removeAlarmFromCalendar } from "../calendarService";

const mockedCalendar = Calendar as jest.Mocked<typeof Calendar>;

function makeAlarm(overrides: Record<string, unknown> = {}) {
  return {
    id: "alarm-1",
    userId: "local",
    hour: 7,
    minute: 30,
    enabled: true,
    label: "Morning",
    daysOfWeek: [1, 2, 3, 4, 5],
    soundUri: null,
    vibrate: true,
    captchaType: "swipe" as const,
    smartWakeWindow: 30,
    gradualVolume: true,
    gradualVolumeMinutes: 2,
    snoozeDuration: 9,
    maxSnoozes: 3,
    nextTriggerAt: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  // Default mocks: permission granted, no existing calendars
  mockedCalendar.requestCalendarPermissionsAsync.mockResolvedValue({
    status: "granted",
  } as never);
  mockedCalendar.getCalendarsAsync.mockResolvedValue([]);
  mockedCalendar.createCalendarAsync.mockResolvedValue("mock-calendar-id");
  mockedCalendar.createEventAsync.mockResolvedValue("mock-event-id");
  mockedCalendar.getEventsAsync.mockResolvedValue([]);
  mockedCalendar.deleteEventAsync.mockResolvedValue(undefined as never);
});

describe("calendarService", () => {
  describe("syncAlarmToCalendar()", () => {
    it("creates a calendar event for an enabled alarm", async () => {
      const alarm = makeAlarm();

      await syncAlarmToCalendar(alarm as never);

      expect(mockedCalendar.requestCalendarPermissionsAsync).toHaveBeenCalled();
      expect(mockedCalendar.createCalendarAsync).toHaveBeenCalled();
      expect(mockedCalendar.createEventAsync).toHaveBeenCalledWith(
        "mock-calendar-id",
        expect.objectContaining({
          title: expect.stringContaining("Morning"),
        }),
      );
    });

    it("uses existing Amanecer calendar if found", async () => {
      mockedCalendar.getCalendarsAsync.mockResolvedValue([
        { id: "existing-cal", title: "Amanecer" },
      ] as never);

      await syncAlarmToCalendar(makeAlarm() as never);

      // Should NOT create a new calendar
      expect(mockedCalendar.createCalendarAsync).not.toHaveBeenCalled();
      expect(mockedCalendar.createEventAsync).toHaveBeenCalledWith(
        "existing-cal",
        expect.any(Object),
      );
    });

    it("removes events and does not create when alarm is disabled", async () => {
      const alarm = makeAlarm({ enabled: false });

      // Mock getEventsAsync to return an event to delete
      mockedCalendar.getEventsAsync.mockResolvedValue([
        { id: "event-1", notes: `Alarm ID: ${alarm.id}` },
      ] as never);

      await syncAlarmToCalendar(alarm as never);

      // Should call removeAlarmFromCalendar instead of creating
      expect(mockedCalendar.createEventAsync).not.toHaveBeenCalled();
      expect(mockedCalendar.deleteEventAsync).toHaveBeenCalledWith("event-1");
    });

    it("handles permission denied gracefully (no throw)", async () => {
      mockedCalendar.requestCalendarPermissionsAsync.mockResolvedValue({
        status: "denied",
      } as never);

      // Should not throw
      await expect(
        syncAlarmToCalendar(makeAlarm() as never),
      ).resolves.toBeUndefined();

      expect(mockedCalendar.createEventAsync).not.toHaveBeenCalled();
    });

    it("handles errors silently", async () => {
      mockedCalendar.createCalendarAsync.mockRejectedValue(
        new Error("Calendar API error"),
      );

      // Should not throw — silently fails
      await expect(
        syncAlarmToCalendar(makeAlarm() as never),
      ).resolves.toBeUndefined();
    });

    it("sets event with alarm label and formatted time", async () => {
      const alarm = makeAlarm({ label: "Gym workout", hour: 5, minute: 0 });

      await syncAlarmToCalendar(alarm as never);

      expect(mockedCalendar.createEventAsync).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          title: "Gym workout (05:00)",
        }),
      );
    });

    it("uses default label when alarm has no label", async () => {
      const alarm = makeAlarm({ label: "" });

      await syncAlarmToCalendar(alarm as never);

      expect(mockedCalendar.createEventAsync).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          title: expect.stringContaining("Alarma Amanecer"),
        }),
      );
    });

    it("includes alarm ID in event notes", async () => {
      await syncAlarmToCalendar(makeAlarm() as never);

      expect(mockedCalendar.createEventAsync).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          notes: "Alarm ID: alarm-1",
        }),
      );
    });
  });

  describe("removeAlarmFromCalendar()", () => {
    it("removes events matching the alarm ID", async () => {
      mockedCalendar.getEventsAsync.mockResolvedValue([
        { id: "evt-1", notes: "Alarm ID: alarm-1" },
        { id: "evt-2", notes: "Alarm ID: alarm-2" },
        { id: "evt-3", notes: "Alarm ID: alarm-1" },
      ] as never);

      await removeAlarmFromCalendar("alarm-1");

      expect(mockedCalendar.deleteEventAsync).toHaveBeenCalledTimes(2);
      expect(mockedCalendar.deleteEventAsync).toHaveBeenCalledWith("evt-1");
      expect(mockedCalendar.deleteEventAsync).toHaveBeenCalledWith("evt-3");
    });

    it("does nothing when no matching events found", async () => {
      mockedCalendar.getEventsAsync.mockResolvedValue([
        { id: "evt-1", notes: "Alarm ID: other-alarm" },
      ] as never);

      await removeAlarmFromCalendar("alarm-1");

      expect(mockedCalendar.deleteEventAsync).not.toHaveBeenCalled();
    });

    it("handles errors silently", async () => {
      mockedCalendar.requestCalendarPermissionsAsync.mockRejectedValue(
        new Error("Permission error"),
      );

      await expect(
        removeAlarmFromCalendar("alarm-1"),
      ).resolves.toBeUndefined();
    });
  });
});
