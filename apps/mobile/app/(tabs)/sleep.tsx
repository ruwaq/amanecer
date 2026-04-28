import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { colors } from "@amanecer/ui";
import { formatDuration, formatTime, withOpacity } from "@amanecer/shared-utils";

import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { SleepCharts } from "../../features/sleep/components/SleepCharts";
import { alarmSchedulerService } from "../../features/sleep/services/alarmSchedulerService";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function SleepScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="sleep" theme={theme}>
      <SleepScreenContent />
    </FeatureErrorBoundary>
  );
}

function SleepScreenContent() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("sleep");
  const { t: tc } = useTranslation("common");
  const alarms = useSleepStore((s) => s.alarms);
  const nextAlarm = useSleepStore((s) => s.nextAlarm);
  const isLoading = useSleepStore((s) => s.isLoading);
  const error = useSleepStore((s) => s.error);
  const init = useSleepStore((s) => s.init);
  const toggleAlarm = useSleepStore((s) => s.toggleAlarm);
  const sessions = useSleepStore((s) => s.sessions);

  useEffect(() => {
    void init();
  }, [init]);

  // Refresh data when tab gains focus
  useFocusEffect(
    useCallback(() => {
      void init();
    }, [init]),
  );

  const handleStartTracking = () => {
    router.push("/sleep/tracking");
  };

  // Score color
  const getScoreColor = (score: number): string => {
    if (score < 50) return colors.error;
    if (score < 75) return colors.warning;
    return colors.success;
  };

  // Format date for session cards
  const formatSessionDate = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return tc("today");
    if (days === 1) return tc("yesterday");
    if (days < 7) return tc("daysAgo", { count: days });

    const d = date.getDate().toString().padStart(2, "0");
    const m = (date.getMonth() + 1).toString().padStart(2, "0");
    return `${d}/${m}`;
  };

  const dayLabels = useMemo(
    () => (tc("dayLabels", { returnObjects: true }) as string[] | undefined) ?? [],
    [tc],
  );

  const trackColor = useMemo(
    () => ({ false: theme.surfaceVariant, true: withOpacity(theme.primary, 0.38) }),
    [theme.surfaceVariant, theme.primary],
  );

  const INITIAL_SESSIONS = 10;
  const [sessionsLimit, setSessionsLimit] = useState(INITIAL_SESSIONS);
  const displaySessions = useMemo(
    () => sessions.slice(0, sessionsLimit),
    [sessions, sessionsLimit],
  );
  const hasMoreSessions = sessions.length > sessionsLimit;
  const handleShowMore = useCallback(() => {
    setSessionsLimit((prev) => prev + INITIAL_SESSIONS);
  }, []);

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {tc("loading")}
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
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
      <ScreenHeader title={t("title")} />

      {/* Next Alarm Card */}
      {nextAlarm && (
        <Card variant="elevated" style={styles.nextAlarmCard}>
          <Text style={[styles.nextLabel, { color: theme.textSecondary }]}>
            {t("nextAlarm")}
          </Text>
          <Text style={[styles.nextTime, { color: theme.primary }]}>
            {formatTime(nextAlarm.hour, nextAlarm.minute)}
          </Text>
          <View style={styles.nextDetails}>
            <Ionicons name="sunny-outline" size={16} color={theme.textSecondary} importantForAccessibility="no" />
            <Text style={[styles.nextDetailText, { color: theme.textSecondary }]}>
              {t("smartAlarmDetail", { minutes: nextAlarm.smartWakeWindow })}
            </Text>
          </View>
        </Card>
      )}

      {/* Sleep Tracking Button */}
      <Card variant="outlined" style={styles.trackingCard}>
        <View style={styles.trackingRow}>
          <View style={styles.trackingInfo}>
            <Ionicons
              name="bed-outline"
              size={24}
              color={theme.textSecondary}
            />
            <View style={styles.trackingText}>
              <Text style={[styles.trackingTitle, { color: theme.text }]}>
                {t("sleepTracking")}
              </Text>
              <Text style={[styles.trackingSubtitle, { color: theme.textSecondary }]}>
                {t("sleepTrackingHint")}
              </Text>
            </View>
          </View>
          <Button
            title={tc("start")}
            variant="primary"
            size="sm"
            onPress={handleStartTracking}
          />
        </View>
      </Card>

      {/* Statistics Charts */}
      {sessions.length > 0 && (
        <>
          <SectionTitle title={t("stats")} />
          <Card style={styles.chartsCard}>
            <SleepCharts sessions={sessions} />
          </Card>
        </>
      )}

      {/* Alarms List */}
      <SectionTitle
        title={t("alarms")}
        action={
          <Pressable
            onPress={() => router.push("/alarm/create")}
            accessibilityRole="button"
            accessibilityLabel={t("createAlarmAccessibility")}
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
            {t("noAlarms")}
          </Text>
        </Card>
      ) : (
        alarms.map((alarm) => (
          <Pressable
            key={alarm.id}
            onPress={() => router.push(`/alarm/${alarm.id}`)}
            accessibilityRole="button"
            accessibilityLabel={t("alarmAccessibility", { time: formatTime(alarm.hour, alarm.minute), label: alarm.label, status: alarm.enabled ? tc("enabled") : tc("disabled") })}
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
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const willEnable = !alarm.enabled;
                  void toggleAlarm(alarm.id).then(() => {
                    if (willEnable) {
                      void alarmSchedulerService.scheduleAlarm({
                        ...alarm,
                        enabled: true,
                      });
                    } else {
                      void alarmSchedulerService.cancelScheduledAlarm(
                        alarm.id,
                      );
                    }
                  }).catch(() => { /* handled by store */ });
                }}
                trackColor={trackColor}
                thumbColor={alarm.enabled ? theme.primary : theme.textTertiary}
                accessibilityRole="switch"
                accessibilityLabel={t("alarmAccessibility", { time: alarm.label, label: alarm.label, status: alarm.enabled ? tc("enabled") : tc("disabled") })}
                accessibilityState={{ checked: alarm.enabled }}
              />
            </View>

            {/* Days of week */}
            <View style={styles.daysRow}>
              {dayLabels.map((day, index) => {
                const isActive = alarm.daysOfWeek.includes(index);
                return (
                  <View
                    key={`${day}-${index}`}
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
                {t(`captcha_${alarm.captchaType}`)}
              </Text>
            </View>
          </Card>
          </Pressable>
        ))
      )}

      {/* History Section */}
      <SectionTitle title={t("history")} />
      {sessions.length === 0 ? (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="moon-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
            {t("noHistory")}
          </Text>
        </Card>
      ) : (
        displaySessions.map((session) => (
          <Pressable
            key={session.id}
            onPress={() => router.push(`/sleep/report/${session.id}`)}
            accessibilityRole="button"
            accessibilityLabel={t("sessionAccessibility", { date: formatSessionDate(session.startedAt), score: session.sleepScore ?? 0 })}
          >
            <Card style={styles.sessionCard}>
              <View style={styles.sessionRow}>
                <View style={styles.sessionInfo}>
                  <Text style={[styles.sessionDate, { color: theme.text }]}>
                    {formatSessionDate(session.startedAt)}
                  </Text>
                  <Text style={[styles.sessionDuration, { color: theme.textSecondary }]}>
                    {session.duration ? formatDuration(session.duration) : "—"}
                  </Text>
                </View>
                {session.sleepScore !== null && (
                  <View style={styles.sessionScoreContainer}>
                    <Text
                      style={[
                        styles.sessionScore,
                        { color: getScoreColor(session.sleepScore) },
                      ]}
                    >
                      {session.sleepScore}
                    </Text>
                    <Text style={[styles.sessionScoreUnit, { color: theme.textTertiary }]}>
                      {tc("pts")}
                    </Text>
                  </View>
                )}
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={theme.textTertiary}
                  importantForAccessibility="no"
                />
              </View>
            </Card>
          </Pressable>
        ))
      )}
      {hasMoreSessions && (
        <Pressable
          onPress={handleShowMore}
          accessibilityRole="button"
          accessibilityLabel={t("showMore")}
          style={[styles.showMoreButton, { borderColor: theme.border }]}
        >
          <Text style={[styles.showMoreText, { color: theme.primary }]}>
            {t("showMore")}
          </Text>
        </Pressable>
      )}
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
    minWidth: 34,
    minHeight: 44,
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
  // Charts
  chartsCard: {
    marginBottom: 24,
  },
  // Session history cards
  sessionCard: {
    marginBottom: 8,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sessionInfo: {
    flex: 1,
  },
  sessionDate: {
    fontSize: 16,
    fontWeight: "600",
  },
  sessionDuration: {
    fontSize: 13,
    marginTop: 2,
  },
  sessionScoreContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    marginRight: 8,
  },
  sessionScore: {
    fontSize: 24,
    fontWeight: "bold",
  },
  sessionScoreUnit: {
    fontSize: 12,
    marginLeft: 2,
  },
  showMoreButton: {
    alignItems: "center",
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  showMoreText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
