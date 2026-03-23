import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";
import { colors } from "@amanecer/ui";

import { Button } from "../../shared/components/Button";
import * as affirmationService from "../../features/affirmations/services/affirmationService";
import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { alarmSoundService } from "../../features/sleep/services/alarmSoundService";
import { alarmVibrationService } from "../../features/sleep/services/alarmVibrationService";
import { alarmSchedulerService } from "../../features/sleep/services/alarmSchedulerService";

// FIX 14: Math captcha generator
function generateMathProblem(): { question: string; answer: number } {
  const useMultiply = Math.random() > 0.5;
  if (useMultiply) {
    const a = Math.floor(Math.random() * 9) + 2; // 2-10
    const b = Math.floor(Math.random() * 9) + 2;
    return { question: `${a} x ${b} = ?`, answer: a * b };
  }
  const a = Math.floor(Math.random() * 50) + 10; // 10-59
  const b = Math.floor(Math.random() * 40) + 10; // 10-49
  return { question: `${a} + ${b} = ?`, answer: a + b };
}

// FIX 15: Shake detection constants
const SHAKE_THRESHOLD = 1.8; // g-force threshold
const REQUIRED_SHAKES = 5;

export default function AlarmDismissScreen() {
  const { t } = useTranslation("dismiss");
  const router = useRouter();
  const params = useLocalSearchParams<{ captchaType?: string; alarmId?: string }>();
  const captchaType = params.captchaType ?? "affirmation_write";
  const alarmId = params.alarmId;
  const dismissStore = useSleepStore((s) => s.dismiss);
  const alarms = useSleepStore((s) => s.alarms);
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // FIX 13: Dynamic affirmation from DB
  const [affirmationText, setAffirmationText] = useState<string | null>(null);

  // FIX 14: Math captcha state
  const [mathProblem] = useState(() => generateMathProblem());

  // FIX 15: Shake captcha state
  const [shakeCount, setShakeCount] = useState(0);
  const lastShakeTime = useRef(0);

  // Ref to avoid stale closure in shake detection
  const handleDismissRef = useRef<() => void>(() => {});

  // Pulsing animation for the time
  const pulseScale = useSharedValue(1);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 1500 }),
        withTiming(0.98, { duration: 1500 }),
      ),
      -1,
      true,
    );
  }, []);

  // FIX 13: Load affirmation from DB on mount
  useEffect(() => {
    async function loadAffirmation() {
      try {
        const result = await affirmationService.getTodayAffirmation();
        if (result) {
          setAffirmationText(result.text);
        } else {
          setAffirmationText(t("fallbackAffirmation"));
        }
      } catch {
        setAffirmationText(t("fallbackAffirmation"));
      }
    }
    void loadAffirmation();
  }, []);

  // FIX 15: Shake detection using Accelerometer
  useEffect(() => {
    if (captchaType !== "shake") return;

    let subscription: { remove: () => void } | null = null;

    async function startAccelerometer() {
      try {
        const { Accelerometer } = await import("expo-sensors");
        Accelerometer.setUpdateInterval(100);
        subscription = Accelerometer.addListener((data) => {
          const magnitude = Math.sqrt(
            data.x * data.x + data.y * data.y + data.z * data.z,
          );
          const now = Date.now();

          if (magnitude > SHAKE_THRESHOLD && now - lastShakeTime.current > 400) {
            lastShakeTime.current = now;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setShakeCount((prev) => {
              const next = prev + 1;
              if (next >= REQUIRED_SHAKES) {
                handleDismissRef.current();
              }
              return next;
            });
          }
        });
      } catch {
        // Sensor unavailable — fallback: auto-dismiss after showing message
      }
    }

    void startAccelerometer();
    return () => {
      subscription?.remove();
    };
  }, [captchaType]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const now = new Date();
  const timeString = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, "")
      .trim();

  const handleDismiss = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Stop sound and vibration
    void alarmSoundService.stopAlarmSound();
    alarmVibrationService.stopAlarmVibration();

    // Update store state
    dismissStore();

    // Reschedule recurring alarm for next occurrence
    if (alarmId) {
      const alarm = alarms.find((a) => a.id === alarmId);
      if (alarm) {
        void alarmSchedulerService.rescheduleRecurringAlarm(alarm);
      }
    }

    setDismissed(true);
    setTimeout(() => {
      // Navigate back to tabs
      router.replace("/(tabs)/sleep" as never);
    }, 1500);
  }, [router, dismissStore, alarmId, alarms]);

  // Keep ref in sync for shake detection closure
  handleDismissRef.current = handleDismiss;

  // Affirmation write submit handler
  const handleAffirmationSubmit = () => {
    if (!affirmationText) return;
    const normalizedInput = normalize(input);
    const normalizedTarget = normalize(affirmationText);

    if (normalizedInput === normalizedTarget) {
      handleDismiss();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setAttempts((a) => a + 1);
      shakeX.value = withSequence(
        withSpring(-10),
        withSpring(10),
        withSpring(-10),
        withSpring(10),
        withSpring(0),
      );
    }
  };

  // FIX 14: Math captcha submit handler
  const handleMathSubmit = () => {
    const parsed = parseInt(input.trim(), 10);
    if (parsed === mathProblem.answer) {
      handleDismiss();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setAttempts((a) => a + 1);
      setInput("");
      shakeX.value = withSequence(
        withSpring(-10),
        withSpring(10),
        withSpring(-10),
        withSpring(10),
        withSpring(0),
      );
    }
  };

  if (dismissed) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Animated.View style={pulseStyle}>
          <Ionicons name="checkmark-circle" size={80} color={colors.sage[400]} />
        </Animated.View>
        <Text style={styles.successText}>{t("goodMorning")}</Text>
        <Text style={styles.successSub}>{t("haveAGreatDay")}</Text>
      </View>
    );
  }

  // FIX 15: Shake captcha UI
  if (captchaType === "shake") {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Animated.Text
          style={[styles.time, pulseStyle]}
          accessibilityRole="text"
          accessibilityLabel={t("currentTime", { time: timeString })}
        >
          {timeString}
        </Animated.Text>

        <Ionicons name="phone-portrait-outline" size={64} color={colors.amber[500]} />
        <Text style={styles.instruction}>
          {t("shakePhone", { count: REQUIRED_SHAKES })}
        </Text>

        <View style={styles.shakeCounter}>
          {Array.from({ length: REQUIRED_SHAKES }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.shakeDot,
                {
                  backgroundColor: i < shakeCount
                    ? colors.amber[500]
                    : withOpacity(colors.amber[500], 0.2),
                },
              ]}
            />
          ))}
        </View>

        <Text style={styles.shakeProgress}>
          {shakeCount} / {REQUIRED_SHAKES}
        </Text>
      </View>
    );
  }

  // FIX 14: Math captcha UI
  if (captchaType === "math") {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Animated.Text
          style={[styles.time, pulseStyle]}
          accessibilityRole="text"
          accessibilityLabel={t("currentTime", { time: timeString })}
        >
          {timeString}
        </Animated.Text>

        <Text style={styles.instruction}>
          {t("solveProblem")}
        </Text>
        <Text style={styles.mathQuestion}>{mathProblem.question}</Text>

        <Animated.View style={[styles.inputContainer, shakeStyle]}>
          <TextInput
            style={[
              styles.input,
              styles.mathInput,
              attempts > 0 && { borderColor: withOpacity(colors.amber[500], 0.38) },
            ]}
            placeholder={t("mathPlaceholder")}
            placeholderTextColor="#666"
            value={input}
            onChangeText={setInput}
            keyboardType="number-pad"
            autoFocus
            accessibilityLabel={t("mathAccessibilityLabel")}
          />
        </Animated.View>

        {attempts > 0 && (
          <Text style={styles.hint} accessibilityLiveRegion="polite">
            {t("incorrectTryAgain")}
          </Text>
        )}

        <Button
          title={t("turnOffAlarm")}
          onPress={handleMathSubmit}
          size="lg"
          disabled={input.trim().length === 0}
          style={styles.submitButton}
        />
      </KeyboardAvoidingView>
    );
  }

  // Default: affirmation_write captcha
  const targetText = affirmationText ?? "";

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Time */}
      <Animated.Text
        style={[styles.time, pulseStyle]}
        accessibilityRole="text"
        accessibilityLabel={t("currentTime", { time: timeString })}
      >
        {timeString}
      </Animated.Text>

      {/* Affirmation to write */}
      <Text style={styles.instruction}>
        {t("writeAffirmation")}
      </Text>
      {affirmationText ? (
        <Text style={styles.affirmation}>&ldquo;{affirmationText}&rdquo;</Text>
      ) : (
        <Text style={styles.loadingAffirmation}>{t("loadingAffirmation")}</Text>
      )}

      {/* Input */}
      <Animated.View style={[styles.inputContainer, shakeStyle]}>
        <TextInput
          style={[
            styles.input,
            attempts > 0 && { borderColor: withOpacity(colors.amber[500], 0.38) },
          ]}
          placeholder={t("typePlaceholder")}
          placeholderTextColor="#666"
          value={input}
          onChangeText={setInput}
          multiline
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={t("typeAccessibilityLabel")}
        />
      </Animated.View>

      {/* Hint after failed attempts */}
      {attempts > 0 && (
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {attempts === 1
            ? t("hintAlmost")
            : t("hintAttempt", { attempt: attempts + 1 })}
        </Text>
      )}

      {/* Submit */}
      <Button
        title={t("turnOffAlarm")}
        onPress={handleAffirmationSubmit}
        size="lg"
        disabled={!affirmationText || input.trim().length < 10}
        style={styles.submitButton}
      />

      {/* Progress indicator */}
      <View
        style={styles.progress}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: targetText.length > 0
            ? Math.min(Math.round((input.length / targetText.length) * 100), 100)
            : 0,
        }}
      >
        <View
          style={[
            styles.progressBar,
            {
              width: targetText.length > 0
                ? `${Math.min((input.length / targetText.length) * 100, 100)}%`
                : "0%",
            },
          ]}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  time: {
    fontSize: 72,
    color: colors.amber[500],
    fontWeight: "bold",
    letterSpacing: -3,
    marginBottom: 32,
  },
  instruction: {
    fontSize: 15,
    color: "#888",
    textAlign: "center",
    marginBottom: 12,
  },
  affirmation: {
    fontSize: 20,
    color: "#F5F5DC",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 28,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  loadingAffirmation: {
    fontSize: 16,
    color: "#555",
    textAlign: "center",
    marginBottom: 32,
  },
  mathQuestion: {
    fontSize: 36,
    color: colors.amber[500],
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 32,
  },
  mathInput: {
    textAlign: "center",
    fontSize: 24,
    minHeight: 56,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 12,
  },
  input: {
    width: "100%",
    minHeight: 80,
    backgroundColor: "#111",
    borderRadius: 16,
    padding: 16,
    fontSize: 17,
    color: "#F5F5DC",
    borderWidth: 1,
    borderColor: "#333",
    textAlignVertical: "top",
    lineHeight: 24,
  },
  hint: {
    fontSize: 13,
    color: colors.amber[500],
    marginBottom: 16,
  },
  submitButton: {
    width: "100%",
    marginTop: 8,
  },
  progress: {
    width: "100%",
    height: 3,
    backgroundColor: "#222",
    borderRadius: 2,
    marginTop: 16,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: colors.amber[500],
    borderRadius: 2,
  },
  successText: {
    fontSize: 32,
    color: "#F5F5DC",
    fontWeight: "bold",
    marginTop: 24,
  },
  successSub: {
    fontSize: 16,
    color: "#888",
    marginTop: 8,
  },
  shakeCounter: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
    marginBottom: 16,
  },
  shakeDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  shakeProgress: {
    fontSize: 18,
    color: colors.amber[500],
    fontWeight: "600",
  },
});
