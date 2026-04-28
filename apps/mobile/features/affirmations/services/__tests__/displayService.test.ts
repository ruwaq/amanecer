// Mock MMKV storage before importing the service
jest.mock("../../../../shared/services/storage", () => {
  const store = new Map<string, string>();
  return {
    mmkv: {
      getString: jest.fn((key: string) => store.get(key) ?? undefined),
      set: jest.fn((key: string, value: string) => store.set(key, value)),
      remove: jest.fn((key: string) => store.delete(key)),
      _store: store, // exposed for test manipulation
    },
  };
});

import { mmkv } from "../../../../shared/services/storage";
import {
  getSurfaceSettings,
  updateSurfaceSettings,
  updateWidgetData,
  syncAffirmationToSurfaces,
} from "../displayService";

const mockedMmkv = mmkv as jest.Mocked<typeof mmkv> & { _store: Map<string, string> };

beforeEach(() => {
  jest.clearAllMocks();
  mockedMmkv._store.clear();
});

describe("displayService", () => {
  describe("getSurfaceSettings()", () => {
    it("returns default settings when nothing is saved", () => {
      const settings = getSurfaceSettings();

      expect(settings).toEqual({
        wallpaper: true,
        notification: true,
        alarm: true,
        widget: false,
        aod: false,
        lockScreen: false,
      });
    });

    it("merges saved partial settings with defaults", () => {
      mockedMmkv._store.set(
        "surface-settings",
        JSON.stringify({ widget: true, aod: true }),
      );

      const settings = getSurfaceSettings();

      expect(settings.widget).toBe(true);
      expect(settings.aod).toBe(true);
      // Defaults preserved
      expect(settings.wallpaper).toBe(true);
      expect(settings.notification).toBe(true);
      expect(settings.alarm).toBe(true);
      expect(settings.lockScreen).toBe(false);
    });

    it("returns defaults when stored JSON is corrupted", () => {
      mockedMmkv._store.set("surface-settings", "{not valid json!!}");

      const settings = getSurfaceSettings();

      expect(settings).toEqual({
        wallpaper: true,
        notification: true,
        alarm: true,
        widget: false,
        aod: false,
        lockScreen: false,
      });
    });

    it("returns a new object each time (no shared references)", () => {
      const a = getSurfaceSettings();
      const b = getSurfaceSettings();

      expect(a).toEqual(b);
      expect(a).not.toBe(b);
    });
  });

  describe("updateSurfaceSettings()", () => {
    it("merges partial update with current settings", () => {
      updateSurfaceSettings({ widget: true });

      const saved = JSON.parse(
        mockedMmkv._store.get("surface-settings")!,
      );
      expect(saved.widget).toBe(true);
      // Other defaults should be preserved
      expect(saved.wallpaper).toBe(true);
      expect(saved.alarm).toBe(true);
    });

    it("overwrites previously saved values", () => {
      updateSurfaceSettings({ aod: true });
      updateSurfaceSettings({ aod: false, lockScreen: true });

      const saved = JSON.parse(
        mockedMmkv._store.get("surface-settings")!,
      );
      expect(saved.aod).toBe(false);
      expect(saved.lockScreen).toBe(true);
    });

    it("calls mmkv.set with serialized JSON", () => {
      updateSurfaceSettings({ notification: false });

      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "surface-settings",
        expect.any(String),
      );
    });
  });

  describe("syncAffirmationToSurfaces()", () => {
    it("updates only widget data when widget is enabled", () => {
      mockedMmkv._store.set(
        "surface-settings",
        JSON.stringify({ widget: true, aod: false, lockScreen: false }),
      );

      syncAffirmationToSurfaces("Be present", "Mindfulness", "#F59E0B");

      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_text",
        "Be present",
      );
      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_category",
        "Mindfulness",
      );
      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_color",
        "#F59E0B",
      );
      // AOD and lockscreen should NOT be updated
      expect(mockedMmkv.set).not.toHaveBeenCalledWith(
        "aod_affirmation_text",
        expect.any(String),
      );
      expect(mockedMmkv.set).not.toHaveBeenCalledWith(
        "lockscreen_affirmation_text",
        expect.any(String),
      );
    });

    it("updates all surfaces when all are enabled", () => {
      mockedMmkv._store.set(
        "surface-settings",
        JSON.stringify({ widget: true, aod: true, lockScreen: true }),
      );

      syncAffirmationToSurfaces("Stay calm", "Peace", "#10B981");

      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_text",
        "Stay calm",
      );
      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "aod_affirmation_text",
        "Stay calm",
      );
      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "lockscreen_affirmation_text",
        "Stay calm",
      );
    });

    it("updates nothing when all surfaces are disabled", () => {
      mockedMmkv._store.set(
        "surface-settings",
        JSON.stringify({ widget: false, aod: false, lockScreen: false }),
      );

      syncAffirmationToSurfaces("Grow daily", "Growth", "#8B5CF6");

      // Only the getString call for reading settings, no surface data writes
      expect(mockedMmkv.set).not.toHaveBeenCalled();
    });
  });

  describe("updateWidgetData()", () => {
    it("sets all three widget MMKV keys", () => {
      updateWidgetData("I am enough", "Self-love", "#EC4899");

      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_text",
        "I am enough",
      );
      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_category",
        "Self-love",
      );
      expect(mockedMmkv.set).toHaveBeenCalledWith(
        "widget_affirmation_color",
        "#EC4899",
      );
    });

    it("overwrites previous widget data", () => {
      updateWidgetData("First", "Cat1", "#000");
      updateWidgetData("Second", "Cat2", "#FFF");

      // Last call for each key should have the new values
      const textCalls = (mockedMmkv.set as jest.Mock).mock.calls.filter(
        (c: string[]) => c[0] === "widget_affirmation_text",
      );
      expect(textCalls[textCalls.length - 1]![1]).toBe("Second");
    });
  });
});
