import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { useTheme } from "../theme/ThemeProvider";

const MOOD_KEYS = [
  { level: 1, emoji: "😔", key: "moods.bad" },
  { level: 2, emoji: "😕", key: "moods.low" },
  { level: 3, emoji: "😐", key: "moods.normal" },
  { level: 4, emoji: "🙂", key: "moods.good" },
  { level: 5, emoji: "😊", key: "moods.great" },
] as const;

type MoodSelectorProps = {
  selected: number | null;
  onSelect: (level: number) => void;
};

export function MoodSelector({ selected, onSelect }: MoodSelectorProps) {
  const theme = useTheme();
  const { t } = useTranslation("common");

  const MOODS = MOOD_KEYS.map((m) => ({
    level: m.level,
    emoji: m.emoji,
    label: t(m.key),
  }));

  const handleSelect = (level: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelect(level);
  };

  return (
    <View style={styles.container}>
      {MOODS.map((mood) => {
        const isSelected = selected === mood.level;
        return (
          <Pressable
            key={mood.level}
            onPress={() => handleSelect(mood.level)}
            accessibilityRole="button"
            accessibilityLabel={t("moodAccessibility", { label: mood.label, level: mood.level })}
            accessibilityState={{ selected: isSelected }}
            accessibilityHint={t("moodHint")}
            style={[
              styles.mood,
              {
                backgroundColor: isSelected ? theme.primary : theme.surfaceVariant,
                transform: [{ scale: isSelected ? 1.15 : 1 }],
              },
            ]}
          >
            <Text style={styles.emoji} importantForAccessibility="no">{mood.emoji}</Text>
            <Text
              style={[
                styles.label,
                { color: isSelected ? theme.primaryText : theme.textSecondary },
              ]}
            >
              {mood.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  mood: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
  emoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
  },
});
