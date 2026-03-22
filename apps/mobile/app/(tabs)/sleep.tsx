import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { colors } from "@amanecer/ui";
import { formatTime, withOpacity } from "@amanecer/shared-utils";

import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

const DAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"];

export default function SleepScreen() {
  const theme = useTheme();
  const router = useRouter();
  const alarms = useSleepStore((s) => s.alarms);
  const nextAlarm = useSleepStore((s) => s.nextAlarm);
  const isTracking = useSleepStore((s) => s.isTracking);
  const isLoading = useSleepStore((s) => s.isLoading);
  const error = useSleepStore((s) => s.error);
  const init = useSleepStore((s) => s.init);
  const toggleAlarm = useSleepStore((s) => s.toggleAlarm);
  const startTracking = useSleepStore((s) => s.startTracking);
  const stopTracking = useSleepStore((s) => s.stopTracking);

  useEffect(() => {
    void init();
  }, [init]);

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Sueño" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Cargando alarmas...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Sueño" />
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {/* Header */}
      <ScreenHeader title="Sueño" />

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
          isTracking && { backgroundColor: withOpacity(theme.primary, 0.08) },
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
      <SectionTitle
        title="Alarmas"
        action={
          <Pressable
            onPress={() => router.push("/alarm/create")}
            accessibilityRole="button"
            accessibilityLabel="Crear nueva alarma"
            style={styles.addButton}
          >
            <Ionicons name="add-circle-outline" size={28} color={theme.primary} />
          </Pressable>
        }
      />

      {alarms.length === 0 ? (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="alarm-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
            No tienes alarmas configuradas. Presiona + para crear una.
          </Text>
        </Card>
      ) : (
        alarms.map((alarm) => (
          <Pressable
            key={alarm.id}
            onPress={() => router.push(`/alarm/${alarm.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Alarma ${formatTime(alarm.hour, alarm.minute)}, ${alarm.label}, ${alarm.enabled ? "activada" : "desactivada"}`}
          >
          <Card style={styles.alarmCard}>
            <View style={styles.alarmRow}>
              <View style={styles.alarmTimeContainer}>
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
                  numberOfLines={1}
                >
                  {alarm.label}
                </Text>
              </View>
              <Switch
                value={alarm.enabled}
                onValueChange={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  void toggleAlarm(alarm.id);
                }}
                trackColor={{ false: theme.surfaceVariant, true: withOpacity(theme.primary, 0.38) }}
                thumbColor={alarm.enabled ? theme.primary : theme.textTertiary}
                accessibilityLabel={`Alarma ${alarm.label} ${alarm.enabled ? "activada" : "desactivada"}`}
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
                          ? withOpacity(theme.primary, 0.12)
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
          </Pressable>
        ))
      )}

      {/* Last Night Summary (placeholder) */}
      <SectionTitle title="Anoche" />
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
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 80,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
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
  addButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  dayBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
