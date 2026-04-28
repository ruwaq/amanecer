import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

import { spacing, typography } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";
import type { Chronotype } from "@amanecer/shared-types";
import { useTranslation } from "react-i18next";

import { Button } from "../../shared/components/Button";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { Preferences } from "../../shared/services/storage";

type ChronotypeOption = {
  value: Chronotype;
  icon: string;
  labelKey: "earlyBird" | "intermediate" | "nightOwl";
  descKey: "earlyBirdDesc" | "intermediateDesc" | "nightOwlDesc";
};

const CHRONOTYPE_OPTIONS: ChronotypeOption[] = [
  { value: "early_bird", icon: "\u{1F305}", labelKey: "earlyBird", descKey: "earlyBirdDesc" },
  { value: "intermediate", icon: "\u{2696}\u{FE0F}", labelKey: "intermediate", descKey: "intermediateDesc" },
  { value: "night_owl", icon: "\u{1F319}", labelKey: "nightOwl", descKey: "nightOwlDesc" },
];

export default function ChronotypeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("onboarding");
  const { t: tc } = useTranslation("common");
  const [selected, setSelected] = useState<Chronotype | null>(null);

  const handleSelect = (value: Chronotype) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(value);
  };

  const handleNext = () => {
    if (!selected) return;
    Preferences.setChronotype(selected);
    router.push("/(onboarding)/goals");
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={tc("back")}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>
          {t("chronotypeTitle")}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t("chronotypeSubtitle")}
        </Text>

        <View style={styles.options}>
          {CHRONOTYPE_OPTIONS.map((option) => {
            const isSelected = selected === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => handleSelect(option.value)}
                accessibilityRole="button"
                accessibilityLabel={`${t(option.labelKey)}: ${t(option.descKey)}`}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.optionCard,
                  {
                    backgroundColor: isSelected
                      ? withOpacity(theme.primary, 0.12)
                      : theme.card,
                    borderColor: isSelected
                      ? theme.primary
                      : theme.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={styles.optionIcon}>{option.icon}</Text>
                <View style={styles.optionTextContainer}>
                  <Text
                    style={[
                      styles.optionLabel,
                      { color: isSelected ? theme.primary : theme.text },
                    ]}
                  >
                    {t(option.labelKey)}
                  </Text>
                  <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                    {t(option.descKey)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title={tc("next")}
          onPress={handleNext}
          disabled={!selected}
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
    paddingTop: spacing[4],
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
    marginBottom: spacing[2],
  },
  title: {
    fontSize: typography.fontSize["2xl"],
    fontWeight: "bold",
    marginBottom: spacing[2],
  },
  subtitle: {
    fontSize: typography.fontSize.base,
    marginBottom: spacing[8],
    lineHeight: typography.fontSize.base * typography.lineHeight.relaxed,
  },
  options: {
    gap: spacing[3],
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[4],
    padding: spacing[5],
    borderRadius: 16,
    borderWidth: 2,
  },
  optionIcon: {
    fontSize: 40,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionLabel: {
    fontSize: typography.fontSize.lg,
    fontWeight: "600",
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: typography.fontSize.sm,
  },
  footer: {
    paddingBottom: spacing[10],
  },
});
