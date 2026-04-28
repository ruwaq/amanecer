import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@amanecer/ui";

import { Preferences } from "../services/storage";

const LOCK_DELAY_MS = 3000; // Lock after 3 seconds in background

export function AppLock({ children }: { children: React.ReactNode }) {
  const [isLocked, setIsLocked] = useState(false);
  const [authFailed, setAuthFailed] = useState(false);
  const backgroundTime = useRef<number>(0);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (!Preferences.getAppLockEnabled()) return;

      if (nextState === "background" || nextState === "inactive") {
        backgroundTime.current = Date.now();
      } else if (nextState === "active") {
        const elapsed = Date.now() - backgroundTime.current;
        if (elapsed > LOCK_DELAY_MS && backgroundTime.current > 0) {
          setIsLocked(true);
          setAuthFailed(false);
        }
      }
    });

    return () => subscription.remove();
  }, []);

  const authenticate = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Desbloquea Amanecer",
        fallbackLabel: "Usar PIN",
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsLocked(false);
        setAuthFailed(false);
      } else {
        setAuthFailed(true);
      }
    } catch {
      setAuthFailed(true);
    }
  };

  if (isLocked) {
    return (
      <View style={styles.container}>
        <Ionicons name="lock-closed" size={48} color={colors.amber[500]} />
        <Text style={styles.title}>Amanecer</Text>
        <Text style={styles.subtitle}>
          {authFailed ? "Intenta de nuevo" : "Toca para desbloquear"}
        </Text>
        <Pressable
          style={styles.unlockButton}
          onPress={() => void authenticate()}
          accessibilityRole="button"
          accessibilityLabel="Desbloquear con biometrico"
        >
          <Ionicons name="finger-print" size={32} color={colors.amber[500]} />
        </Pressable>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.amber[500],
    marginTop: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#888",
  },
  unlockButton: {
    marginTop: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
});
