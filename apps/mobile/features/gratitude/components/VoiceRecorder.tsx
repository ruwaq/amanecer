import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";

import { colors } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../../shared/theme/ThemeProvider";
import { useVoiceRecording } from "../hooks/useVoiceRecording";

interface VoiceRecorderProps {
  onRecorded: (uri: string | null) => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function VoiceRecorder({ onRecorded }: VoiceRecorderProps) {
  const theme = useTheme();
  const {
    state,
    duration,
    uri,
    isPlaying,
    permissionDenied,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    playRecording,
    stopPlayback,
    deleteRecording,
  } = useVoiceRecording();

  // Pulsing animation for recording indicator
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (state === "recording") {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.4,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
    pulseAnim.setValue(1);
    return undefined;
  }, [state, pulseAnim]);

  // Notify parent when recording URI changes
  useEffect(() => {
    onRecorded(uri);
  }, [uri, onRecorded]);

  const handleStartRecording = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await startRecording();
  };

  const handleStopRecording = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await stopRecording();
  };

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    deleteRecording();
  };

  // Permission denied state
  if (permissionDenied) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: withOpacity(theme.surfaceVariant, 0.5) },
        ]}
      >
        <Ionicons
          name="mic-off-outline"
          size={22}
          color={theme.textTertiary}
        />
        <Text style={[styles.permissionText, { color: theme.textTertiary }]}>
          Permiso de micrófono denegado
        </Text>
      </View>
    );
  }

  // Idle state: show record button
  if (state === "idle") {
    return (
      <Pressable
        onPress={() => void handleStartRecording()}
        accessibilityRole="button"
        accessibilityLabel="Grabar nota de voz"
        style={[
          styles.container,
          { backgroundColor: withOpacity(theme.surfaceVariant, 0.5) },
        ]}
      >
        <View
          style={[
            styles.micButton,
            { backgroundColor: withOpacity(theme.primary, 0.15) },
          ]}
        >
          <Ionicons name="mic" size={20} color={theme.primary} />
        </View>
        <Text style={[styles.idleLabel, { color: theme.textSecondary }]}>
          Grabar nota de voz
        </Text>
      </Pressable>
    );
  }

  // Recording / Paused state
  if (state === "recording" || state === "paused") {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: withOpacity(colors.error, 0.06),
            borderColor: withOpacity(colors.error, 0.2),
            borderWidth: 1,
          },
        ]}
      >
        <View style={styles.recordingRow}>
          {/* Pulsing red dot */}
          <Animated.View
            style={[
              styles.recordingDot,
              {
                backgroundColor: colors.error,
                opacity: state === "recording" ? pulseAnim : 0.5,
              },
            ]}
          />
          <Text style={[styles.durationText, { color: theme.text }]}>
            {formatDuration(duration)}
          </Text>
          <Text style={[styles.recordingLabel, { color: theme.textSecondary }]}>
            {state === "recording" ? "Grabando..." : "Pausado"}
          </Text>
        </View>

        <View style={styles.controlsRow}>
          {/* Pause / Resume */}
          <Pressable
            onPress={() =>
              void (state === "recording"
                ? pauseRecording()
                : resumeRecording())
            }
            accessibilityRole="button"
            accessibilityLabel={
              state === "recording" ? "Pausar grabación" : "Reanudar grabación"
            }
            style={[
              styles.controlButton,
              { backgroundColor: withOpacity(theme.textSecondary, 0.12) },
            ]}
          >
            <Ionicons
              name={state === "recording" ? "pause" : "play"}
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>

          {/* Stop */}
          <Pressable
            onPress={() => void handleStopRecording()}
            accessibilityRole="button"
            accessibilityLabel="Detener grabación"
            style={[
              styles.stopButton,
              { backgroundColor: colors.error },
            ]}
          >
            <Ionicons name="stop" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    );
  }

  // Recorded state: show playback controls
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: withOpacity(theme.accent, 0.06),
          borderColor: withOpacity(theme.accent, 0.2),
          borderWidth: 1,
        },
      ]}
    >
      <View style={styles.recordedRow}>
        {/* Play / Stop */}
        <Pressable
          onPress={() => void (isPlaying ? stopPlayback() : playRecording())}
          accessibilityRole="button"
          accessibilityLabel={
            isPlaying ? "Detener reproducción" : "Reproducir nota de voz"
          }
          style={[
            styles.playButton,
            { backgroundColor: withOpacity(theme.accent, 0.15) },
          ]}
        >
          <Ionicons
            name={isPlaying ? "stop" : "play"}
            size={20}
            color={theme.accent}
          />
        </Pressable>

        {/* Simple waveform bars */}
        <View style={styles.waveformContainer}>
          {Array.from({ length: 16 }).map((_, i) => {
            // Generate a pseudo-waveform pattern
            const heights = [0.3, 0.5, 0.7, 0.9, 0.6, 0.8, 1, 0.7, 0.5, 0.9, 0.6, 0.4, 0.8, 0.6, 0.3, 0.5];
            const height = (heights[i] ?? 0.5) * 20;
            return (
              <View
                key={i}
                style={[
                  styles.waveformBar,
                  {
                    height,
                    backgroundColor: isPlaying
                      ? theme.accent
                      : withOpacity(theme.accent, 0.4),
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Duration */}
        <Text style={[styles.recordedDuration, { color: theme.textSecondary }]}>
          {formatDuration(duration)}
        </Text>

        {/* Delete */}
        <Pressable
          onPress={handleDelete}
          accessibilityRole="button"
          accessibilityLabel="Eliminar nota de voz"
          style={[
            styles.deleteButton,
            { backgroundColor: withOpacity(colors.error, 0.1) },
          ]}
        >
          <Ionicons name="trash-outline" size={18} color={colors.error} />
        </Pressable>
      </View>

      {/* Error display */}
      {error ? (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "column",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  // Idle
  micButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  idleLabel: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  // Permission denied
  permissionText: {
    fontSize: 14,
    flex: 1,
  },
  // Recording
  recordingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  durationText: {
    fontSize: 18,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  recordingLabel: {
    fontSize: 13,
    flex: 1,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    justifyContent: "flex-end",
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  stopButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  // Recorded
  recordedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  waveformContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    flex: 1,
    height: 24,
  },
  waveformBar: {
    width: 3,
    borderRadius: 1.5,
  },
  recordedDuration: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    fontSize: 12,
  },
});
