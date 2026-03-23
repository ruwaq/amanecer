import { Ionicons } from "@expo/vector-icons";
import * as Brightness from "expo-brightness";
import { useKeepAwake } from "expo-keep-awake";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "@amanecer/ui";
import { formatDuration, withOpacity } from "@amanecer/shared-utils";
import type { SleepPhaseType } from "@amanecer/shared-types";
import { useTranslation } from "react-i18next";

import { useSleepTracking } from "../../features/sleep/hooks/useSleepTracking";
import {
  ambientSoundService,
  type AmbientSoundId,
} from "../../features/sleep/services/ambientSoundService";

// ── Night-mode colors from tokens ─────────────────
const NIGHT_BG = colors.black;
const CLOCK_COLOR = colors.amber[500];
const CLOCK_DIM = withOpacity(colors.amber[500], 0.6);
const PHASE_COLORS: Record<SleepPhaseType, string> = {
  deep: colors.lavender[800],
  light: colors.lavender[700],
  rem: colors.lavender[500],
  wake: colors.neutral[500],
};
// Phase labels are resolved via t() inside the component

// ── Movement bar graph data ───────────────────────
type BarSample = { phase: SleepPhaseType; timestamp: number };
const MAX_BARS = 30;

export default function TrackingScreen() {
  useKeepAwake();

  // Dim screen to minimum for AMOLED night mode
  useEffect(() => {
    let originalBrightness = 0.5;

    async function dimScreen() {
      try {
        originalBrightness = await Brightness.getBrightnessAsync();
        await Brightness.setBrightnessAsync(0.01);
      } catch {
        // Brightness API may not be available on all devices
      }
    }

    async function restoreBrightness() {
      try {
        await Brightness.setBrightnessAsync(originalBrightness);
      } catch {
        // Ignore errors on restore
      }
    }

    dimScreen();
    return () => {
      restoreBrightness();
    };
  }, []);

  const router = useRouter();
  const { t } = useTranslation("sleep");
  const { t: tc } = useTranslation("common");

  const PHASE_LABELS: Record<SleepPhaseType, string> = {
    deep: t("phaseDeep"),
    light: t("phaseLight"),
    rem: t("phaseRem"),
    wake: t("phaseWake"),
  };
  const {
    isTracking,
    elapsedTime,
    currentPhase,
    startTracking,
    stopTracking,
  } = useSleepTracking();

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [recentBars, setRecentBars] = useState<BarSample[]>([]);
  const barIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Ambient sounds
  const [activeAmbientId, setActiveAmbientId] = useState<AmbientSoundId | null>(null);
  const ambientSounds = ambientSoundService.getAvailableSounds();

  // Stop ambient sound on unmount
  useEffect(() => {
    return () => {
      void ambientSoundService.stop();
    };
  }, []);

  const toggleAmbientSound = useCallback(async (soundId: AmbientSoundId) => {
    if (activeAmbientId === soundId) {
      await ambientSoundService.stop();
      setActiveAmbientId(null);
    } else {
      await ambientSoundService.play(soundId, 0.5);
      setActiveAmbientId(soundId);
    }
  }, [activeAmbientId]);

  // Update clock every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Collect bar samples every minute while tracking
  useEffect(() => {
    if (isTracking && currentPhase) {
      barIntervalRef.current = setInterval(() => {
        setRecentBars((prev) => {
          const next = [
            ...prev,
            { phase: currentPhase, timestamp: Date.now() },
          ];
          // Keep only the last MAX_BARS samples
          return next.slice(-MAX_BARS);
        });
      }, 60_000);

      // Add initial sample
      setRecentBars((prev) => [
        ...prev,
        { phase: currentPhase, timestamp: Date.now() },
      ]);
    }

    return () => {
      if (barIntervalRef.current) {
        clearInterval(barIntervalRef.current);
        barIntervalRef.current = null;
      }
    };
  }, [isTracking, currentPhase]);

  // Start tracking when screen opens
  useEffect(() => {
    let mounted = true;

    const start = async () => {
      try {
        await startTracking();
      } catch {
        if (mounted) {
          Alert.alert(
            "Error",
            t("trackingError"),
            [{ text: "OK", onPress: () => router.back() }],
          );
        }
      }
    };

    void start();

    return () => {
      mounted = false;
    };
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStop = useCallback(() => {
    Alert.alert(
      t("stopTrackingTitle"),
      t("stopTrackingMessage"),
      [
        { text: tc("cancel"), style: "cancel" },
        {
          text: tc("stop"),
          style: "destructive",
          onPress: async () => {
            try {
              const sessionId = await stopTracking();
              if (sessionId) {
                router.replace(`/sleep/report/${sessionId}`);
              } else {
                router.back();
              }
            } catch {
              router.back();
            }
          },
        },
      ],
    );
  }, [stopTracking, router]);

  // Format time as HH:MM
  const hours = currentTime.getHours().toString().padStart(2, "0");
  const minutes = currentTime.getMinutes().toString().padStart(2, "0");

  // Bar heights based on phase type
  const getBarHeight = (phase: SleepPhaseType): number => {
    switch (phase) {
      case "deep":
        return 40;
      case "light":
        return 28;
      case "rem":
        return 34;
      case "wake":
        return 14;
    }
  };

  return (
    <View style={styles.container}>
      {/* Clock */}
      <View style={styles.clockSection}>
        <Text style={styles.clockText}>
          {hours}
          <Text style={styles.clockColon}>:</Text>
          {minutes}
        </Text>
      </View>

      {/* Tracking info */}
      <View style={styles.infoSection}>
        {isTracking && (
          <Text style={styles.elapsedText}>
            {t("tracking", { duration: formatDuration(elapsedTime) })}
          </Text>
        )}

        {/* Current phase indicator */}
        {currentPhase && (
          <View style={styles.phaseRow}>
            <View
              style={[
                styles.phaseDot,
                { backgroundColor: PHASE_COLORS[currentPhase] },
              ]}
            />
            <Text style={styles.phaseText}>
              {PHASE_LABELS[currentPhase]}
            </Text>
          </View>
        )}
      </View>

      {/* Movement graph - simple bars */}
      <View style={styles.graphSection}>
        <View style={styles.graphContainer}>
          {recentBars.map((bar, index) => (
            <View
              key={`${bar.timestamp}-${index}`}
              style={[
                styles.bar,
                {
                  height: getBarHeight(bar.phase),
                  backgroundColor: withOpacity(
                    PHASE_COLORS[bar.phase],
                    0.7,
                  ),
                },
              ]}
            />
          ))}
          {/* Fill remaining space with empty bars */}
          {Array.from({ length: Math.max(0, MAX_BARS - recentBars.length) }).map(
            (_, index) => (
              <View
                key={`empty-${index}`}
                style={[
                  styles.bar,
                  {
                    height: 4,
                    backgroundColor: withOpacity(colors.neutral[700], 0.3),
                  },
                ]}
              />
            ),
          )}
        </View>
        <Text style={styles.graphLabel}>{t("last30min")}</Text>
      </View>

      {/* Ambient sounds */}
      <View style={styles.ambientSection}>
        <Text style={styles.ambientLabel}>{t("ambientSounds")}</Text>
        <View style={styles.ambientRow}>
          {ambientSounds.map((sound) => {
            const isActive = activeAmbientId === sound.id;
            return (
              <Pressable
                key={sound.id}
                onPress={() => void toggleAmbientSound(sound.id)}
                accessibilityRole="button"
                accessibilityLabel={t(sound.nameKey)}
                accessibilityState={{ selected: isActive }}
                style={({ pressed }) => [
                  styles.ambientButton,
                  isActive && styles.ambientButtonActive,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Ionicons
                  name={sound.icon as keyof typeof Ionicons.glyphMap}
                  size={20}
                  color={isActive ? CLOCK_COLOR : CLOCK_DIM}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Stop button */}
      <View style={styles.bottomSection}>
        <Pressable
          onPress={handleStop}
          accessibilityRole="button"
          accessibilityLabel={t("stopTrackingAccessibility")}
          style={({ pressed }) => [
            styles.stopButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="stop-circle-outline" size={24} color={CLOCK_DIM} />
          <Text style={styles.stopText}>{t("stopTracking")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NIGHT_BG,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  clockSection: {
    alignItems: "center",
    marginTop: 80,
  },
  clockText: {
    fontSize: 96,
    fontWeight: "200",
    color: CLOCK_COLOR,
    letterSpacing: -4,
  },
  clockColon: {
    color: CLOCK_DIM,
  },
  infoSection: {
    alignItems: "center",
    marginTop: 24,
    gap: 12,
  },
  elapsedText: {
    fontSize: 16,
    color: CLOCK_DIM,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  phaseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  phaseText: {
    fontSize: 14,
    color: withOpacity(colors.neutral[300], 0.7),
  },
  graphSection: {
    marginTop: 48,
    alignItems: "center",
  },
  graphContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 50,
    gap: 2,
  },
  bar: {
    width: 6,
    borderRadius: 3,
  },
  graphLabel: {
    fontSize: 12,
    color: withOpacity(colors.neutral[500], 0.5),
    marginTop: 8,
  },
  ambientSection: {
    marginTop: 40,
    alignItems: "center",
    gap: 10,
  },
  ambientLabel: {
    fontSize: 12,
    color: withOpacity(colors.neutral[500], 0.5),
  },
  ambientRow: {
    flexDirection: "row",
    gap: 12,
  },
  ambientButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: withOpacity(colors.neutral[500], 0.3),
    alignItems: "center",
    justifyContent: "center",
  },
  ambientButtonActive: {
    borderColor: CLOCK_COLOR,
    backgroundColor: withOpacity(CLOCK_COLOR, 0.15),
  },
  bottomSection: {
    position: "absolute",
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  stopButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: withOpacity(colors.neutral[500], 0.3),
  },
  stopText: {
    fontSize: 16,
    color: CLOCK_DIM,
    fontWeight: "500",
  },
});
