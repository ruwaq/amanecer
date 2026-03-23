import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useTranslation } from "react-i18next";

import { formatTime, withOpacity } from "@amanecer/shared-utils";
import { colors } from "@amanecer/ui";

import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { alarmSoundService } from "../../features/sleep/services/alarmSoundService";
import { alarmVibrationService } from "../../features/sleep/services/alarmVibrationService";
import { ttsService } from "../../features/sleep/services/ttsService";
import { soundPickerService } from "../../features/sleep/services/soundPickerService";
import { useAffirmationStore } from "../../features/affirmations/stores/affirmationStore";
import type { VibrationPattern } from "../../features/sleep/services/alarmVibrationService";

const AUTO_DISMISS_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes safety timeout

export default function AlarmRingScreen() {
  const router = useRouter();
  const { t } = useTranslation("sleep");
  const params = useLocalSearchParams<{
    alarmId?: string;
    captchaType?: string;
  }>();

  const alarmId = params.alarmId ?? "";
  const captchaType = params.captchaType ?? "affirmation_write";

  const alarms = useSleepStore((s) => s.alarms);
  const snoozeCount = useSleepStore((s) => s.snoozeCount);
  const snooze = useSleepStore((s) => s.snooze);
  const initSleep = useSleepStore((s) => s.init);
  const [coldStartLoading, setColdStartLoading] = useState(false);

  const alarm = alarms.find((a) => a.id === alarmId);

  // Cold-start: store may not have loaded alarms yet
  useEffect(() => {
    if (!alarm && alarmId) {
      setColdStartLoading(true);
      void initSleep().finally(() => setColdStartLoading(false));
    }
  }, [alarm, alarmId, initSleep]);

  const maxSnoozes = alarm?.maxSnoozes ?? 3;
  const canSnooze = maxSnoozes > 0 && snoozeCount < maxSnoozes;
  const todayAffirmation = useAffirmationStore((s) => s.todayAffirmation);

  // Current time display
  const [timeString, setTimeString] = useState(() => {
    const now = new Date();
    return formatTime(now.getHours(), now.getMinutes());
  });

  const autoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setTimeString(formatTime(now.getHours(), now.getMinutes()));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // ── Animations ──────────────────────────────────────

  // Pulsing time display
  const pulseScale = useSharedValue(1);
  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 1200 }),
        withTiming(0.97, { duration: 1200 }),
      ),
      -1,
      true,
    );
  }, [pulseScale]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  // Sunrise simulation: background color transition
  const sunriseProgress = useSharedValue(0);
  useEffect(() => {
    // Slowly transition over 2 minutes from black to warm amber tint
    sunriseProgress.value = withTiming(1, {
      duration: 120_000,
      easing: Easing.linear,
    });
  }, [sunriseProgress]);

  const sunriseBgStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      sunriseProgress.value,
      [0, 0.3, 0.6, 1],
      [
        "#000000",
        "#0A0600",
        "#1A0E00",
        "#251500",
      ],
    );
    return { backgroundColor };
  });

  // ── Sound & Vibration ───────────────────────────────

  useEffect(() => {
    const alarmSoundId = alarm?.soundUri ?? "gentle_morning";

    // Keep screen awake
    void activateKeepAwakeAsync("alarm-ring");

    // Start sound based on type
    if (alarmSoundId === "affirmation_tts") {
      // For TTS, speak the daily affirmation
      const affText = todayAffirmation?.text;
      if (affText) {
        void ttsService.speakAffirmation(affText);
      }
    } else {
      // For regular and custom sounds
      const customUri =
        alarmSoundId === "custom"
          ? soundPickerService.getCustomSoundUri()
          : null;

      void alarmSoundService.startAlarmSound({
        soundId: alarmSoundId,
        soundUri: customUri,
        loop: true,
        gradualVolume: alarm?.gradualVolume ?? true,
        gradualVolumeMinutes: alarm?.gradualVolumeMinutes ?? 5,
      });
    }

    // Start vibration
    if (alarm?.vibrate !== false) {
      alarmVibrationService.startAlarmVibration("medium" as VibrationPattern);
    }

    // Auto-dismiss safety timeout
    autoTimeoutRef.current = setTimeout(() => {
      handleDismiss();
    }, AUTO_DISMISS_TIMEOUT_MS);

    return () => {
      // Cleanup on unmount
      void alarmSoundService.stopAlarmSound();
      void ttsService.stopSpeaking();
      alarmVibrationService.stopAlarmVibration();
      deactivateKeepAwake("alarm-ring");

      if (autoTimeoutRef.current) {
        clearTimeout(autoTimeoutRef.current);
        autoTimeoutRef.current = null;
      }
    };
  }, []);

  // ── Handlers ────────────────────────────────────────

  const handleSnooze = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    snooze();
    // Sound + vibration cleanup happens on unmount
    router.back();
  }, [snooze, router]);

  const handleDismiss = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Stop alarm sound BEFORE starting TTS to avoid audio overlap
    try {
      await alarmSoundService.stopAlarmSound();
    } catch {
      // Sound may already be stopped — safe to ignore
    }

    // Speak a morning affirmation as positive reinforcement after dismissing
    const affText = todayAffirmation?.text;
    if (affText) {
      try {
        void ttsService.speakAffirmation(affText);
      } catch {
        // TTS failure shouldn't block dismiss flow
      }
    }

    // Navigate to dismiss screen with captcha challenge
    router.replace({
      pathname: "/(modals)/alarm-dismiss",
      params: { alarmId, captchaType },
    });
  }, [router, alarmId, captchaType, todayAffirmation]);

  if (coldStartLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.time}>{timeString}</Text>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, sunriseBgStyle]}>
      {/* Alarm label */}
      {alarm?.label ? (
        <Text style={styles.label}>{alarm.label}</Text>
      ) : null}

      {/* Large pulsing time */}
      <Animated.Text
        style={[styles.time, pulseStyle]}
        accessibilityRole="text"
        accessibilityLabel={t("alarmRingTime", { time: timeString })}
      >
        {timeString}
      </Animated.Text>

      {/* Spacer */}
      <View style={styles.spacer} />

      {/* Snooze button */}
      {canSnooze && (
        <Pressable
          onPress={handleSnooze}
          style={styles.snoozeButton}
          accessibilityRole="button"
          accessibilityLabel={t("snoozeButton", {
            current: snoozeCount + 1,
            max: maxSnoozes,
          })}
        >
          <Ionicons name="time-outline" size={24} color={colors.amber[400]} />
          <Text style={styles.snoozeText}>
            {t("snoozeLabel")} {snoozeCount + 1}/{maxSnoozes}
          </Text>
        </Pressable>
      )}

      {/* Dismiss button */}
      <Pressable
        onPress={handleDismiss}
        style={styles.dismissButton}
        accessibilityRole="button"
        accessibilityLabel={t("dismissAlarm")}
      >
        <View
          style={[
            styles.dismissCircle,
            { backgroundColor: withOpacity(colors.amber[500], 0.15) },
          ]}
        >
          <Ionicons name="sunny" size={36} color={colors.amber[500]} />
        </View>
        <Text style={styles.dismissText}>{t("dismissAlarm")}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  label: {
    fontSize: 18,
    color: colors.neutral[400],
    fontWeight: "500",
    marginBottom: 12,
    textAlign: "center",
  },
  time: {
    fontSize: 80,
    color: colors.amber[500],
    fontWeight: "bold",
    letterSpacing: -4,
  },
  spacer: {
    flex: 1,
    minHeight: 48,
  },
  snoozeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: withOpacity(colors.amber[500], 0.2),
    marginBottom: 24,
  },
  snoozeText: {
    fontSize: 16,
    color: colors.amber[400],
    fontWeight: "500",
  },
  dismissButton: {
    alignItems: "center",
    gap: 12,
    marginBottom: 48,
  },
  dismissCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  dismissText: {
    fontSize: 16,
    color: colors.amber[500],
    fontWeight: "600",
  },
});
