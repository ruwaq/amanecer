// Error tracking service — Sentry in production, console in dev.
import * as Sentry from "@sentry/react-native";

// Re-export Sentry.wrap for root component wrapping
export const SentryWrap = Sentry.wrap;

type SeverityLevel = "fatal" | "error" | "warning" | "info" | "debug";

interface ErrorContext {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  feature?: string;
}

function initErrorTracking(): void {
  if (__DEV__) return;

  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    tracesSampleRate: 0.2,
    enableAutoSessionTracking: true,
    attachScreenshot: true,
    enableNative: true,
  });
}

function captureException(error: unknown, context?: ErrorContext): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.error(
      `[ErrorTracking] exception${context?.feature ? ` [${context.feature}]` : ""}:`,
      error,
    );
    return;
  }

  Sentry.withScope((scope) => {
    if (context?.tags) {
      for (const [key, value] of Object.entries(context.tags)) {
        scope.setTag(key, value);
      }
    }
    if (context?.extra) {
      scope.setExtras(context.extra);
    }
    if (context?.feature) {
      scope.setTag("feature", context.feature);
    }
    Sentry.captureException(error);
  });
}

function captureMessage(
  message: string,
  level: SeverityLevel = "info",
): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log(`[ErrorTracking] [${level}] ${message}`);
    return;
  }
  Sentry.captureMessage(message, level);
}

function setUser(userId: string | null): void {
  if (__DEV__) return;
  Sentry.setUser(userId ? { id: userId } : null);
}

function addBreadcrumb(
  category: string,
  message: string,
  level: SeverityLevel = "info",
): void {
  if (__DEV__) return;
  Sentry.addBreadcrumb({ category, message, level });
}

export type { SeverityLevel, ErrorContext };
export const errorTrackingService = {
  initErrorTracking,
  captureException,
  captureMessage,
  setUser,
  addBreadcrumb,
};
