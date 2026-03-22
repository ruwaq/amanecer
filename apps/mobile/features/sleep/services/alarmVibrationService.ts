import { Vibration, Platform } from "react-native";

// ── Pre-defined vibration patterns ───────────────────
// Pattern format: [pause, vibrate, pause, vibrate, ...]
// Android uses these directly. iOS only supports on/off.
const VIBRATION_PATTERNS = {
  gentle: [0, 200, 800, 200, 800, 200, 1600],
  medium: [0, 400, 500, 400, 500, 400, 800],
  strong: [0, 600, 300, 600, 300, 600, 300],
} as const;

export type VibrationPattern = keyof typeof VIBRATION_PATTERNS;

// ── Internal state ───────────────────────────────────
let isVibrating = false;
let vibrationTimer: ReturnType<typeof setTimeout> | null = null;

// ── Public API ───────────────────────────────────────

/**
 * Start alarm vibration in a repeating loop.
 * On Android, uses the pattern array with repeat.
 * On iOS, uses a simple recurring vibration.
 */
function startAlarmVibration(pattern: VibrationPattern = "medium"): void {
  if (isVibrating) return;
  isVibrating = true;

  const patternArray: readonly number[] =
    pattern in VIBRATION_PATTERNS
      ? VIBRATION_PATTERNS[pattern as VibrationPattern]
      : VIBRATION_PATTERNS.medium;

  const mutablePattern = [...patternArray];

  if (Platform.OS === "android") {
    // Android supports repeating patterns natively (repeat from index 0)
    Vibration.vibrate(mutablePattern, true);
  } else {
    // iOS: loop manually since Vibration.vibrate with repeat is limited
    const patternDuration = mutablePattern.reduce((sum, ms) => sum + ms, 0);
    const vibrateOnce = () => {
      if (!isVibrating) return;
      Vibration.vibrate(mutablePattern);
      vibrationTimer = setTimeout(vibrateOnce, patternDuration);
    };
    vibrateOnce();
  }
}

/**
 * Stop alarm vibration immediately.
 */
function stopAlarmVibration(): void {
  isVibrating = false;

  if (vibrationTimer) {
    clearTimeout(vibrationTimer);
    vibrationTimer = null;
  }

  Vibration.cancel();
}

export const alarmVibrationService = {
  startAlarmVibration,
  stopAlarmVibration,
};
