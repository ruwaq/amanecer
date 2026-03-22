import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { formatTime } from "@amanecer/shared-utils";

// Temporary demo data
const DEMO_ALARMS = [
  {
    id: "1",
    userId: "demo",
    hour: 7,
    minute: 0,
    enabled: true,
    label: "Trabajo",
    daysOfWeek: [1, 2, 3, 4, 5],
    soundUri: null,
    vibrate: true,
    captchaType: "affirmation_write" as const,
    smartWakeWindow: 30,
    gradualVolume: true,
    gradualVolumeMinutes: 5,
    snoozeDuration: 9,
    maxSnoozes: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "2",
    userId: "demo",
    hour: 9,
    minute: 30,
    enabled: false,
    label: "Fin de semana",
    daysOfWeek: [0, 6],
    soundUri: null,
    vibrate: true,
    captchaType: "affirmation_speak" as const,
    smartWakeWindow: 30,
    gradualVolume: true,
    gradualVolumeMinutes: 5,
    snoozeDuration: 9,
    maxSnoozes: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const DAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"];

export default function SleepScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [alarms, setAlarms] = useState(DEMO_ALARMS);
  const isTracking = useSleepStore((s) => s.isTracking);
  const startTracking = useSleepStore((s) => s.startTracking);
  const stopTracking = useSleepStore((s) => s.stopTracking);

  const nextAlarm = alarms.find((a) => a.enabled);
  const toggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    );
  };

  return (
    <ScreenContainer>
      {/* Header */}
      <Text style={[styles.header, { color: theme.text }]}>Sueño</Text>

      {/* Next Alarm Card */}
      {nextAlarm && (
        <Card variant="elevated" style={styles.nextAlarmCard}>
          <Text style={[styles.nextLabel, { color: theme.textSecondary }]}>
            Próxima alarma
          </Text>
          <Text style={[styles.nextTime, { color: theme.primary }]}>
            {formatTime(nextAlarm.hour, nextAlarm.minute)}
          </Text>
          <View style={styles.nextDetails}>
            <Ionicons name="sunny-outline" size={16} color={theme.textSecondary} />
            <Text style={[styles.nextDetailText, { color: theme.textSecondary }]}>
              Despertar con afirmación • Smart alarm {nextAlarm.smartWakeWindow}min
            </Text>
          </View>
        </Card>
      )}

      {/* Sleep Tracking Button */}
      <Card
        variant={isTracking ? "default" : "outlined"}
        style={[
          styles.trackingCard,
          isTracking && { backgroundColor: theme.primary + "15" },
        ]}
      >
        <View style={styles.trackingRow}>
          <View style={styles.trackingInfo}>
            <Ionicons
              name={isTracking ? "radio" : "bed-outline"}
              size={24}
              color={isTracking ? theme.primary : theme.textSecondary}
            />
            <View style={styles.trackingText}>
              <Text style={[styles.trackingTitle, { color: theme.text }]}>
                {isTracking ? "Rastreando sueño..." : "Rastreo de sueño"}
              </Text>
              <Text style={[styles.trackingSubtitle, { color: theme.textSecondary }]}>
                {isTracking ? "Acelerómetro activo" : "Coloca el teléfono en la cama"}
              </Text>
            </View>
          </View>
          <Button
            title={isTracking ? "Parar" : "Iniciar"}
            variant={isTracking ? "secondary" : "primary"}
            size="sm"
            onPress={isTracking ? stopTracking : startTracking}
          />
        </View>
      </Card>

      {/* Alarms List */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Alarmas</Text>
        <Pressable>
          <Ionicons name="add-circle-outline" size={28} color={theme.primary} />
        </Pressable>
      </View>

      {alarms.map((alarm) => (
        <Card key={alarm.id} style={styles.alarmCard}>
          <View style={styles.alarmRow}>
            <Pressable
              style={styles.alarmTimeContainer}
              onPress={() => router.push("/(modals)/alarm-dismiss")}
            >
              <Text
                style={[
                  styles.alarmTime,
                  {
                    color: alarm.enabled ? theme.text : theme.textTertiary,
                  },
                ]}
              >
                {formatTime(alarm.hour, alarm.minute)}
              </Text>
              <Text
                style={[
                  styles.alarmLabel,
                  { color: alarm.enabled ? theme.textSecondary : theme.textTertiary },
                ]}
              >
                {alarm.label}
              </Text>
            </Pressable>
            <Switch
              value={alarm.enabled}
              onValueChange={() => toggleAlarm(alarm.id)}
              trackColor={{ false: theme.surfaceVariant, true: theme.primary + "60" }}
              thumbColor={alarm.enabled ? theme.primary : theme.textTertiary}
            />
          </View>

          {/* Days of week */}
          <View style={styles.daysRow}>
            {DAY_LABELS.map((day, index) => {
              const isActive = alarm.daysOfWeek.includes(index);
              return (
                <View
                  key={day}
                  style={[
                    styles.dayBadge,
                    {
                      backgroundColor: isActive
                        ? theme.primary + "20"
                        : "transparent",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: isActive ? theme.primary : theme.textTertiary,
                        fontWeight: isActive ? "700" : "400",
                      },
                    ]}
                  >
                    {day}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Captcha type */}
          <View style={styles.captchaRow}>
            <Ionicons name="lock-closed-outline" size={14} color={theme.textTertiary} />
            <Text style={[styles.captchaText, { color: theme.textTertiary }]}>
              {alarm.captchaType === "affirmation_write"
                ? "Escribir afirmación"
                : "Decir afirmación en voz alta"}
            </Text>
          </View>
        </Card>
      ))}

      {/* Last Night Summary (placeholder) */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Anoche</Text>
      </View>
      <Card variant="outlined" style={styles.emptyCard}>
        <Ionicons name="moon-outline" size={40} color={theme.textTertiary} />
        <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
          Inicia el rastreo esta noche para ver tu resumen aquí
        </Text>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    fontSize: 30,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 20,
  },
  nextAlarmCard: {
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 28,
  },
  nextLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  nextTime: {
    fontSize: 56,
    fontWeight: "bold",
    letterSpacing: -2,
  },
  nextDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  nextDetailText: {
    fontSize: 13,
  },
  trackingCard: {
    marginBottom: 24,
  },
  trackingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  trackingInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  trackingText: {
    flex: 1,
  },
  trackingTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  trackingSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  alarmCard: {
    marginBottom: 12,
  },
  alarmRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  alarmTimeContainer: {
    flex: 1,
  },
  alarmTime: {
    fontSize: 36,
    fontWeight: "bold",
    letterSpacing: -1,
  },
  alarmLabel: {
    fontSize: 14,
    marginTop: 2,
  },
  daysRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 12,
  },
  dayBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    fontSize: 13,
  },
  captchaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  captchaText: {
    fontSize: 12,
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
  },
});
