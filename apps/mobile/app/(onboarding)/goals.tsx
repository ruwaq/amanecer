import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

import { spacing, typography } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { Button } from "../../shared/components/Button";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { Preferences } from "../../shared/services/storage";

type GoalOption = {
  id: string;
  icon: string;
  label: string;
};

const GOAL_OPTIONS: GoalOption[] = [
  { id: "better_sleep", icon: "\u{1F319}", label: "Dormir mejor" },
  { id: "wake_energy", icon: "\u{26A1}", label: "Despertar con energ\u{00ED}a" },
  { id: "reduce_stress", icon: "\u{1F9D8}", label: "Reducir estr\u{00E9}s" },
  { id: "be_positive", icon: "\u{2728}", label: "Ser m\u{00E1}s positivo/a" },
  { id: "practice_gratitude", icon: "\u{1F64F}", label: "Practicar gratitud" },
  { id: "build_habits", icon: "\u{1F331}", label: "Crear mejores h\u{00E1}bitos" },
];

export default function GoalsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const handleToggle = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleNext = () => {
    if (selected.size === 0) return;
    Preferences.setGoals(Array.from(selected));
    router.push("/(onboarding)/permissions");
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>
          {"\u{00BF}"}Qu{"\u{00E9}"} quieres mejorar?
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Selecciona una o m{"\u{00E1}"}s opciones
        </Text>

        <View style={styles.grid}>
          {GOAL_OPTIONS.map((goal) => {
            const isSelected = selected.has(goal.id);
            return (
              <Pressable
                key={goal.id}
                onPress={() => handleToggle(goal.id)}
                accessibilityRole="button"
                accessibilityLabel={goal.label}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.goalCard,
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
                <Text style={styles.goalIcon}>{goal.icon}</Text>
                <Text
                  style={[
                    styles.goalLabel,
                    { color: isSelected ? theme.primary : theme.text },
                  ]}
                >
                  {goal.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title="Siguiente"
          onPress={handleNext}
          disabled={selected.size === 0}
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
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[3],
  },
  goalCard: {
    width: "47%",
    alignItems: "center",
    padding: spacing[5],
    borderRadius: 16,
    borderWidth: 2,
    gap: spacing[2],
  },
  goalIcon: {
    fontSize: 36,
  },
  goalLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: "600",
    textAlign: "center",
  },
  footer: {
    paddingBottom: spacing[10],
  },
});
