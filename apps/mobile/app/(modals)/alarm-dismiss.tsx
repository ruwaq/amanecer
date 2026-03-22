import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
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

import { withOpacity } from "@amanecer/shared-utils";
import { useTranslation } from "react-i18next";

import { Button } from "../../shared/components/Button";
import { colors } from "@amanecer/ui";

const TARGET_AFFIRMATION = "Cada día me acerco más a la persona que quiero ser";

export default function AlarmDismissScreen() {
  const router = useRouter();
  const { t: _t } = useTranslation("sleep");
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [dismissed, setDismissed] = useState(false);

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

  const handleSubmit = () => {
    const normalizedInput = normalize(input);
    const normalizedTarget = normalize(TARGET_AFFIRMATION);

    if (normalizedInput === normalizedTarget) {
      // Success!
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDismissed(true);
      setTimeout(() => router.back(), 1500);
    } else {
      // Wrong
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

  if (dismissed) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Animated.View style={pulseStyle}>
          <Ionicons name="checkmark-circle" size={80} color={colors.sage[400]} />
        </Animated.View>
        <Text style={styles.successText}>Buenos días</Text>
        <Text style={styles.successSub}>Que sea un gran día</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Time */}
      <Animated.Text
        style={[styles.time, pulseStyle]}
        accessibilityRole="text"
        accessibilityLabel={`Hora actual: ${timeString}`}
      >
        {timeString}
      </Animated.Text>

      {/* Affirmation to write */}
      <Text style={styles.instruction}>
        Escribe esta afirmación para apagar la alarma
      </Text>
      <Text style={styles.affirmation}>"{TARGET_AFFIRMATION}"</Text>

      {/* Input */}
      <Animated.View style={[styles.inputContainer, shakeStyle]}>
        <TextInput
          style={[
            styles.input,
            attempts > 0 && { borderColor: withOpacity(colors.amber[500], 0.38) },
          ]}
          placeholder="Escribe aquí..."
          placeholderTextColor="#666"
          value={input}
          onChangeText={setInput}
          multiline
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Escribe la afirmación para apagar la alarma"
        />
      </Animated.View>

      {/* Hint after failed attempts */}
      {attempts > 0 && (
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {attempts === 1
            ? "Casi... revisa bien las palabras"
            : `Intento ${attempts + 1} — copia la afirmación exactamente`}
        </Text>
      )}

      {/* Submit */}
      <Button
        title="Apagar alarma"
        onPress={handleSubmit}
        size="lg"
        disabled={input.trim().length < 10}
        style={styles.submitButton}
      />

      {/* Progress indicator */}
      <View
        style={styles.progress}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.min(Math.round((input.length / TARGET_AFFIRMATION.length) * 100), 100),
        }}
      >
        <View style={[styles.progressBar, { width: `${Math.min((input.length / TARGET_AFFIRMATION.length) * 100, 100)}%` }]} />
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
});
