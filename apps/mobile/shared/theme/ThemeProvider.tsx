import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";

import { darkTheme, lightTheme, nightTheme, type Theme } from "@amanecer/ui";
import { isNightMode } from "@amanecer/shared-utils";

import { useThemeStore } from "../stores/themeStore";

// ── Theme Context ──────────────────────────────────
const ThemeContext = createContext<Theme>(lightTheme);

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

// ── Theme Provider ─────────────────────────────────
export function ThemeProvider({ children }: { children: ReactNode }) {
  const colorScheme = useColorScheme();
  const mode = useThemeStore((s) => s.mode);
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());

  // Re-evaluate night mode every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const isDark = mode === "auto" ? colorScheme === "dark" : mode === "dark";
  const isNight = isNightMode(currentHour);

  // Night theme is extra-warm dark theme for bedtime
  const theme = isDark && isNight ? nightTheme : isDark ? darkTheme : lightTheme;

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
