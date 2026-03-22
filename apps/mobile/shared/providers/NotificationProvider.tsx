import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";

import { notificationService } from "../services/notificationService";

// ── Foreground notification handler ────────────────
// Show alerts for all channels except alarm (alarm uses full-screen intent).

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const data = notification.request.content.data as
      | Record<string, unknown>
      | undefined;
    const tag = data?.tag;

    // Alarm notifications handled by native full-screen intent
    if (tag === "alarm") {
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

// ── Provider component ─────────────────────────────

export function NotificationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const responseSubscription = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    // Setup Android notification channels
    notificationService.setupChannels();

    // Setup response handler for notification taps
    responseSubscription.current = notificationService.setupResponseHandler({
      push: (href: string) => router.push(href as never),
    });

    return () => {
      if (responseSubscription.current) {
        responseSubscription.current.remove();
      }
    };
  }, [router]);

  return <>{children}</>;
}
