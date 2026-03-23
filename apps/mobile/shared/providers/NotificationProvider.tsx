import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";

import { notificationService } from "../services/notificationService";
import { useSleepStore } from "../../features/sleep/stores/sleepStore";

// ── Foreground notification handler ────────────────
try {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      const tag = data?.tag;

      // Alarm trigger notifications: suppress banner, we navigate to ring screen
      if (tag === "alarm" || tag === "alarm-trigger") {
        return {
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }

      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
} catch {
  // Notifications not available in this environment
}

// ── Provider component ─────────────────────────────

export function NotificationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const responseSubscription = useRef<Notifications.EventSubscription | null>(null);
  const foregroundSubscription = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    try {
      notificationService.setupChannels();

      // Listen for notifications received while app is in foreground
      foregroundSubscription.current =
        Notifications.addNotificationReceivedListener((notification) => {
          try {
            const data = notification.request.content.data as
              | Record<string, unknown>
              | undefined;

            if (data?.tag === "alarm-trigger") {
              const alarmId = data.alarmId as string | undefined;
              const captchaType = data.captchaType as string | undefined;

              if (alarmId) {
                // Set ringing state in store
                useSleepStore.getState().startRinging(alarmId);

                // Navigate to the ring screen
                // Expo Router's typed routes don't cover dynamic params well,
                // so the `as never` cast is required to satisfy the overloaded push() signature.
                router.push({
                  pathname: "/alarm/ring",
                  params: {
                    alarmId,
                    captchaType: captchaType ?? "affirmation_write",
                  },
                } as never);
              }
            }
          } catch {
            // Silent failure — don't crash the app
          }
        });

      // Listen for notification taps (app was in background/killed)
      responseSubscription.current =
        Notifications.addNotificationResponseReceivedListener((response) => {
          try {
            const data = response.notification.request.content.data as
              | Record<string, unknown>
              | undefined;

            if (data?.tag === "alarm-trigger") {
              const alarmId = data.alarmId as string | undefined;
              const captchaType = data.captchaType as string | undefined;

              if (alarmId) {
                useSleepStore.getState().startRinging(alarmId);

                // Expo Router's typed routes don't cover dynamic params well,
                // so the `as never` cast is required to satisfy the overloaded push() signature.
                router.push({
                  pathname: "/alarm/ring",
                  params: {
                    alarmId,
                    captchaType: captchaType ?? "affirmation_write",
                  },
                } as never);
                return;
              }
            }

            // Default: navigate to the screen specified in data
            const screen = data?.screen;
            if (typeof screen === "string" && screen.length > 0) {
              // Dynamic screen path from notification data — cast needed since route is unknown at compile time.
              router.push(screen as never);
            }
          } catch {
            // Silent failure — navigation error shouldn't crash
          }
        });
    } catch {
      // Notifications not configured — skip silently in development
    }

    return () => {
      if (responseSubscription.current) {
        responseSubscription.current.remove();
      }
      if (foregroundSubscription.current) {
        foregroundSubscription.current.remove();
      }
    };
  }, [router]);

  return <>{children}</>;
}
