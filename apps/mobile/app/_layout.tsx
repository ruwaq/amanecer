import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import "react-native-reanimated";

import { DatabaseProvider } from "../shared/providers/DatabaseProvider";
import { ThemeProvider } from "../shared/theme/ThemeProvider";
import { useThemeStore } from "../shared/stores/themeStore";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

SplashScreen.preventAutoHideAsync();

function RootLayoutInner() {
  const colorScheme = useColorScheme();
  const themeMode = useThemeStore((s) => s.mode);
  const isDark = themeMode === "auto" ? colorScheme === "dark" : themeMode === "dark";

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="(modals)/alarm-dismiss"
          options={{ presentation: "fullScreenModal", animation: "fade" }}
        />
        <Stack.Screen
          name="(modals)/quick-gratitude"
          options={{ presentation: "formSheet" }}
        />
        <Stack.Screen
          name="(modals)/ai-coach"
          options={{ presentation: "modal" }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // System fonts are used; hide splash immediately
    SplashScreen.hideAsync();
  }, []);

  return (
    <DatabaseProvider>
      <ThemeProvider>
        <RootLayoutInner />
      </ThemeProvider>
    </DatabaseProvider>
  );
}
