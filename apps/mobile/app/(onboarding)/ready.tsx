import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { spacing, typography } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";
import { useTranslation } from "react-i18next";

import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { Preferences } from "../../shared/services/storage";
import { notificationService } from "../../shared/services/notificationService";
import { getTodayAffirmation } from "../../features/affirmations/services/affirmationService";

export default function ReadyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("onboarding");

  const CHRONOTYPE_LABELS: Record<string, string> = {
    early_bird: `\u{1F305} ${t("chronotypeEarlyBirdLabel")}`,
    intermediate: `\u{2696}\u{FE0F} ${t("chronotypeIntermediateLabel")}`,
    night_owl: `\u{1F319} ${t("chronotypeNightOwlLabel")}`,
  };

  const GOAL_LABELS: Record<string, string> = {
    better_sleep: `\u{1F319} ${t("goalBetterSleep")}`,
    wake_energy: `\u{26A1} ${t("goalWakeEnergy")}`,
    reduce_stress: `\u{1F9D8} ${t("goalReduceStress")}`,
    be_positive: `\u{2728} ${t("goalBePositive")}`,
    practice_gratitude: `\u{1F64F} ${t("goalPracticeGratitude")}`,
    build_habits: `\u{1F331} ${t("goalBuildHabits")}`,
  };
  const [affirmation, setAffirmation] = useState<string | null>(null);

  const chronotype = Preferences.getChronotype();
  const goals = Preferences.getGoals();

  useEffect(() => {
    async function loadAffirmation() {
      try {
        const result = await getTodayAffirmation();
        if (result) {
          setAffirmation(result.text);
        }
      } catch {
        // DB might not have data yet; that's fine
      }
    }
    loadAffirmation();
  }, []);

  const handleStart = async () => {
    Preferences.setOnboardingComplete(true);
    // Schedule all notifications based on user's chronotype
    try {
      await notificationService.rescheduleAll();
    } catch {
      // Notification scheduling can fail (e.g. permissions denied);
      // don't block the user from entering the app.
    }
    router.replace("/(tabs)/sleep");
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.celebrateEmoji}>{"\u{1F389}"}</Text>
        <Text style={[styles.title, { color: theme.text }]}>
          {t("allSet")}
        </Text>

        <Card style={styles.summaryCard}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
            {t("yourProfile")}
          </Text>
          <Text style={[styles.summaryValue, { color: theme.text }]}>
            {CHRONOTYPE_LABELS[chronotype] ?? t("chronotypeIntermediateLabel")}
          </Text>
          {goals.length > 0 && (
            <>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary, marginTop: spacing[3] }]}>
                {t("yourGoals")}
              </Text>
              <View style={styles.goalTags}>
                {goals.map((g) => (
                  <View
                    key={g}
                    style={[
                      styles.goalTag,
                      { backgroundColor: withOpacity(theme.primary, 0.1) },
                    ]}
                  >
                    <Text style={[styles.goalTagText, { color: theme.primary }]}>
                      {GOAL_LABELS[g] ?? g}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </Card>

        {affirmation && (
          <Card
            variant="elevated"
            style={[
              styles.affirmationCard,
              { backgroundColor: withOpacity(theme.primary, 0.06) },
            ]}
          >
            <Text style={[styles.affirmationLabel, { color: theme.textSecondary }]}>
              {t("firstAffirmation")}
            </Text>
            <Text style={[styles.affirmationText, { color: theme.text }]}>
              {"\u{201C}"}{affirmation}{"\u{201D}"}
            </Text>
          </Card>
        )}
      </View>

      <View style={styles.footer}>
        <Button
          title={t("letsGo")}
          onPress={handleStart}
          size="lg"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing[5],
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    paddingTop: spacing[8],
    alignItems: "center",
  },
  celebrateEmoji: {
    fontSize: 64,
    marginBottom: spacing[2],
  },
  title: {
    fontSize: typography.fontSize["3xl"],
    fontWeight: "bold",
    marginBottom: spacing[8],
  },
  summaryCard: {
    width: "100%",
    marginBottom: spacing[4],
  },
  summaryLabel: {
    fontSize: typography.fontSize.xs,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: spacing[1],
  },
  summaryValue: {
    fontSize: typography.fontSize.lg,
    fontWeight: "600",
  },
  goalTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
    marginTop: spacing[1],
  },
  goalTag: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: 20,
  },
  goalTagText: {
    fontSize: typography.fontSize.xs,
    fontWeight: "500",
  },
  affirmationCard: {
    width: "100%",
    alignItems: "center",
  },
  affirmationLabel: {
    fontSize: typography.fontSize.xs,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: spacing[3],
  },
  affirmationText: {
    fontSize: typography.fontSize.xl,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: typography.fontSize.xl * typography.lineHeight.relaxed,
  },
  footer: {
    paddingBottom: spacing[10],
  },
});
