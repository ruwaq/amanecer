import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";

import { useHabitStore } from "../../features/habits/stores/habitStore";
import { Card } from "../../shared/components/Card";
import { Celebration } from "../../shared/components/Celebration";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function HabitsScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="habits" theme={theme}>
      <HabitsScreenContent />
    </FeatureErrorBoundary>
  );
}

function HabitsScreenContent() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("habits");

  const habits = useHabitStore((s) => s.habits);
  const todayProgress = useHabitStore((s) => s.todayProgress);
  const completedCount = useHabitStore((s) => s.completedCount);
  const totalCount = useHabitStore((s) => s.totalCount);
  const isLoading = useHabitStore((s) => s.isLoading);
  const error = useHabitStore((s) => s.error);
  const lastMilestone = useHabitStore((s) => s.lastMilestone);
  const init = useHabitStore((s) => s.init);
  const completeHabit = useHabitStore((s) => s.completeHabit);
  const clearMilestone = useHabitStore((s) => s.clearMilestone);

  useEffect(() => {
    void init();
  }, [init]);

  useFocusEffect(
    useCallback(() => {
      void init();
    }, [init]),
  );

  useEffect(() => {
    if (lastMilestone) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      AccessibilityInfo.announceForAccessibility(String(lastMilestone));
    }
  }, [lastMilestone]);

  const handleComplete = async (habitId: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await completeHabit(habitId);
  };

  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {t("loading")}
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
          <Ionicons name="alert-circle-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>
            {error}
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer onRefresh={init}>
      <Celebration
        visible={lastMilestone !== null}
        milestone={lastMilestone ?? undefined}
        onComplete={clearMilestone}
      />

      <ScreenHeader
        title={t("title")}
        right={
          <Pressable
            onPress={() => router.push("/habit/create" as never)}
            accessibilityRole="button"
            accessibilityLabel={t("newHabit")}
            hitSlop={12}
          >
            <Ionicons name="add-circle" size={28} color={theme.primary} />
          </Pressable>
        }
      />

      {/* Empty state */}
      {habits.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons
            name="checkmark-circle-outline"
            size={64}
            color={withOpacity(theme.textTertiary, 0.4)}
          />
          <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>
            {t("noHabits")}
          </Text>
          <Text style={[styles.emptyHint, { color: theme.textTertiary }]}>
            {t("noHabitsHint")}
          </Text>
          <Pressable
            style={[styles.createButton, { backgroundColor: theme.primary }]}
            onPress={() => router.push("/habit/create" as never)}
            accessibilityRole="button"
          >
            <Ionicons name="add" size={20} color="#000" />
            <Text style={styles.createButtonText}>{t("createFirst")}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Progress card */}
          <Card variant="elevated" style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={[styles.progressTitle, { color: theme.text }]}>
                {t("todayProgress")}
              </Text>
              <Text style={[styles.progressCount, { color: theme.primary }]}>
                {completedCount}/{totalCount}
              </Text>
            </View>

            {/* Progress bar */}
            <View
              style={[styles.progressBarBg, { backgroundColor: withOpacity(theme.primary, 0.1) }]}
              accessible
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
            >
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: theme.primary,
                    width: `${progressPercent}%`,
                  },
                ]}
              />
            </View>

            <Text style={[styles.progressStatus, { color: theme.textSecondary }]}>
              {progressPercent === 100 ? t("allDone") : t("keepGoing")}
            </Text>
          </Card>

          {/* Habit list */}
          {todayProgress.map((item) => (
            <Pressable
              key={item.habit.id}
              onPress={() => router.push(`/habit/${item.habit.id}` as never)}
              accessibilityRole="button"
              accessibilityLabel={`${item.habit.name}, ${item.isComplete ? t("completedToday") : t("tapToComplete")}`}
            >
              <Card
                variant={item.isComplete ? "default" : "outlined"}
                style={[
                  styles.habitCard,
                  item.isComplete && { backgroundColor: withOpacity(theme.primary, 0.05) },
                ]}
              >
                <View style={styles.habitRow}>
                  {/* Icon + Info */}
                  <View style={styles.habitInfo}>
                    <View
                      style={[
                        styles.habitIcon,
                        { backgroundColor: withOpacity(item.habit.color, 0.15) },
                      ]}
                    >
                      <Ionicons
                        name={(item.habit.icon as keyof typeof Ionicons.glyphMap) ?? "checkmark-circle"}
                        size={22}
                        color={item.habit.color}
                      />
                    </View>
                    <View style={styles.habitTextContainer}>
                      <Text
                        style={[
                          styles.habitName,
                          { color: theme.text },
                          item.isComplete && styles.habitNameComplete,
                        ]}
                        numberOfLines={1}
                      >
                        {item.habit.name}
                      </Text>
                      <Text style={[styles.habitMeta, { color: theme.textTertiary }]}>
                        {item.habit.streakDays > 0
                          ? t("streak", { count: item.habit.streakDays })
                          : item.habit.targetPerDay > 1
                            ? t("timesPerDay", { count: item.habit.targetPerDay })
                            : ""}
                      </Text>
                    </View>
                  </View>

                  {/* Complete button */}
                  <Pressable
                    onPress={() => {
                      if (!item.isComplete) {
                        void handleComplete(item.habit.id);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={item.isComplete ? t("completedToday") : t("tapToComplete")}
                    hitSlop={12}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        item.isComplete
                          ? { backgroundColor: item.habit.color }
                          : { borderColor: withOpacity(theme.textTertiary, 0.3), borderWidth: 2 },
                      ]}
                    >
                      {item.isComplete && (
                        <Ionicons name="checkmark" size={18} color="#000" />
                      )}
                    </View>
                    {item.habit.targetPerDay > 1 && (
                      <Text style={[styles.progressSmall, { color: theme.textTertiary }]}>
                        {item.completionsToday}/{item.habit.targetPerDay}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </Card>
            </Pressable>
          ))}
        </>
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
  },
  loadingText: {
    fontSize: 14,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 8,
  },
  emptyHint: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  createButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "600",
  },
  progressCard: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  progressCount: {
    fontSize: 18,
    fontWeight: "bold",
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressStatus: {
    fontSize: 13,
  },
  habitCard: {
    marginBottom: 8,
  },
  habitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  habitInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  habitIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  habitTextContainer: {
    flex: 1,
  },
  habitName: {
    fontSize: 16,
    fontWeight: "500",
  },
  habitNameComplete: {
    textDecorationLine: "line-through",
    opacity: 0.6,
  },
  habitMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  checkCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  progressSmall: {
    fontSize: 10,
    textAlign: "center",
    marginTop: 2,
  },
});
