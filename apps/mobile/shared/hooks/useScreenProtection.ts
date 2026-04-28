import { useEffect } from "react";
import { Platform } from "react-native";

/**
 * Prevents screenshots and screen recording on sensitive screens.
 * Requires expo-screen-capture to be installed. No-op if not available.
 *
 * Usage: Call `useScreenProtection()` in any component with sensitive data.
 */
export function useScreenProtection() {
  useEffect(() => {
    if (Platform.OS === "web") return;

    let cleanup: (() => void) | undefined;

    // Use require with try/catch for optional dependency
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ScreenCapture = require("expo-screen-capture") as {
        preventScreenCaptureAsync: () => Promise<void>;
        allowScreenCaptureAsync: () => Promise<void>;
      };
      void ScreenCapture.preventScreenCaptureAsync();
      cleanup = () => {
        void ScreenCapture.allowScreenCaptureAsync();
      };
    } catch {
      // expo-screen-capture not installed — skip silently
    }

    return () => {
      cleanup?.();
    };
  }, []);
}
