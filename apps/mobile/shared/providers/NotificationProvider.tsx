import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";

import { notificationService } from "../services/notificationService";

// ── Foreground notification handler ────────────────
try {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      const tag = data?.tag;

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
} catch {
  // Notifications not available in this environment
}

// ── Provider component ─────────────────────────────

export function NotificationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const responseSubscription = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    try {
      notificationService.setupChannels();

      responseSubscription.current = notificationService.setupResponseHandler({
        push: (href: string) => router.push(href as never),
      });
    } catch {
      // Notifications not configured — skip silently in development
    }

    return () => {
      if (responseSubscription.current) {
        responseSubscription.current.remove();
      }
    };
  }, [router]);

  return <>{children}</>;
}
