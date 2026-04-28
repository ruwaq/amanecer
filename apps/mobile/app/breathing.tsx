import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { colors } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../shared/theme/ThemeProvider";

// ── Technique definitions ─────────────────────────
type Phase = "inhale" | "hold" | "exhale" | "holdAfterExhale";

type TechniqueId = "478" | "box" | "simple";

type TechniquePhase = {
  phase: Phase;
  duration: number; // seconds
};

type Technique = {
  id: TechniqueId;
  nameKey: string;
  descKey: string;
  phases: TechniquePhase[];
};

const TECHNIQUES: Technique[] = [
  {
    id: "478",
    nameKey: "technique478",
    descKey: "technique478Desc",
    phases: [
      { phase: "inhale", duration: 4 },
      { phase: "hold", duration: 7 },
      { phase: "exhale", duration: 8 },
    ],
  },
  {
    id: "box",
    nameKey: "techniqueBox",
    descKey: "techniqueBoxDesc",
    phases: [
      { phase: "inhale", duration: 4 },
      { phase: "hold", duration: 4 },
      { phase: "exhale", duration: 4 },
      { phase: "holdAfterExhale", duration: 4 },
    ],
  },
  {
    id: "simple",
    nameKey: "techniqueSimple",
    descKey: "techniqueSimpleDesc",
    phases: [
      { phase: "inhale", duration: 4 },
      { phase: "exhale", duration: 6 },
    ],
  },
];

const TOTAL_CYCLES = 4;
const CIRCLE_MIN_SCALE = 0.4;
const CIRCLE_MAX_SCALE = 1.0;

// ── Helper: get phase label key ───────────────────
function getPhaseLabel(phase: Phase): string {
  switch (phase) {
    case "inhale":
      return "inhale";
    case "hold":
    case "holdAfterExhale":
      return "hold";
    case "exhale":
      return "exhale";
  }
}

// ── Main Component ────────────────────────────────
export default function BreathingScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation("breathing");

  // State
  const [technique, setTechnique] = useState<TechniqueId>("478");
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(0);
  const [phaseCountdown, setPhaseCountdown] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Refs for timer management
  const phaseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRunningRef = useRef(false);
  const isPausedRef = useRef(false);
  const phaseRemainingRef = useRef(0);

  // Animated values
  const circleScale = useSharedValue(CIRCLE_MIN_SCALE);
  const circleOpacity = useSharedValue(0.3);

  const activeTechnique = TECHNIQUES.find((t) => t.id === technique) ?? TECHNIQUES[0]!;

  // Keep refs in sync
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Animated circle style
  const circleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: circleScale.value }],
    opacity: circleOpacity.value,
  }));

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    };
  }, []);

  // Animate circle for a given phase
  const animateCircle = useCallback(
    (phase: Phase, durationSec: number) => {
      const durationMs = durationSec * 1000;
      const easing = Easing.inOut(Easing.sin);

      switch (phase) {
        case "inhale":
          circleScale.value = withTiming(CIRCLE_MAX_SCALE, {
            duration: durationMs,
            easing,
          });
          circleOpacity.value = withTiming(0.7, {
            duration: durationMs,
            easing,
          });
          break;
        case "hold":
        case "holdAfterExhale":
          // Subtle pulse during hold
          circleScale.value = withSequence(
            withTiming(
              phase === "hold" ? CIRCLE_MAX_SCALE * 1.02 : CIRCLE_MIN_SCALE * 1.02,
              { duration: durationMs / 2, easing },
            ),
            withTiming(
              phase === "hold" ? CIRCLE_MAX_SCALE : CIRCLE_MIN_SCALE,
              { duration: durationMs / 2, easing },
            ),
          );
          break;
        case "exhale":
          circleScale.value = withTiming(CIRCLE_MIN_SCALE, {
            duration: durationMs,
            easing,
          });
          circleOpacity.value = withTiming(0.3, {
            duration: durationMs,
            easing,
          });
          break;
      }
    },
    [circleScale, circleOpacity],
  );

  // Run a single phase with countdown
  const runPhase = useCallback(
    (phaseIndex: number, cycle: number) => {
      if (!isRunningRef.current) return;

      const phases = activeTechnique.phases;
      if (phaseIndex >= phases.length) {
        // End of cycle
        const nextCycle = cycle + 1;
        if (nextCycle >= TOTAL_CYCLES) {
          // Session complete
          setIsRunning(false);
          setIsComplete(true);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return;
        }
        // Start next cycle
        setCurrentCycle(nextCycle);
        setCurrentPhaseIndex(0);
        runPhase(0, nextCycle);
        return;
      }

      const currentPhase = phases[phaseIndex]!;
      setCurrentPhaseIndex(phaseIndex);
      setPhaseCountdown(currentPhase.duration);

      // Haptic feedback on phase transition
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Animate circle
      animateCircle(currentPhase.phase, currentPhase.duration);

      // Countdown timer
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      phaseRemainingRef.current = currentPhase.duration;

      phaseTimerRef.current = setInterval(() => {
        phaseRemainingRef.current -= 1;
        if (phaseRemainingRef.current <= 0) {
          if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
          // Move to next phase
          runPhase(phaseIndex + 1, cycle);
        } else {
          setPhaseCountdown(phaseRemainingRef.current);
        }
      }, 1000);
    },
    [activeTechnique, animateCircle],
  );

  // Start exercise
  const handleStart = useCallback(() => {
    setIsRunning(true);
    setIsPaused(false);
    setIsComplete(false);
    setCurrentCycle(0);
    setCurrentPhaseIndex(0);
    setElapsedSeconds(0);

    isRunningRef.current = true;
    isPausedRef.current = false;

    // Elapsed time tracker
    if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    elapsedTimerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    // Start first phase with a small delay for UX
    setTimeout(() => {
      runPhase(0, 0);
    }, 300);
  }, [runPhase]);

  // Pause/resume
  const handlePauseResume = useCallback(() => {
    if (isPaused) {
      // Resume: restart intervals
      setIsPaused(false);
      isPausedRef.current = false;

      // Restart elapsed timer
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);

      // Restart phase countdown from where it left off
      if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      phaseTimerRef.current = setInterval(() => {
        phaseRemainingRef.current -= 1;
        if (phaseRemainingRef.current <= 0) {
          if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
          runPhase(currentPhaseIndex + 1, currentCycle);
        } else {
          setPhaseCountdown(phaseRemainingRef.current);
        }
      }, 1000);

      // Re-animate from current state
      const phase = activeTechnique.phases[currentPhaseIndex];
      if (phase) {
        animateCircle(phase.phase, phaseCountdown);
      }
    } else {
      // Pause: clear all intervals to save CPU
      setIsPaused(true);
      isPausedRef.current = true;

      if (phaseTimerRef.current) {
        clearInterval(phaseTimerRef.current);
        phaseTimerRef.current = null;
      }
      if (elapsedTimerRef.current) {
        clearInterval(elapsedTimerRef.current);
        elapsedTimerRef.current = null;
      }

      // Stop circle animation at current position
      circleScale.value = withTiming(circleScale.value, { duration: 0 });
      circleOpacity.value = withTiming(circleOpacity.value, { duration: 0 });
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [
    isPaused,
    activeTechnique,
    currentPhaseIndex,
    currentCycle,
    phaseCountdown,
    animateCircle,
    runPhase,
    circleScale,
    circleOpacity,
  ]);

  // Reset when technique changes
  const handleTechniqueChange = useCallback(
    (id: TechniqueId) => {
      if (isRunning) {
        if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
        if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
        setIsRunning(false);
        isRunningRef.current = false;
      }
      setTechnique(id);
      setIsComplete(false);
      setCurrentCycle(0);
      setCurrentPhaseIndex(0);
      setPhaseCountdown(0);
      setElapsedSeconds(0);
      circleScale.value = withTiming(CIRCLE_MIN_SCALE, { duration: 300 });
      circleOpacity.value = withTiming(0.3, { duration: 300 });
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [isRunning, circleScale, circleOpacity],
  );

  // Handle done (from complete screen)
  const handleDone = useCallback(() => {
    router.back();
  }, [router]);

  // Format elapsed time
  const formatElapsed = (secs: number): string => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m > 0) return `${m}${t("minutes")} ${s}${t("seconds")}`;
    return `${s}${t("seconds")}`;
  };

  // Current phase display text
  const currentPhase = activeTechnique.phases[currentPhaseIndex];
  const phaseLabel = currentPhase ? t(getPhaseLabel(currentPhase.phase)) : "";

  // ── Complete State ────────────────────────────────
  if (isComplete) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        {/* Back button */}
        <Pressable
          style={styles.backButton}
          onPress={handleDone}
          accessibilityRole="button"
          accessibilityLabel={t("done")}
        >
          <Ionicons name="close" size={28} color={theme.text} />
        </Pressable>

        <View style={styles.completeContainer}>
          <View
            style={[
              styles.completeIcon,
              { backgroundColor: withOpacity(colors.sage[400], 0.15) },
            ]}
          >
            <Ionicons name="checkmark-circle" size={64} color={colors.sage[400]} />
          </View>

          <Text style={[styles.completeTitle, { color: theme.text }]}>
            {t("sessionComplete")}
          </Text>
          <Text style={[styles.completeDesc, { color: theme.textSecondary }]}>
            {t("sessionCompleteDesc")}
          </Text>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {TOTAL_CYCLES}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {t("cycles")}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {formatElapsed(elapsedSeconds)}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {t("totalTime")}
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.doneButton, { backgroundColor: theme.primary }]}
            onPress={handleDone}
            accessibilityRole="button"
            accessibilityLabel={t("done")}
          >
            <Text style={[styles.doneButtonText, { color: theme.primaryText }]}>
              {t("done")}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ── Main Exercise View ────────────────────────────
  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      {/* Back button */}
      <Pressable
        style={styles.backButton}
        onPress={() => {
          if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
          if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
          router.back();
        }}
        accessibilityRole="button"
        accessibilityLabel={t("done")}
      >
        <Ionicons name="chevron-back" size={28} color={theme.text} />
      </Pressable>

      {/* Title */}
      <Text style={[styles.title, { color: theme.text }]}>{t("title")}</Text>

      {/* Technique selector chips */}
      <View style={styles.chipContainer}>
        {TECHNIQUES.map((tech) => {
          const isActive = technique === tech.id;
          return (
            <Pressable
              key={tech.id}
              style={[
                styles.chip,
                {
                  backgroundColor: isActive
                    ? withOpacity(theme.primary, 0.15)
                    : theme.surfaceVariant,
                  borderColor: isActive ? theme.primary : "transparent",
                  borderWidth: isActive ? 1 : 0,
                },
              ]}
              onPress={() => handleTechniqueChange(tech.id)}
              disabled={isRunning}
              accessibilityRole="button"
              accessibilityLabel={`${t(tech.nameKey)} - ${t(tech.descKey)}`}
              accessibilityState={{ selected: isActive }}
            >
              <Text
                style={[
                  styles.chipTitle,
                  { color: isActive ? theme.primary : theme.text },
                ]}
              >
                {t(tech.nameKey)}
              </Text>
              <Text
                style={[
                  styles.chipDesc,
                  { color: isActive ? theme.primary : theme.textTertiary },
                ]}
              >
                {t(tech.descKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Circle animation area */}
      <View style={styles.circleArea}>
        {/* Outer glow ring */}
        <View
          style={[
            styles.circleGlow,
            {
              borderColor: withOpacity(theme.primary, 0.08),
            },
          ]}
        />

        {/* Animated breathing circle */}
        <Animated.View
          style={[
            styles.circle,
            {
              backgroundColor: withOpacity(theme.primary, 0.2),
              borderColor: withOpacity(theme.primary, 0.4),
              shadowColor: theme.primary,
            },
            circleAnimatedStyle,
          ]}
        />

        {/* Phase text overlay (centered on circle) */}
        <View style={styles.circleTextOverlay}>
          {isRunning && (
            <>
              <Text style={[styles.phaseText, { color: theme.text }]}>
                {phaseLabel}
              </Text>
              <Text style={[styles.countdownText, { color: theme.primary }]}>
                {phaseCountdown}
              </Text>
              <Text style={[styles.cycleText, { color: theme.textTertiary }]}>
                {t("cycle")} {currentCycle + 1} {t("of")} {TOTAL_CYCLES}
              </Text>
            </>
          )}
          {!isRunning && !isComplete && (
            <Text style={[styles.readyText, { color: theme.textSecondary }]}>
              {t(activeTechnique.descKey)}
            </Text>
          )}
        </View>
      </View>

      {/* Phase indicator dots */}
      {isRunning && (
        <View style={styles.phaseDotsContainer}>
          {activeTechnique.phases.map((p, idx) => (
            <View
              key={`${p.phase}-${idx}`}
              style={[
                styles.phaseDot,
                {
                  backgroundColor:
                    idx === currentPhaseIndex
                      ? theme.primary
                      : withOpacity(theme.textTertiary, 0.3),
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Start / Pause / Resume button */}
      <View style={[styles.bottomArea, { paddingBottom: insets.bottom + 24 }]}>
        {!isRunning ? (
          <Pressable
            style={[styles.mainButton, { backgroundColor: theme.primary }]}
            onPress={handleStart}
            accessibilityRole="button"
            accessibilityLabel={t("start")}
          >
            <Ionicons name="play" size={24} color={theme.primaryText} />
            <Text style={[styles.mainButtonText, { color: theme.primaryText }]}>
              {t("start")}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            style={[
              styles.mainButton,
              {
                backgroundColor: isPaused
                  ? theme.primary
                  : theme.surfaceVariant,
              },
            ]}
            onPress={handlePauseResume}
            accessibilityRole="button"
            accessibilityLabel={isPaused ? t("resume") : t("pause")}
          >
            <Ionicons
              name={isPaused ? "play" : "pause"}
              size={24}
              color={isPaused ? theme.primaryText : theme.text}
            />
            <Text
              style={[
                styles.mainButtonText,
                { color: isPaused ? theme.primaryText : theme.text },
              ]}
            >
              {isPaused ? t("resume") : t("pause")}
            </Text>
          </Pressable>
        )}

        {/* Elapsed time */}
        {isRunning && (
          <Text style={[styles.elapsedText, { color: theme.textTertiary }]}>
            {formatElapsed(elapsedSeconds)}
          </Text>
        )}
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────
const CIRCLE_SIZE = 220;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backButton: {
    position: "absolute",
    top: 0,
    left: 12,
    zIndex: 10,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 16,
    marginBottom: 16,
  },
  // Technique chips
  chipContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  chip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  chipTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  chipDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  // Circle animation area
  circleArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  circleGlow: {
    position: "absolute",
    width: CIRCLE_SIZE + 40,
    height: CIRCLE_SIZE + 40,
    borderRadius: (CIRCLE_SIZE + 40) / 2,
    borderWidth: 1,
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 8,
  },
  circleTextOverlay: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  phaseText: {
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: 1,
  },
  countdownText: {
    fontSize: 48,
    fontWeight: "bold",
    marginTop: 4,
  },
  cycleText: {
    fontSize: 13,
    marginTop: 8,
  },
  readyText: {
    fontSize: 16,
  },
  // Phase indicator dots
  phaseDotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
  },
  phaseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  // Bottom area
  bottomArea: {
    alignItems: "center",
    paddingHorizontal: 20,
    gap: 12,
  },
  mainButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    height: 56,
    borderRadius: 16,
  },
  mainButtonText: {
    fontSize: 18,
    fontWeight: "600",
  },
  elapsedText: {
    fontSize: 13,
  },
  // Complete state
  completeContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  completeIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  completeTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
    textAlign: "center",
  },
  completeDesc: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    marginBottom: 40,
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 13,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  doneButton: {
    width: "100%",
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  doneButtonText: {
    fontSize: 18,
    fontWeight: "600",
  },
});
