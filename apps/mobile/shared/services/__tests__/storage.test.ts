import { mmkv, mmkvStorage, Preferences } from "../storage";

beforeEach(() => {
  // Clear all stored data between tests
  mmkv.clearAll();
});

describe("storage", () => {
  describe("mmkv instance", () => {
    it("stores and retrieves strings", () => {
      mmkv.set("test-key", "hello");
      expect(mmkv.getString("test-key")).toBe("hello");
    });

    it("stores and retrieves booleans", () => {
      mmkv.set("bool-key", true);
      expect(mmkv.getBoolean("bool-key")).toBe(true);

      mmkv.set("bool-key", false);
      expect(mmkv.getBoolean("bool-key")).toBe(false);
    });

    it("stores and retrieves numbers", () => {
      mmkv.set("num-key", 42);
      expect(mmkv.getNumber("num-key")).toBe(42);
    });

    it("returns undefined for missing keys", () => {
      expect(mmkv.getString("nonexistent")).toBeUndefined();
      expect(mmkv.getBoolean("nonexistent")).toBeUndefined();
      expect(mmkv.getNumber("nonexistent")).toBeUndefined();
    });

    it("deletes keys with remove()", () => {
      mmkv.set("to-delete", "value");
      expect(mmkv.getString("to-delete")).toBe("value");

      mmkv.remove("to-delete");
      expect(mmkv.getString("to-delete")).toBeUndefined();
    });

    it("checks key existence with contains()", () => {
      expect(mmkv.contains("key")).toBe(false);
      mmkv.set("key", "val");
      expect(mmkv.contains("key")).toBe(true);
    });

    it("lists all keys with getAllKeys()", () => {
      mmkv.set("a", "1");
      mmkv.set("b", "2");
      const keys = mmkv.getAllKeys();
      expect(keys).toContain("a");
      expect(keys).toContain("b");
    });

    it("clears all data", () => {
      mmkv.set("k1", "v1");
      mmkv.set("k2", "v2");
      mmkv.clearAll();
      expect(mmkv.getAllKeys()).toHaveLength(0);
    });
  });

  describe("mmkvStorage (Zustand adapter)", () => {
    it("getItem returns string or null", () => {
      expect(mmkvStorage.getItem("empty")).toBeNull();

      mmkv.set("zustand-key", '{"count":1}');
      expect(mmkvStorage.getItem("zustand-key")).toBe('{"count":1}');
    });

    it("setItem stores string values", () => {
      mmkvStorage.setItem("zustand-state", '{"theme":"dark"}');
      expect(mmkv.getString("zustand-state")).toBe('{"theme":"dark"}');
    });

    it("removeItem deletes the key", () => {
      mmkvStorage.setItem("to-remove", "data");
      mmkvStorage.removeItem("to-remove");
      expect(mmkvStorage.getItem("to-remove")).toBeNull();
    });
  });

  describe("Preferences", () => {
    describe("onboarding", () => {
      it("defaults to false", () => {
        expect(Preferences.getOnboardingComplete()).toBe(false);
      });

      it("stores and retrieves value", () => {
        Preferences.setOnboardingComplete(true);
        expect(Preferences.getOnboardingComplete()).toBe(true);
      });
    });

    describe("themeMode", () => {
      it("defaults to 'auto'", () => {
        expect(Preferences.getThemeMode()).toBe("auto");
      });

      it("stores and retrieves light/dark/auto", () => {
        Preferences.setThemeMode("dark");
        expect(Preferences.getThemeMode()).toBe("dark");

        Preferences.setThemeMode("light");
        expect(Preferences.getThemeMode()).toBe("light");

        Preferences.setThemeMode("auto");
        expect(Preferences.getThemeMode()).toBe("auto");
      });
    });

    describe("chronotype", () => {
      it("defaults to 'intermediate'", () => {
        expect(Preferences.getChronotype()).toBe("intermediate");
      });

      it("stores and retrieves value", () => {
        Preferences.setChronotype("early_bird");
        expect(Preferences.getChronotype()).toBe("early_bird");
      });
    });

    describe("goalSleepHours", () => {
      it("defaults to 8", () => {
        expect(Preferences.getGoalSleepHours()).toBe(8);
      });

      it("stores and retrieves value", () => {
        Preferences.setGoalSleepHours(7);
        expect(Preferences.getGoalSleepHours()).toBe(7);
      });
    });

    describe("lastSeedVersion", () => {
      it("defaults to 0", () => {
        expect(Preferences.getLastSeedVersion()).toBe(0);
      });

      it("stores and retrieves value", () => {
        Preferences.setLastSeedVersion(3);
        expect(Preferences.getLastSeedVersion()).toBe(3);
      });
    });

    describe("goals", () => {
      it("defaults to empty array", () => {
        expect(Preferences.getGoals()).toEqual([]);
      });

      it("stores and retrieves goals array", () => {
        Preferences.setGoals(["sleep", "gratitude", "meditation"]);
        expect(Preferences.getGoals()).toEqual(["sleep", "gratitude", "meditation"]);
      });
    });

    describe("language", () => {
      it("defaults to null", () => {
        expect(Preferences.getLanguage()).toBeNull();
      });

      it("stores and retrieves value", () => {
        Preferences.setLanguage("es");
        expect(Preferences.getLanguage()).toBe("es");
      });
    });

    describe("notificationsEnabled", () => {
      it("defaults to true", () => {
        expect(Preferences.getNotificationsEnabled()).toBe(true);
      });

      it("stores and retrieves value", () => {
        Preferences.setNotificationsEnabled(false);
        expect(Preferences.getNotificationsEnabled()).toBe(false);
      });
    });

    describe("aiCoachEnabled", () => {
      it("defaults to true", () => {
        expect(Preferences.getAiCoachEnabled()).toBe(true);
      });

      it("stores and retrieves value", () => {
        Preferences.setAiCoachEnabled(false);
        expect(Preferences.getAiCoachEnabled()).toBe(false);
      });
    });

    describe("bedtimeReminder", () => {
      it("defaults to '22:30'", () => {
        expect(Preferences.getBedtimeReminder()).toBe("22:30");
      });

      it("stores and retrieves value", () => {
        Preferences.setBedtimeReminder("23:00");
        expect(Preferences.getBedtimeReminder()).toBe("23:00");
      });
    });

    describe("morningAffirmationDelay", () => {
      it("defaults to '15min'", () => {
        expect(Preferences.getMorningAffirmationDelay()).toBe("15min");
      });

      it("stores and retrieves value", () => {
        Preferences.setMorningAffirmationDelay("30min");
        expect(Preferences.getMorningAffirmationDelay()).toBe("30min");
      });
    });

    describe("gratitudeDays", () => {
      it("defaults to 'tue_thu_sat'", () => {
        expect(Preferences.getGratitudeDays()).toBe("tue_thu_sat");
      });

      it("stores and retrieves value", () => {
        Preferences.setGratitudeDays("mon_wed_fri");
        expect(Preferences.getGratitudeDays()).toBe("mon_wed_fri");
      });
    });
  });
});
