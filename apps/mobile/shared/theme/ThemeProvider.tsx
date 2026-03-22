import { createContext, useContext, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { create } from "zustand";

import { darkTheme, lightTheme, nightTheme, type Theme } from "@amanecer/ui";
import { isNightMode } from "@amanecer/shared-utils";

// ── Theme Store (persisted via MMKV later) ─────────
type ThemeMode = "light" | "dark" | "auto";

type ThemeState = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

export const useThemeStore = create<ThemeState>((set) => ({
  mode: "auto",
  setMode: (mode) => set({ mode }),
}));

// ── Theme Context ──────────────────────────────────
const ThemeContext = createContext<Theme>(lightTheme);

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

// ── Theme Provider ─────────────────────────────────
export function ThemeProvider({ children }: { children: ReactNode }) {
  const colorScheme = useColorScheme();
  const mode = useThemeStore((s) => s.mode);

  const isDark = mode === "auto" ? colorScheme === "dark" : mode === "dark";
  const currentHour = new Date().getHours();
  const isNight = isNightMode(currentHour);

  // Night theme is extra-warm dark theme for bedtime
  const theme = isDark && isNight ? nightTheme : isDark ? darkTheme : lightTheme;

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
