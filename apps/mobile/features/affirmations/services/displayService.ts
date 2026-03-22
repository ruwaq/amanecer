import { mmkv } from "../../../shared/services/storage";

// ── Types ─────────────────────────────────────────

export type SurfaceSettings = {
  wallpaper: boolean;
  notification: boolean;
  alarm: boolean;
  widget: boolean;
  aod: boolean;
  lockScreen: boolean;
};

const DEFAULT_SETTINGS: SurfaceSettings = {
  wallpaper: true,
  notification: true,
  alarm: true,
  widget: false,
  aod: false,
  lockScreen: false,
};

const SETTINGS_KEY = "surface-settings";
const WIDGET_TEXT_KEY = "widget_affirmation_text";
const WIDGET_CATEGORY_KEY = "widget_affirmation_category";
const WIDGET_COLOR_KEY = "widget_affirmation_color";
const AOD_TEXT_KEY = "aod_affirmation_text";
const LOCKSCREEN_TEXT_KEY = "lockscreen_affirmation_text";

// ── Settings Management ───────────────────────────

/** Get current surface settings. */
export function getSurfaceSettings(): SurfaceSettings {
  const raw = mmkv.getString(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SurfaceSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Update surface settings (partial merge). */
export function updateSurfaceSettings(
  settings: Partial<SurfaceSettings>,
): void {
  const current = getSurfaceSettings();
  const merged = { ...current, ...settings };
  mmkv.set(SETTINGS_KEY, JSON.stringify(merged));
}

// ── Data for Native Modules ───────────────────────

/**
 * Write widget affirmation data to MMKV.
 * Native modules (Jetpack Glance) read these keys directly.
 */
export function updateWidgetData(
  affirmation: string,
  category: string,
  color: string,
): void {
  mmkv.set(WIDGET_TEXT_KEY, affirmation);
  mmkv.set(WIDGET_CATEGORY_KEY, category);
  mmkv.set(WIDGET_COLOR_KEY, color);
}

/**
 * Write AOD affirmation data to MMKV.
 * Native AOD overlay service reads this key.
 */
export function updateAodData(affirmation: string): void {
  mmkv.set(AOD_TEXT_KEY, affirmation);
}

/**
 * Write lock screen affirmation data to MMKV.
 * Native lock screen module reads this key.
 */
export function updateLockScreenData(affirmation: string): void {
  mmkv.set(LOCKSCREEN_TEXT_KEY, affirmation);
}

/**
 * Update all enabled surfaces with the current affirmation.
 * Call this whenever the active affirmation changes.
 */
export function syncAffirmationToSurfaces(
  affirmation: string,
  category: string,
  color: string,
): void {
  const settings = getSurfaceSettings();

  if (settings.widget) {
    updateWidgetData(affirmation, category, color);
  }
  if (settings.aod) {
    updateAodData(affirmation);
  }
  if (settings.lockScreen) {
    updateLockScreenData(affirmation);
  }
}
