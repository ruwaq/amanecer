import { getLocales } from "expo-localization";
import type { LanguageDetectorModule } from "i18next";

import { Preferences } from "../services/storage";

/**
 * Detects user language from:
 * 1. Cached preference in MMKV
 * 2. Device locale via expo-localization
 * Falls back to "es" (Spanish)
 */
const languageDetector: LanguageDetectorModule = {
  type: "languageDetector",
  init: () => {
    // No initialization needed
  },
  detect: (): string => {
    // Check cached preference first
    const cached = Preferences.getLanguage();
    if (cached) return cached;

    // Detect from device locale
    const locales = getLocales();
    const deviceLang = locales[0]?.languageCode ?? "es";

    // Only support es and en; default to es
    if (deviceLang === "en") return "en";
    return "es";
  },
  cacheUserLanguage: (lng: string) => {
    Preferences.setLanguage(lng);
  },
};

export default languageDetector;
