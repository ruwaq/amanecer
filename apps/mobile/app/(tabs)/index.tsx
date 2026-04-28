import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { colors } from "@amanecer/ui";
import { formatTime, withOpacity } from "@amanecer/shared-utils";

import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { useAffirmationStore } from "../../features/affirmations/stores/affirmationStore";
import { useGratitudeStore } from "../../features/gratitude/stores/gratitudeStore";
import { useHabitStore } from "../../features/habits/stores/habitStore";
import { Card } from "../../shared/components/Card";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function HomeScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="home" theme={theme}>
      <HomeScreenContent />
    </FeatureErrorBoundary>
  );
}

function HomeScreenContent() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("home");

  // Store data
  const nextAlarm = useSleepStore((s) => s.nextAlarm);
  const sessions = useSleepStore((s) => s.sessions);
  const initSleep = useSleepStore((s) => s.init);
  const todayAffirmation = useAffirmationStore((s) => s.todayAffirmation);
  const initAffirm = useAffirmationStore((s) => s.init);
  const streak = useGratitudeStore((s) => s.streak);
  const entries = useGratitudeStore((s) => s.recentEntries);
  const initGratitude = useGratitudeStore((s) => s.init);
  const habitCompleted = useHabitStore((s) => s.completedCount);
  const habitTotal = useHabitStore((s) => s.totalCount);
  const initHabits = useHabitStore((s) => s.init);
  const sleepLoading = useSleepStore((s) => s.isLoading);
  const affirmLoading = useAffirmationStore((s) => s.isLoading);
  const gratitudeLoading = useGratitudeStore((s) => s.isLoading);
  const habitsLoading = useHabitStore((s) => s.isLoading);
  const isLoading = sleepLoading || affirmLoading || gratitudeLoading || habitsLoading;

  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    void initSleep();
    void initAffirm();
    void initGratitude();
    void initHabits();
  }, [initSleep, initAffirm, initGratitude, initHabits]);

  // Dynamic greeting based on time of day
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting(t("greetingMorning"));
    else if (hour < 18) setGreeting(t("greetingAfternoon"));
    else setGreeting(t("greetingEvening"));
  }, [t]);

  // Last sleep score
  const lastSession = sessions[0];
  const lastScore = lastSession?.sleepScore;

  // Today's gratitude count
  const today = new Date();
  const todayEntries = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return entries.filter((e) => {
      // SQLite unixepoch() returns seconds; Date type in TS but number at runtime
      const entryDate = new Date((e.createdAt as unknown as number) * 1000);
      entryDate.setHours(0, 0, 0, 0);
      return entryDate.getTime() === todayStart.getTime();
    });
  }, [entries]);

  const getScoreColor = (score: number): string => {
    if (score < 50) return colors.error;
    if (score < 75) return colors.warning;
    return colors.success;
  };

  if (isLoading && !greeting) {
    return (
      <ScreenContainer>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {/* Greeting */}
      <View style={styles.greetingContainer}>
        <Text style={[styles.greeting, { color: theme.textSecondary }]}>
          {greeting}
        </Text>
        <Text style={[styles.dateText, { color: theme.textTertiary }]}>
          {today.toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </Text>
      </View>

      {/* Next Alarm Quick Card */}
      {nextAlarm && (
        <Pressable
          onPress={() => router.push("/(tabs)/sleep")}
          accessibilityRole="button"
          accessibilityLabel={`${t("nextAlarm")} ${formatTime(nextAlarm.hour, nextAlarm.minute)}`}
        >
          <Card variant="elevated" style={styles.alarmCard}>
            <View style={styles.alarmRow}>
              <View style={styles.alarmInfo}>
                <Ionicons name="alarm-outline" size={22} color={theme.primary} />
                <View>
                  <Text style={[styles.alarmLabel, { color: theme.textSecondary }]}>
                    {t("nextAlarm")}
                  </Text>
                  <Text style={[styles.alarmTime, { color: theme.primary }]}>
                    {formatTime(nextAlarm.hour, nextAlarm.minute)}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} importantForAccessibility="no" />
            </View>
          </Card>
        </Pressable>
      )}

      {/* Today's Affirmation */}
      {todayAffirmation && (
        <Pressable
          onPress={() => router.push("/(tabs)/affirm")}
          accessibilityRole="button"
          accessibilityLabel={t("tapToExplore")}
        >
          <Card
            variant="elevated"
            style={[styles.affirmCard, { backgroundColor: withOpacity(theme.primary, 0.08) }]}
          >
            <Ionicons name="sunny" size={20} color={theme.primary} importantForAccessibility="no" />
            <Text style={[styles.affirmText, { color: theme.text }]} numberOfLines={3}>
              &ldquo;{todayAffirmation.text}&rdquo;
            </Text>
            <Text style={[styles.affirmHint, { color: theme.textTertiary }]}>
              {t("tapToExplore")}
            </Text>
          </Card>
        </Pressable>
      )}

      {/* Quick Actions Grid */}
      <View style={styles.quickActions}>
        {/* Habits Progress */}
        <Pressable
          style={styles.quickActionHalf}
          onPress={() => router.push("/(tabs)/habits" as never)}
          accessibilityRole="button"
          accessibilityLabel={`${t("habitsProgress")} ${habitCompleted}/${habitTotal}`}
        >
          <Card style={styles.quickCard}>
            <Ionicons name="checkmark-circle" size={24} color={colors.amber[500]} importantForAccessibility="no" />
            <Text style={[styles.quickValue, { color: theme.text }]}>
              {habitTotal > 0 ? `${habitCompleted}/${habitTotal}` : "—"}
            </Text>
            <Text style={[styles.quickLabel, { color: theme.textSecondary }]}>
              {t("habitsProgress")}
            </Text>
          </Card>
        </Pressable>
      </View>

      <View style={styles.quickActions}>
        {/* Sleep Score */}
        <Pressable
          style={styles.quickActionHalf}
          onPress={() => router.push("/(tabs)/sleep")}
          accessibilityRole="button"
          accessibilityLabel={`${t("lastSleepScore")} ${lastScore != null ? lastScore : "—"}`}
        >
          <Card style={styles.quickCard}>
            <Ionicons name="moon" size={24} color={colors.lavender[400]} importantForAccessibility="no" />
            <Text style={[styles.quickValue, { color: theme.text }]}>
              {lastScore != null ? `${lastScore}` : "—"}
            </Text>
            <Text style={[styles.quickLabel, { color: theme.textSecondary }]}>
              {t("lastSleepScore")}
            </Text>
            {lastScore != null && (
              <View
                style={[
                  styles.scoreDot,
                  { backgroundColor: getScoreColor(lastScore) },
                ]}
              />
            )}
          </Card>
        </Pressable>

        {/* Gratitude Streak */}
        <Pressable
          style={styles.quickActionHalf}
          onPress={() => router.push("/(tabs)/gratitude")}
          accessibilityRole="button"
          accessibilityLabel={`${t("gratitudeStreak")} ${streak?.currentDays ?? 0}`}
        >
          <Card style={styles.quickCard}>
            <Ionicons name="heart" size={24} color={colors.sage[400]} importantForAccessibility="no" />
            <Text style={[styles.quickValue, { color: theme.text }]}>
              {streak?.currentDays ?? 0}
            </Text>
            <Text style={[styles.quickLabel, { color: theme.textSecondary }]}>
              {t("gratitudeStreak")}
            </Text>
          </Card>
        </Pressable>
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.actionButtons}>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: withOpacity(theme.primary, 0.1) }]}
          onPress={() => router.push("/alarm/create")}
          accessibilityRole="button"
          accessibilityLabel={t("newAlarm")}
        >
          <Ionicons name="add-circle-outline" size={20} color={theme.primary} />
          <Text style={[styles.actionBtnText, { color: theme.primary }]}>
            {t("newAlarm")}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.actionBtn, { backgroundColor: withOpacity(colors.sage[400], 0.1) }]}
          onPress={() => router.push("/gratitude/create")}
          accessibilityRole="button"
          accessibilityLabel={t("writeGratitude")}
        >
          <Ionicons name="create-outline" size={20} color={colors.sage[500]} />
          <Text style={[styles.actionBtnText, { color: colors.sage[500] }]}>
            {t("writeGratitude")}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.actionBtn, { backgroundColor: withOpacity(colors.lavender[400], 0.1) }]}
          onPress={() => router.push("/sleep/tracking")}
          accessibilityRole="button"
          accessibilityLabel={t("startSleep")}
        >
          <Ionicons name="bed-outline" size={20} color={colors.lavender[400]} />
          <Text style={[styles.actionBtnText, { color: colors.lavender[400] }]}>
            {t("startSleep")}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.actionBtn, { backgroundColor: withOpacity(colors.amber[400], 0.1) }]}
          onPress={() => router.push("/habit/create" as never)}
          accessibilityRole="button"
          accessibilityLabel={t("newHabit")}
        >
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.amber[500]} />
          <Text style={[styles.actionBtnText, { color: colors.amber[500] }]}>
            {t("newHabit")}
          </Text>
        </Pressable>
      </View>

      {/* Secondary action — breathing */}
      <Pressable
        style={[styles.breatheBtn, { backgroundColor: withOpacity(colors.sage[400], 0.08) }]}
        onPress={() => router.push("/breathing")}
        accessibilityRole="button"
        accessibilityLabel={t("breathe")}
      >
        <Ionicons name="leaf-outline" size={18} color={colors.sage[500]} />
        <Text style={[styles.breatheBtnText, { color: colors.sage[500] }]}>
          {t("breathe")}
        </Text>
      </Pressable>

      {/* Today's Gratitude Summary */}
      <Card variant="outlined" style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryTitle, { color: theme.text }]}>
            {t("todayGratitude")}
          </Text>
          <Text style={[styles.summaryCount, { color: theme.primary }]}>
            {todayEntries.length}
          </Text>
        </View>
        {todayEntries.length === 0 ? (
          <Text style={[styles.summaryHint, { color: theme.textTertiary }]}>
            {t("noGratitudeYet")}
          </Text>
        ) : (
          <Text style={[styles.summaryPreview, { color: theme.textSecondary }]} numberOfLines={2}>
            {todayEntries[0]?.content}
          </Text>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  greetingContainer: {
    marginTop: 16,
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: "bold",
  },
  dateText: {
    fontSize: 14,
    marginTop: 4,
  },
  alarmCard: {
    marginBottom: 16,
  },
  alarmRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  alarmInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  alarmLabel: {
    fontSize: 12,
  },
  alarmTime: {
    fontSize: 28,
    fontWeight: "bold",
    letterSpacing: -1,
  },
  affirmCard: {
    marginBottom: 16,
    gap: 8,
  },
  affirmText: {
    fontSize: 16,
    fontStyle: "italic",
    lineHeight: 24,
  },
  affirmHint: {
    fontSize: 12,
  },
  quickActions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  quickActionHalf: {
    flex: 1,
  },
  quickCard: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 24,
  },
  quickValue: {
    fontSize: 32,
    fontWeight: "bold",
  },
  quickLabel: {
    fontSize: 12,
    textAlign: "center",
  },
  scoreDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  breatheBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 16,
  },
  breatheBtnText: {
    fontSize: 13,
    fontWeight: "500",
  },
  summaryCard: {
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  summaryCount: {
    fontSize: 20,
    fontWeight: "bold",
  },
  summaryHint: {
    fontSize: 13,
  },
  summaryPreview: {
    fontSize: 14,
    lineHeight: 20,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
});
