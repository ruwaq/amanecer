import "../shared/i18n";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { LogBox, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";

// Suppress known dev-only warnings (these don't affect production)
LogBox.ignoreLogs([
  "expo-notifications",
  "Sending `onAnimatedValueUpdate`",
  "Non-serializable values were found in the navigation state",
]);

import { AppLock } from "../shared/components/AppLock";
import { DatabaseProvider } from "../shared/providers/DatabaseProvider";
import { NotificationProvider } from "../shared/providers/NotificationProvider";
import { ThemeProvider } from "../shared/theme/ThemeProvider";
import { useThemeStore } from "../shared/stores/themeStore";
import { Preferences } from "../shared/services/storage";
import { errorTrackingService, SentryWrap } from "../shared/services/errorTrackingService";
import { analyticsService } from "../shared/services/analyticsService";

// Global unhandled error handler (React Native's ErrorUtils)
if (!__DEV__) {
  const eu = (globalThis as unknown as Record<string, unknown>).ErrorUtils as
    | { getGlobalHandler: () => ((e: unknown, f?: boolean) => void) | undefined; setGlobalHandler: (h: (e: unknown, f?: boolean) => void) => void }
    | undefined;
  if (eu) {
    const originalHandler = eu.getGlobalHandler();
    eu.setGlobalHandler((error: unknown, isFatal?: boolean) => {
      errorTrackingService.captureException(error, {
        tags: { fatal: String(isFatal ?? false) },
      });
      originalHandler?.(error, isFatal);
    });
  }
}

const gestureRootStyle = { flex: 1 } as const;

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen is not available (e.g. during hot reload)
});

function useOnboardingRedirect() {
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const isOnboardingComplete = Preferences.getOnboardingComplete();
    const inOnboarding = segments[0] === "(onboarding)";

    if (!isOnboardingComplete && !inOnboarding) {
      router.replace("/(onboarding)/welcome");
    } else if (isOnboardingComplete && inOnboarding) {
      router.replace("/(tabs)");
    }
  }, [segments, router]);
}

function RootLayoutInner() {
  const colorScheme = useColorScheme();
  const themeMode = useThemeStore((s) => s.mode);
  const isDark = themeMode === "auto" ? colorScheme === "dark" : themeMode === "dark";

  useOnboardingRedirect();

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="alarm" />
        <Stack.Screen name="sleep" />
        <Stack.Screen name="gratitude" />
        <Stack.Screen name="affirmation" />
        <Stack.Screen name="habit" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="breathing" />
        <Stack.Screen
          name="(modals)/alarm-dismiss"
          options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }}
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

function RootLayout() {
  useEffect(() => {
    errorTrackingService.initErrorTracking();
    analyticsService.initAnalytics();
    // System fonts are used; hide splash immediately
    SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView style={gestureRootStyle}>
      <DatabaseProvider>
        <ThemeProvider>
          <NotificationProvider>
            <AppLock>
              <RootLayoutInner />
            </AppLock>
          </NotificationProvider>
        </ThemeProvider>
      </DatabaseProvider>
    </GestureHandlerRootView>
  );
}

export default SentryWrap(RootLayout);
