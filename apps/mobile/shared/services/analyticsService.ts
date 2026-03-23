// Analytics service — console logging in dev, no-op in production.
// Ready to swap in PostHog by replacing the trackEvent implementation.

const AnalyticsEvent = {
  // Alarm
  ALARM_CREATED: "alarm_created",
  ALARM_DISMISSED: "alarm_dismissed",
  ALARM_SNOOZED: "alarm_snoozed",

  // Affirmations
  AFFIRMATION_VIEWED: "affirmation_viewed",
  AFFIRMATION_FAVORITED: "affirmation_favorited",
  AFFIRMATION_SHARED: "affirmation_shared",

  // Gratitude
  GRATITUDE_ENTRY_CREATED: "gratitude_entry_created",
  GRATITUDE_VOICE_RECORDED: "gratitude_voice_recorded",
  GRATITUDE_PHOTO_ADDED: "gratitude_photo_added",

  // Sleep
  SLEEP_TRACKING_STARTED: "sleep_tracking_started",
  SLEEP_TRACKING_STOPPED: "sleep_tracking_stopped",
  SLEEP_REPORT_VIEWED: "sleep_report_viewed",

  // App
  ONBOARDING_COMPLETED: "onboarding_completed",
  LANGUAGE_CHANGED: "language_changed",
  THEME_CHANGED: "theme_changed",

  // AI
  AI_COACH_MESSAGE_SENT: "ai_coach_message_sent",
} as const;

type AnalyticsEventName =
  (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

type EventProperties = Record<string, string | number | boolean>;

function trackEvent(
  name: AnalyticsEventName,
  properties?: EventProperties,
): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log(`[Analytics] ${name}`, properties ?? "");
    return;
  }

  // Production: no-op until PostHog is integrated.
  // Replace this block with:
  //   posthog.capture(name, properties);
}

function identify(userId: string, traits?: EventProperties): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log(`[Analytics] identify: ${userId}`, traits ?? "");
    return;
  }

  // Production: no-op until PostHog is integrated.
  // Replace this block with:
  //   posthog.identify(userId, traits);
}

function reset(): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log("[Analytics] reset");
    return;
  }

  // Production: no-op until PostHog is integrated.
  // Replace this block with:
  //   posthog.reset();
}

export { AnalyticsEvent };
export type { AnalyticsEventName, EventProperties };
export const analyticsService = { trackEvent, identify, reset };
