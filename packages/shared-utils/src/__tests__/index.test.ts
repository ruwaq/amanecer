import {
  ulid,
  formatTime,
  formatDuration,
  calculateSleepScore,
  isNightMode,
  getTimeOfDay,
  toDateString,
  withOpacity,
  clamp,
} from "../index";

// ── ulid() ──────────────────────────────────────────

describe("ulid()", () => {
  it("returns a 26-character string", () => {
    expect(ulid()).toHaveLength(26);
  });

  it("returns uppercase Crockford Base32 characters only", () => {
    const id = ulid();
    expect(id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it("generates monotonically increasing values when called in sequence", () => {
    const a = ulid();
    const b = ulid();
    // The timestamp prefix (first 10 chars) should be >= previous
    expect(b >= a).toBe(true);
  });
});

// ── formatTime() ────────────────────────────────────

describe("formatTime()", () => {
  it("formats in 24h by default", () => {
    expect(formatTime(9, 5)).toBe("09:05");
    expect(formatTime(14, 30)).toBe("14:30");
  });

  it("formats midnight as 00:00 in 24h", () => {
    expect(formatTime(0, 0)).toBe("00:00");
  });

  it("formats 23:59 correctly", () => {
    expect(formatTime(23, 59)).toBe("23:59");
  });

  it("formats in 12h mode", () => {
    expect(formatTime(0, 0, false)).toBe("12:00 AM");
    expect(formatTime(12, 0, false)).toBe("12:00 PM");
    expect(formatTime(13, 45, false)).toBe("1:45 PM");
    expect(formatTime(23, 59, false)).toBe("11:59 PM");
  });

  it("formats morning hours in 12h mode", () => {
    expect(formatTime(6, 30, false)).toBe("6:30 AM");
    expect(formatTime(11, 59, false)).toBe("11:59 AM");
  });
});

// ── formatDuration() ────────────────────────────────

describe("formatDuration()", () => {
  it("formats minutes only when under an hour", () => {
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(1)).toBe("1m");
  });

  it("formats hours only when minutes are zero", () => {
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(120)).toBe("2h");
  });

  it("formats hours and minutes", () => {
    expect(formatDuration(485)).toBe("8h 5m");
    expect(formatDuration(90)).toBe("1h 30m");
  });

  it("returns 0m for zero", () => {
    expect(formatDuration(0)).toBe("0m");
  });

  it("returns 0m for negative values", () => {
    expect(formatDuration(-10)).toBe("0m");
  });
});

// ── calculateSleepScore() ───────────────────────────

describe("calculateSleepScore()", () => {
  const perfect = {
    durationMinutes: 480,
    targetDurationMinutes: 480,
    deepSleepPercent: 20,
    remSleepPercent: 25,
    wakePercent: 0,
    efficiency: 1,
  };

  it("returns 100 for perfect sleep", () => {
    expect(calculateSleepScore(perfect)).toBe(100);
  });

  it("returns a low score for poor sleep", () => {
    const bad = {
      durationMinutes: 180,
      targetDurationMinutes: 480,
      deepSleepPercent: 5,
      remSleepPercent: 5,
      wakePercent: 40,
      efficiency: 0.5,
    };
    const score = calculateSleepScore(bad);
    expect(score).toBeLessThan(50);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it("clamps score between 0 and 100", () => {
    const score = calculateSleepScore({
      durationMinutes: 0,
      targetDurationMinutes: 480,
      deepSleepPercent: 0,
      remSleepPercent: 0,
      wakePercent: 100,
      efficiency: 0,
    });
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("penalizes oversleeping beyond 110% of target", () => {
    const oversleep = {
      ...perfect,
      durationMinutes: 600, // 125% of 480
    };
    const score = calculateSleepScore(oversleep);
    expect(score).toBeLessThan(100);
  });
});

// ── isNightMode() ───────────────────────────────────

describe("isNightMode()", () => {
  it("returns true during default night window (20:00-7:00)", () => {
    expect(isNightMode(20)).toBe(true);
    expect(isNightMode(23)).toBe(true);
    expect(isNightMode(0)).toBe(true);
    expect(isNightMode(3)).toBe(true);
    expect(isNightMode(6)).toBe(true);
  });

  it("returns false during default day window", () => {
    expect(isNightMode(7)).toBe(false);
    expect(isNightMode(12)).toBe(false);
    expect(isNightMode(19)).toBe(false);
  });

  it("handles boundary at nightStart", () => {
    expect(isNightMode(20)).toBe(true);
    expect(isNightMode(19)).toBe(false);
  });

  it("handles boundary at nightEnd", () => {
    expect(isNightMode(7)).toBe(false);
    expect(isNightMode(6)).toBe(true);
  });

  it("handles custom non-wrapping window", () => {
    // nightStart < nightEnd means no wrap-around
    expect(isNightMode(10, 8, 18)).toBe(true);
    expect(isNightMode(7, 8, 18)).toBe(false);
    expect(isNightMode(19, 8, 18)).toBe(false);
  });
});

// ── getTimeOfDay() ──────────────────────────────────

describe("getTimeOfDay()", () => {
  it("returns morning for 5-11", () => {
    expect(getTimeOfDay(5)).toBe("morning");
    expect(getTimeOfDay(11)).toBe("morning");
  });

  it("returns afternoon for 12-16", () => {
    expect(getTimeOfDay(12)).toBe("afternoon");
    expect(getTimeOfDay(16)).toBe("afternoon");
  });

  it("returns evening for 17-20", () => {
    expect(getTimeOfDay(17)).toBe("evening");
    expect(getTimeOfDay(20)).toBe("evening");
  });

  it("returns night for 21-4", () => {
    expect(getTimeOfDay(21)).toBe("night");
    expect(getTimeOfDay(0)).toBe("night");
    expect(getTimeOfDay(4)).toBe("night");
  });

  it("handles exact boundaries", () => {
    expect(getTimeOfDay(5)).toBe("morning");
    expect(getTimeOfDay(12)).toBe("afternoon");
    expect(getTimeOfDay(17)).toBe("evening");
    expect(getTimeOfDay(21)).toBe("night");
  });
});

// ── toDateString() ──────────────────────────────────

describe("toDateString()", () => {
  it("formats date as YYYY-MM-DD", () => {
    expect(toDateString(new Date(2026, 0, 15))).toBe("2026-01-15");
    expect(toDateString(new Date(2026, 11, 31))).toBe("2026-12-31");
  });

  it("pads single-digit month and day", () => {
    expect(toDateString(new Date(2026, 2, 5))).toBe("2026-03-05");
  });
});

// ── withOpacity() ───────────────────────────────────

describe("withOpacity()", () => {
  it("converts 6-digit hex to rgba", () => {
    expect(withOpacity("#FF0000", 0.5)).toBe("rgba(255, 0, 0, 0.5)");
    expect(withOpacity("#000000", 1)).toBe("rgba(0, 0, 0, 1)");
    expect(withOpacity("#FFFFFF", 0)).toBe("rgba(255, 255, 255, 0)");
  });

  it("converts 3-digit hex to rgba", () => {
    expect(withOpacity("#F00", 0.5)).toBe("rgba(255, 0, 0, 0.5)");
    expect(withOpacity("#FFF", 1)).toBe("rgba(255, 255, 255, 1)");
  });

  it("handles hex without # prefix", () => {
    expect(withOpacity("FF8800", 0.8)).toBe("rgba(255, 136, 0, 0.8)");
  });
});

// ── clamp() ─────────────────────────────────────────

describe("clamp()", () => {
  it("returns value when within range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("returns min when value is below", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it("returns max when value is above", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("works when value equals min or max", () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});
