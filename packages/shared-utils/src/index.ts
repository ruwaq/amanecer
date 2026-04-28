export { ulid } from "./ulid";
export { withOpacity } from "./colors";

/**
 * Format minutes into human-readable duration
 * @example formatDuration(485) => "8h 5m"
 */
export function formatDuration(minutes: number): string {
  if (minutes < 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Format a time in 24h or 12h format
 */
export function formatTime(
  hour: number,
  minute: number,
  use24h = true,
): string {
  if (use24h) {
    return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
  }
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:${minute.toString().padStart(2, "0")} ${period}`;
}

/**
 * Calculate sleep score (0-100) from components
 */
export function calculateSleepScore(params: {
  durationMinutes: number;
  targetDurationMinutes: number;
  deepSleepPercent: number;
  remSleepPercent: number;
  wakePercent: number;
  efficiency: number;
}): number {
  const {
    durationMinutes,
    targetDurationMinutes,
    deepSleepPercent,
    remSleepPercent,
    efficiency,
  } = params;

  // Duration score (0-25): how close to target
  const durationRatio = Math.min(durationMinutes / targetDurationMinutes, 1.2);
  const durationScore = durationRatio > 1.1
    ? 25 - (durationRatio - 1.1) * 50
    : durationRatio * 25;

  // Deep sleep score (0-25): ideal 15-25%
  const deepScore =
    deepSleepPercent >= 15 && deepSleepPercent <= 25
      ? 25
      : deepSleepPercent < 15
        ? (deepSleepPercent / 15) * 25
        : Math.max(0, 25 - (deepSleepPercent - 25) * 2);

  // REM score (0-25): ideal 20-30%
  const remScore =
    remSleepPercent >= 20 && remSleepPercent <= 30
      ? 25
      : remSleepPercent < 20
        ? (remSleepPercent / 20) * 25
        : Math.max(0, 25 - (remSleepPercent - 30) * 2);

  // Efficiency score (0-25): penalize wake time
  const efficiencyScore = Math.max(0, efficiency * 25);

  return Math.round(
    Math.max(0, Math.min(100, durationScore + deepScore + remScore + efficiencyScore)),
  );
}

/**
 * Get time of day category based on hour
 */
export function getTimeOfDay(hour: number): "morning" | "afternoon" | "evening" | "night" {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

/**
 * Check if current time is within "night mode" window
 * Default: 8PM to 7AM (warm colors, no blue light)
 */
export function isNightMode(
  hour: number,
  nightStart = 20,
  nightEnd = 7,
): boolean {
  if (nightStart > nightEnd) {
    return hour >= nightStart || hour < nightEnd;
  }
  return hour >= nightStart && hour < nightEnd;
}

/**
 * Get optimal gratitude prompt category based on time of day
 */
export function getPromptCategory(
  hour: number,
): "morning" | "evening" | "general" {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 18 && hour < 24) return "evening";
  return "general";
}

/**
 * Safely parse a JSON string into an array, returning fallback on failure
 */
export function safeJsonArray<T>(json: string | null | undefined, fallback: T[] = []): T[] {
  if (!json) return fallback;
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Clamp a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Format a date as YYYY-MM-DD
 */
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const d = date.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
}
