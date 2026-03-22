import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { useTheme } from "../theme/ThemeProvider";

const MOODS = [
  { level: 1, emoji: "😔", label: "Mal" },
  { level: 2, emoji: "😕", label: "Bajo" },
  { level: 3, emoji: "😐", label: "Normal" },
  { level: 4, emoji: "🙂", label: "Bien" },
  { level: 5, emoji: "😊", label: "Genial" },
] as const;

type MoodSelectorProps = {
  selected: number | null;
  onSelect: (level: number) => void;
};

export function MoodSelector({ selected, onSelect }: MoodSelectorProps) {
  const theme = useTheme();

  const handleSelect = (level: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
            accessibilityLabel={`${mood.label}, nivel ${mood.level} de 5`}
            accessibilityState={{ selected: isSelected }}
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
