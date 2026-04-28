import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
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

// ── Constants ───────────────────────────────────────

const SCREEN_WIDTH = Dimensions.get("window").width;
const SLIDER_WIDTH = Math.min(SCREEN_WIDTH - 48, 300);
const SLIDER_HEIGHT = 60;
const HANDLE_SIZE = 52;
const SLIDER_PADDING = (SLIDER_HEIGHT - HANDLE_SIZE) / 2;
const SLIDER_MAX_X = SLIDER_WIDTH - HANDLE_SIZE - SLIDER_PADDING * 2;
const DISMISS_THRESHOLD = SLIDER_MAX_X * 0.85;

const SHAKE_THRESHOLD = 1.8;
const REQUIRED_SHAKES = 5;

const POST_DISMISS_AUTO_MS = 8000;

// ── Shared pulse hook ───────────────────────────────

function usePulseAnimation() {
  const pulseScale = useSharedValue(1);
  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 1500 }),
        withTiming(0.98, { duration: 1500 }),
      ),
      -1,
      true,
    );
  }, [pulseScale]);

  return useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));
}

// ── Math captcha generator ──────────────────────────

function generateMathProblem(): { question: string; answer: number } {
  const a = Math.floor(Math.random() * 40) + 10;
  const b = Math.floor(Math.random() * 30) + 5;
  const subtract = Math.random() > 0.5 && a > b;
  if (subtract) {
    return { question: `${a} - ${b} = ?`, answer: a - b };
  }
  return { question: `${a} + ${b} = ?`, answer: a + b };
}

// ── Main Screen ─────────────────────────────────────

export default function AlarmDismissScreen() {
  const { t } = useTranslation("dismiss");
  const router = useRouter();
  const params = useLocalSearchParams<{ captchaType?: string; alarmId?: string }>();
  const captchaType = params.captchaType ?? "swipe";
  const alarmId = params.alarmId;
  const dismissStore = useSleepStore((s) => s.dismiss);
  const alarms = useSleepStore((s) => s.alarms);
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<"challenge" | "post-dismiss">("challenge");
  const [affirmationText, setAffirmationText] = useState<string | null>(null);

  // Prevent Android back button from skipping captcha
  useEffect(() => {
    const handler = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => handler.remove();
  }, []);

  // ── Load affirmation on mount ─────────────────────
  useEffect(() => {
    async function loadAffirmation() {
      try {
        const result = await affirmationService.getTodayAffirmation();
        setAffirmationText(result ? result.text : t("fallbackAffirmation"));
      } catch {
        setAffirmationText(t("fallbackAffirmation"));
      }
    }
    void loadAffirmation();
  }, [t]);

  // ── Time display ──────────────────────────────────
  const now = new Date();
  const timeString = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

  // ── Core dismiss logic ────────────────────────────
  const handleDismiss = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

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

    // Transition to post-dismiss affirmation screen
    setPhase("post-dismiss");
  }, [dismissStore, alarmId, alarms]);

  const handleContinue = useCallback(() => {
    router.replace("/(tabs)/sleep" as never);
  }, [router]);

  // ── POST-DISMISS SCREEN ───────────────────────────
  if (phase === "post-dismiss") {
    return (
      <PostDismissScreen
        affirmationText={affirmationText}
        onContinue={handleContinue}
        insets={insets}
      />
    );
  }

  // ── CHALLENGE SCREENS ─────────────────────────────
  if (captchaType === "swipe") {
    return (
      <SwipeChallenge
        timeString={timeString}
        onDismiss={handleDismiss}
        insets={insets}
      />
    );
  }

  if (captchaType === "shake") {
    return (
      <ShakeChallenge
        timeString={timeString}
        onDismiss={handleDismiss}
        insets={insets}
      />
    );
  }

  if (captchaType === "math") {
    return (
      <MathChallenge
        timeString={timeString}
        onDismiss={handleDismiss}
        insets={insets}
      />
    );
  }

  if (captchaType === "affirmation_write") {
    return (
      <AffirmationWriteChallenge
        timeString={timeString}
        onDismiss={handleDismiss}
        insets={insets}
        affirmationText={affirmationText}
      />
    );
  }

  // Fallback: any unimplemented type -> swipe
  return (
    <SwipeChallenge
      timeString={timeString}
      onDismiss={handleDismiss}
      insets={insets}
    />
  );
}

// ── SWIPE CHALLENGE ─────────────────────────────────

type ChallengeProps = {
  timeString: string;
  onDismiss: () => void;
  insets: { top: number; bottom: number };
};

function SwipeChallenge({ timeString, onDismiss, insets }: ChallengeProps) {
  const pulseStyle = usePulseAnimation();
  const { t } = useTranslation("dismiss");
  const translateX = useSharedValue(0);
  const isDismissing = useSharedValue(false);

  const onSlideComplete = useCallback(() => {
    onDismiss();
  }, [onDismiss]);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (isDismissing.value) return;
      const clamped = Math.max(0, Math.min(e.translationX, SLIDER_MAX_X));
      translateX.value = clamped;

      // Haptic tick at milestones
      if (
        Math.abs(clamped - SLIDER_MAX_X * 0.25) < 3 ||
        Math.abs(clamped - SLIDER_MAX_X * 0.5) < 3 ||
        Math.abs(clamped - SLIDER_MAX_X * 0.75) < 3
      ) {
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      }
    })
    .onEnd(() => {
      if (isDismissing.value) return;
      if (translateX.value >= DISMISS_THRESHOLD) {
        isDismissing.value = true;
        translateX.value = withTiming(SLIDER_MAX_X, { duration: 150 });
        runOnJS(onSlideComplete)();
      } else {
        translateX.value = withSpring(0, { damping: 15, stiffness: 150 });
      }
    });

  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: translateX.value + HANDLE_SIZE + SLIDER_PADDING * 2,
  }));

  const textOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, SLIDER_MAX_X * 0.5], [1, 0]),
  }));

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Time */}
      <Animated.Text
        style={[styles.time, pulseStyle]}
        accessibilityRole="text"
        accessibilityLabel={t("currentTime", { time: timeString })}
      >
        {timeString}
      </Animated.Text>

      <Text style={styles.greeting}>{t("goodMorning")}</Text>

      <View style={styles.spacer} />

      {/* Swipe Slider */}
      <View style={styles.sliderContainer}>
        <View style={styles.sliderTrack}>
          {/* Fill */}
          <Animated.View style={[styles.sliderFill, fillStyle]} />

          {/* Label */}
          <Animated.Text style={[styles.sliderLabel, textOpacity]}>
            {t("swipeToStop")}
          </Animated.Text>

          {/* Handle */}
          <GestureDetector gesture={pan}>
            <Animated.View style={[styles.sliderHandle, handleStyle]}>
              <Ionicons name="sunny" size={24} color="#000" />
            </Animated.View>
          </GestureDetector>
        </View>
      </View>
    </View>
  );
}

// ── SHAKE CHALLENGE ─────────────────────────────────

function ShakeChallenge({ timeString, onDismiss, insets }: ChallengeProps) {
  const pulseStyle = usePulseAnimation();
  const { t } = useTranslation("dismiss");
  const [shakeCount, setShakeCount] = useState(0);
  const lastShakeTime = useRef(0);
  const handleDismissRef = useRef(onDismiss);
  handleDismissRef.current = onDismiss;

  // Phone icon animation
  const phoneRotation = useSharedValue(0);

  useEffect(() => {
    if (shakeCount > 0 && shakeCount < REQUIRED_SHAKES) {
      phoneRotation.value = withSequence(
        withTiming(-15, { duration: 50 }),
        withTiming(15, { duration: 100 }),
        withTiming(-10, { duration: 80 }),
        withTiming(10, { duration: 80 }),
        withTiming(0, { duration: 60 }),
      );
    }
  }, [shakeCount, phoneRotation]);

  const phoneStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${phoneRotation.value}deg` }],
  }));

  // Accelerometer
  useEffect(() => {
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
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
        // Sensor unavailable — auto-dismiss fallback
      }
    }

    void startAccelerometer();
    return () => {
      subscription?.remove();
    };
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Animated.Text
        style={[styles.time, pulseStyle]}
        accessibilityRole="text"
        accessibilityLabel={t("currentTime", { time: timeString })}
      >
        {timeString}
      </Animated.Text>

      <View style={styles.spacer} />

      <Animated.View style={phoneStyle}>
        <Ionicons name="phone-portrait-outline" size={64} color={colors.amber[500]} />
      </Animated.View>

      <Text style={styles.shakeInstruction}>{t("shakeInstruction")}</Text>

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
        {t("shakeCount", { current: shakeCount, total: REQUIRED_SHAKES })}
      </Text>
    </View>
  );
}

// ── MATH CHALLENGE ──────────────────────────────────

function MathChallenge({ timeString, onDismiss, insets }: ChallengeProps) {
  const pulseStyle = usePulseAnimation();
  const { t } = useTranslation("dismiss");
  const [input, setInput] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [mathProblem] = useState(() => generateMathProblem());
  const shakeX = useSharedValue(0);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const handleMathSubmit = () => {
    const parsed = parseInt(input.trim(), 10);
    if (parsed === mathProblem.answer) {
      onDismiss();
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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

      <Text style={styles.instruction}>{t("solveProblem")}</Text>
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

// ── AFFIRMATION WRITE CHALLENGE ─────────────────────

type AffirmationWriteProps = ChallengeProps & {
  affirmationText: string | null;
};

function normalizeText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/['']/g, "") // Remove apostrophes (handle contractions: I'm → Im)
    .replace(/[^\w\s]/g, "") // Remove remaining punctuation
    .replace(/\bim\b/g, "i am") // Expand common contractions
    .replace(/\byoure\b/g, "you are")
    .replace(/\bive\b/g, "i have")
    .replace(/\bdont\b/g, "do not")
    .replace(/\bcant\b/g, "can not")
    .replace(/\bwont\b/g, "will not")
    .replace(/\bits\b/g, "it is")
    .replace(/\bthats\b/g, "that is")
    .replace(/\s+/g, " "); // Normalize spaces
}

function textSimilarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (na === nb) return 1;
  if (na.length === 0 || nb.length === 0) return 0;

  const wordsA = na.split(" ");
  const wordsB = nb.split(" ");
  let matchingWords = 0;
  for (const word of wordsA) {
    if (wordsB.includes(word)) matchingWords++;
  }
  return wordsA.length > 0 ? matchingWords / wordsA.length : 0;
}

function AffirmationWriteChallenge({
  timeString,
  onDismiss,
  insets,
  affirmationText,
}: AffirmationWriteProps) {
  const pulseStyle = usePulseAnimation();
  const { t } = useTranslation("dismiss");
  const [input, setInput] = useState("");
  const [attempts, setAttempts] = useState(0);
  const shakeX = useSharedValue(0);

  const targetText = affirmationText ?? t("fallbackAffirmation");
  const similarity = textSimilarity(input, targetText);
  const progressPercent = Math.round(similarity * 100);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const handleSubmit = () => {
    if (similarity >= 0.85) {
      onDismiss();
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Animated.Text
        style={[styles.time, { fontSize: 36 }, pulseStyle]}
        accessibilityRole="text"
        accessibilityLabel={t("currentTime", { time: timeString })}
      >
        {timeString}
      </Animated.Text>

      <Text style={styles.instruction}>{t("writeAffirmation")}</Text>

      {/* Target affirmation to copy */}
      <View style={styles.affirmationTarget}>
        <Ionicons name="sunny" size={18} color={colors.amber[500]} />
        <Text style={styles.affirmationTargetText}>
          {targetText}
        </Text>
      </View>

      {/* Progress bar */}
      <View style={styles.writeProgressBg}>
        <View
          style={[
            styles.writeProgressFill,
            {
              width: `${progressPercent}%`,
              backgroundColor:
                progressPercent >= 85
                  ? colors.sage[500]
                  : colors.amber[500],
            },
          ]}
        />
      </View>
      <Text style={styles.writeProgressText}>
        {progressPercent >= 85 ? t("almostThere") : `${progressPercent}%`}
      </Text>

      {/* Input */}
      <Animated.View style={[styles.inputContainer, shakeStyle]}>
        <TextInput
          style={[
            styles.input,
            { minHeight: 100, textAlignVertical: "top" },
            attempts > 0 && { borderColor: withOpacity(colors.amber[500], 0.38) },
          ]}
          placeholder={t("typeAffirmationBelow")}
          placeholderTextColor="#666"
          value={input}
          onChangeText={setInput}
          multiline
          autoFocus
          accessibilityLabel={t("writeAffirmation")}
        />
      </Animated.View>

      {attempts > 0 && (
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {t("keepTyping")}
        </Text>
      )}

      <Button
        title={t("turnOffAlarm")}
        onPress={handleSubmit}
        size="lg"
        disabled={input.trim().length < 3}
        style={styles.submitButton}
      />
    </KeyboardAvoidingView>
  );
}

// ── POST-DISMISS SCREEN ─────────────────────────────

function PostDismissScreen({
  affirmationText,
  onContinue,
  insets,
}: {
  affirmationText: string | null;
  onContinue: () => void;
  insets: { top: number; bottom: number };
}) {
  const { t } = useTranslation("dismiss");
  const fadeProgress = useSharedValue(0);

  // Fade in the content
  useEffect(() => {
    fadeProgress.value = withTiming(1, {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  }, [fadeProgress]);

  // Auto-advance after 8 seconds
  useEffect(() => {
    const timeout = setTimeout(onContinue, POST_DISMISS_AUTO_MS);
    return () => clearTimeout(timeout);
  }, [onContinue]);

  const greetingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fadeProgress.value, [0, 0.5], [0, 1]),
    transform: [
      { translateY: interpolate(fadeProgress.value, [0, 0.5], [20, 0]) },
    ],
  }));

  const affirmationStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fadeProgress.value, [0.3, 0.8], [0, 1]),
    transform: [
      { translateY: interpolate(fadeProgress.value, [0.3, 0.8], [20, 0]) },
    ],
  }));

  const tapStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fadeProgress.value, [0.6, 1], [0, 0.6]),
  }));

  return (
    <Pressable
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      onPress={onContinue}
      accessibilityRole="button"
      accessibilityLabel={t("tapToContinue")}
    >
      <View style={styles.postDismissContent}>
        {/* Good morning */}
        <Animated.Text style={[styles.postGreeting, greetingStyle]}>
          {t("goodMorning")}
        </Animated.Text>

        {/* Today's affirmation — read-only */}
        <Animated.Text style={[styles.postAffirmation, affirmationStyle]}>
          {affirmationText ?? t("fallbackAffirmation")}
        </Animated.Text>
      </View>

      {/* Tap to continue */}
      <Animated.Text style={[styles.tapToContinue, tapStyle]}>
        {t("tapToContinue")}
      </Animated.Text>
    </Pressable>
  );
}

// ── Styles ──────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  time: {
    fontSize: 48,
    color: colors.amber[500],
    fontWeight: "bold",
    letterSpacing: -2,
    marginBottom: 16,
  },
  greeting: {
    fontSize: 22,
    color: withOpacity("#F5F5DC", 0.7),
    fontWeight: "500",
  },
  spacer: {
    flex: 1,
    minHeight: 40,
  },
  instruction: {
    fontSize: 15,
    color: "#888",
    textAlign: "center",
    marginBottom: 12,
  },

  // ── Slider ──────────────────────────────────
  sliderContainer: {
    marginBottom: 48,
  },
  sliderTrack: {
    width: SLIDER_WIDTH,
    height: SLIDER_HEIGHT,
    borderRadius: SLIDER_HEIGHT / 2,
    backgroundColor: withOpacity(colors.neutral[800], 0.8),
    justifyContent: "center",
    overflow: "hidden",
  },
  sliderFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: withOpacity(colors.amber[500], 0.2),
    borderRadius: SLIDER_HEIGHT / 2,
  },
  sliderLabel: {
    position: "absolute",
    width: "100%",
    textAlign: "center",
    color: withOpacity("#F5F5DC", 0.5),
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  sliderHandle: {
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    backgroundColor: colors.amber[500],
    alignItems: "center",
    justifyContent: "center",
    marginLeft: SLIDER_PADDING,
    // Shadow for depth
    shadowColor: colors.amber[500],
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },

  // ── Shake ───────────────────────────────────
  shakeInstruction: {
    fontSize: 18,
    color: "#F5F5DC",
    fontWeight: "500",
    marginTop: 24,
    marginBottom: 16,
    textAlign: "center",
  },
  shakeCounter: {
    flexDirection: "row",
    gap: 12,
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
    marginBottom: 48,
  },

  // ── Math ────────────────────────────────────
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
    minHeight: 56,
    backgroundColor: "#111",
    borderRadius: 16,
    padding: 16,
    fontSize: 17,
    color: "#F5F5DC",
    borderWidth: 1,
    borderColor: "#333",
    textAlignVertical: "center",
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

  // ── Affirmation write ─────────────────────────
  affirmationTarget: {
    backgroundColor: withOpacity(colors.amber[500], 0.08),
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    width: "100%",
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  affirmationTargetText: {
    fontSize: 16,
    color: withOpacity("#F5F5DC", 0.9),
    fontStyle: "italic",
    lineHeight: 24,
    flex: 1,
  },
  writeProgressBg: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    backgroundColor: withOpacity("#FFF", 0.1),
    marginBottom: 6,
    overflow: "hidden",
  },
  writeProgressFill: {
    height: "100%",
    borderRadius: 3,
  },
  writeProgressText: {
    fontSize: 13,
    color: colors.amber[500],
    marginBottom: 16,
  },

  // ── Post-dismiss ────────────────────────────
  postDismissContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  postGreeting: {
    fontSize: 28,
    color: colors.amber[500],
    fontWeight: "bold",
    marginBottom: 32,
  },
  postAffirmation: {
    fontSize: 22,
    color: "#F5F5DC",
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 34,
    paddingHorizontal: 8,
  },
  tapToContinue: {
    fontSize: 14,
    color: withOpacity("#F5F5DC", 0.4),
    marginBottom: 32,
  },
});
