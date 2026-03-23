import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BarChart, LineChart } from "react-native-gifted-charts";
import { useTranslation } from "react-i18next";

import { colors } from "@amanecer/ui";
import type { SleepSession } from "@amanecer/shared-types";

import { useTheme } from "../../../shared/theme/ThemeProvider";

// ── Types ────────────────────────────────────────

type SleepChartsProps = {
  sessions: SleepSession[];
  goalHours?: number;
};

// ── Day labels by locale ─────────────────────────

const DAY_LABELS_ES = ["D", "L", "M", "X", "J", "V", "S"];
const DAY_LABELS_EN = ["S", "M", "T", "W", "T", "F", "S"];

// ── Score color helper ───────────────────────────

function getScoreColor(score: number): string {
  if (score < 50) return colors.error;
  if (score < 75) return colors.warning;
  return colors.success;
}

// ── Data preparation ─────────────────────────────

function getLast7DaysData(sessions: SleepSession[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days: Array<{
    date: Date;
    session: SleepSession | undefined;
  }> = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    const session = sessions.find((s) => {
      const sessionDate = new Date((s.startedAt as unknown as number) * 1000); // unixepoch seconds to ms
      return (
        sessionDate.getFullYear() === date.getFullYear() &&
        sessionDate.getMonth() === date.getMonth() &&
        sessionDate.getDate() === date.getDate()
      );
    });

    days.push({ date, session });
  }

  return days;
}

// ── Component ────────────────────────────────────

export function SleepCharts({ sessions, goalHours = 8 }: SleepChartsProps) {
  const theme = useTheme();
  const { i18n, t } = useTranslation("sleep");
  const isSpanish = i18n.language === "es";
  const dayLabels = isSpanish ? DAY_LABELS_ES : DAY_LABELS_EN;

  const days = useMemo(() => getLast7DaysData(sessions), [sessions]);

  const hasData = days.some((d) => d.session !== undefined);

  const barData = useMemo(
    () =>
      days.map((d) => {
        const score = d.session?.sleepScore ?? 0;
        const dayIndex = d.date.getDay();
        return {
          value: score,
          label: dayLabels[dayIndex] ?? "",
          frontColor: d.session ? getScoreColor(score) : colors.neutral[300],
          topLabelComponent: d.session
            ? () => (
                <Text style={[styles.barTopLabel, { color: theme.textTertiary }]}>
                  {score}
                </Text>
              )
            : undefined,
        };
      }),
    [days, dayLabels, theme.textTertiary],
  );

  const lineData = useMemo(
    () =>
      days.map((d) => {
        const durationHours = d.session?.duration
          ? d.session.duration / 60
          : 0;
        const dayIndex = d.date.getDay();
        return {
          value: Math.round(durationHours * 10) / 10,
          label: dayLabels[dayIndex] ?? "",
          dataPointText: d.session
            ? `${Math.round(durationHours * 10) / 10}`
            : "",
        };
      }),
    [days, dayLabels],
  );

  const goalLineData = useMemo(
    () => days.map(() => ({ value: goalHours })),
    [days, goalHours],
  );

  if (!hasData) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Weekly Sleep Score Bar Chart */}
      <View style={styles.chartSection}>
        <Text style={[styles.chartTitle, { color: theme.text }]}>
          {t("weeklyScore")}
        </Text>
        <View style={styles.chartWrapper}>
          <BarChart
            data={barData}
            barWidth={24}
            spacing={12}
            noOfSections={4}
            maxValue={100}
            yAxisTextStyle={{ color: theme.textTertiary, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: theme.textSecondary, fontSize: 11 }}
            rulesColor={theme.borderLight}
            rulesType="dashed"
            yAxisColor="transparent"
            xAxisColor={theme.borderLight}
            barBorderRadius={6}
            isAnimated
            animationDuration={600}
            height={140}
            width={240}
            disablePress
          />
        </View>
      </View>

      {/* Sleep Duration Line Chart */}
      <View style={styles.chartSection}>
        <Text style={[styles.chartTitle, { color: theme.text }]}>
          {t("sleepDuration")}
        </Text>
        <View style={styles.chartWrapper}>
          <LineChart
            data={lineData}
            data2={goalLineData}
            color1={colors.lavender[500]}
            color2={colors.amber[400]}
            dataPointsColor1={colors.lavender[600]}
            dataPointsColor2="transparent"
            dataPointsRadius1={4}
            dataPointsRadius2={0}
            thickness1={2}
            thickness2={1}
            dashWidth={6}
            dashGap={4}
            noOfSections={4}
            maxValue={12}
            yAxisTextStyle={{ color: theme.textTertiary, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: theme.textSecondary, fontSize: 11 }}
            rulesColor={theme.borderLight}
            rulesType="dashed"
            yAxisColor="transparent"
            xAxisColor={theme.borderLight}
            curved
            areaChart
            startFillColor={colors.lavender[300]}
            endFillColor="transparent"
            startOpacity={0.25}
            endOpacity={0}
            isAnimated
            animationDuration={600}
            height={140}
            width={240}
            textColor1={theme.textTertiary}
            textFontSize1={9}
            textShiftY={-6}
            textShiftX={-4}
            hideDataPoints2
          />
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: colors.lavender[500] },
              ]}
            />
            <Text style={[styles.legendText, { color: theme.textSecondary }]}>
              {t("hours")}
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendLine,
                { backgroundColor: colors.amber[400] },
              ]}
            />
            <Text style={[styles.legendText, { color: theme.textSecondary }]}>
              {t("goalLine")} ({goalHours}h)
            </Text>
          </View>
        </View>
      </View>

      {/* Sleep Efficiency */}
      <EfficiencyGauge sessions={sessions} />
    </View>
  );
}

// ── Efficiency Gauge ─────────────────────────────

function EfficiencyGauge({ sessions }: { sessions: SleepSession[] }) {
  const theme = useTheme();
  const { t } = useTranslation("sleep");

  const avgEfficiency = useMemo(() => {
    const withEfficiency = sessions.filter(
      (s) => s.efficiency !== null && s.efficiency !== undefined,
    );
    if (withEfficiency.length === 0) return null;
    const sum = withEfficiency.reduce(
      (acc, s) => acc + (s.efficiency ?? 0),
      0,
    );
    return Math.round(sum / withEfficiency.length);
  }, [sessions]);

  if (avgEfficiency === null) return null;

  const gaugeColor = getScoreColor(avgEfficiency);
  const progressDeg = (avgEfficiency / 100) * 360;

  return (
    <View style={styles.chartSection}>
      <Text style={[styles.chartTitle, { color: theme.text }]}>
        {t("efficiency")}
      </Text>
      <View style={styles.gaugeContainer}>
        {/* Circular progress */}
        <View
          style={[
            styles.gaugeOuter,
            { borderColor: theme.borderLight },
          ]}
        >
          {/* Progress arc using two half-circles */}
          <View style={styles.gaugeClipLeft}>
            <View
              style={[
                styles.gaugeHalf,
                {
                  borderColor: gaugeColor,
                  transform: [
                    {
                      rotate: `${progressDeg > 180 ? 180 : progressDeg}deg`,
                    },
                  ],
                },
              ]}
            />
          </View>
          {progressDeg > 180 && (
            <View style={styles.gaugeClipRight}>
              <View
                style={[
                  styles.gaugeHalf,
                  {
                    borderColor: gaugeColor,
                    transform: [
                      { rotate: `${progressDeg - 180}deg` },
                    ],
                  },
                ]}
              />
            </View>
          )}
          {/* Center circle with value */}
          <View
            style={[
              styles.gaugeInner,
              { backgroundColor: theme.card },
            ]}
          >
            <Text style={[styles.gaugeValue, { color: gaugeColor }]}>
              {avgEfficiency}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  chartSection: {
    gap: 8,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  chartWrapper: {
    alignItems: "center",
    paddingTop: 4,
  },
  barTopLabel: {
    fontSize: 9,
    marginBottom: 2,
  },
  legendRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 4,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLine: {
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  legendText: {
    fontSize: 11,
  },
  // Gauge
  gaugeContainer: {
    alignItems: "center",
    paddingVertical: 8,
  },
  gaugeOuter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 6,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  gaugeClipLeft: {
    position: "absolute",
    width: 50,
    height: 100,
    left: 0,
    overflow: "hidden",
  },
  gaugeHalf: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 6,
    borderColor: "transparent",
    position: "absolute",
    left: 0,
  },
  gaugeClipRight: {
    position: "absolute",
    width: 50,
    height: 100,
    right: 0,
    overflow: "hidden",
  },
  gaugeInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  gaugeValue: {
    fontSize: 22,
    fontWeight: "bold",
  },
});
