import "intl-pluralrules";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import * as es from "./locales/es";
import * as en from "./locales/en";
import languageDetector from "./languageDetector";

const resources = {
  es: {
    breathing: es.breathing,
    common: es.common,
    home: es.home,
    sleep: es.sleep,
    affirmations: es.affirmations,
    gratitude: es.gratitude,
    profile: es.profile,
    onboarding: es.onboarding,
    dismiss: es.dismiss,
  },
  en: {
    breathing: en.breathing,
    common: en.common,
    home: en.home,
    sleep: en.sleep,
    affirmations: en.affirmations,
    gratitude: en.gratitude,
    profile: en.profile,
    onboarding: en.onboarding,
    dismiss: en.dismiss,
  },
} as const;

void i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources,
    defaultNS: "common",
    fallbackLng: "es",
    interpolation: {
      escapeValue: false, // React already escapes
    },
    compatibilityJSON: "v4",
  });

export default i18n;
