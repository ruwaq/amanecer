import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Audio } from "expo-av";

import { colors } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../../shared/theme/ThemeProvider";

interface VoicePlayerProps {
  uri: string;
}

export function VoicePlayer({ uri }: VoicePlayerProps) {
  const theme = useTheme();
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        void soundRef.current.unloadAsync();
      }
    };
  }, []);

  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const togglePlayback = useCallback(async () => {
    try {
      setError(null);

      if (isPlaying && soundRef.current) {
        await soundRef.current.stopAsync();
        setIsPlaying(false);
        setPosition(0);
        return;
      }

      // Unload previous sound
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound, status } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
        (playbackStatus) => {
          if (playbackStatus.isLoaded) {
            setPosition(
              Math.floor((playbackStatus.positionMillis ?? 0) / 1000),
            );
            if (playbackStatus.didJustFinish) {
              setIsPlaying(false);
              setPosition(0);
            }
          }
        },
      );

      soundRef.current = sound;
      setIsPlaying(true);

      if (status.isLoaded && status.durationMillis) {
        setDuration(Math.floor(status.durationMillis / 1000));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al reproducir";
      setError(message);
      setIsPlaying(false);
    }
  }, [uri, isPlaying]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: withOpacity(theme.accent, 0.06),
          borderColor: withOpacity(theme.accent, 0.2),
        },
      ]}
    >
      <Pressable
        onPress={() => void togglePlayback()}
        accessibilityRole="button"
        accessibilityLabel={
          isPlaying ? "Detener nota de voz" : "Reproducir nota de voz"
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

      <Text style={[styles.timeText, { color: theme.textSecondary }]}>
        {isPlaying ? formatTime(position) : formatTime(duration)}
      </Text>

      {error ? (
        <Ionicons name="alert-circle" size={16} color={colors.error} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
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
  timeText: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
});
