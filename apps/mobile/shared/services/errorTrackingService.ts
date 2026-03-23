// Error tracking service — console logging in dev, no-op in production.
// Ready to swap in Sentry by replacing the function implementations.

type SeverityLevel = "fatal" | "error" | "warning" | "info" | "debug";

interface ErrorContext {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  feature?: string;
}

/**
 * Initialize error tracking.
 * Call once at app startup in the root layout.
 *
 * When Sentry is integrated, replace with:
 *   Sentry.init({ dsn: "...", tracesSampleRate: 0.2 });
 */
function initErrorTracking(): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log("[ErrorTracking] initialized (dev mode)");
  }
}

/**
 * Capture an exception with optional context.
 *
 * When Sentry is integrated, replace with:
 *   Sentry.captureException(error, { tags, extra });
 */
function captureException(error: unknown, context?: ErrorContext): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.error(
      `[ErrorTracking] exception${context?.feature ? ` [${context.feature}]` : ""}:`,
      error,
      context?.extra ?? "",
    );
    return;
  }

  // Production: no-op until Sentry is integrated.
}

/**
 * Capture a message with a severity level.
 *
 * When Sentry is integrated, replace with:
 *   Sentry.captureMessage(message, level);
 */
function captureMessage(
  message: string,
  level: SeverityLevel = "info",
): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log(`[ErrorTracking] [${level}] ${message}`);
    return;
  }

  // Production: no-op until Sentry is integrated.
}

/**
 * Associate the current user with error reports.
 *
 * When Sentry is integrated, replace with:
 *   Sentry.setUser({ id: userId });
 */
function setUser(userId: string | null): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log(
      `[ErrorTracking] setUser: ${userId ?? "(cleared)"}`,
    );
    return;
  }

  // Production: no-op until Sentry is integrated.
}

/**
 * Add a breadcrumb for debugging context.
 *
 * When Sentry is integrated, replace with:
 *   Sentry.addBreadcrumb({ category, message, level });
 */
function addBreadcrumb(
  category: string,
  message: string,
  _level: SeverityLevel = "info",
): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log(`[ErrorTracking] breadcrumb [${category}] ${message}`);
    return;
  }

  // Production: no-op until Sentry is integrated.
}

export type { SeverityLevel, ErrorContext };
export const errorTrackingService = {
  initErrorTracking,
  captureException,
  captureMessage,
  setUser,
  addBreadcrumb,
};
