import { Stack, usePathname } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../shared/theme/ThemeProvider";

const STEPS = [
  "/(onboarding)/welcome",
  "/(onboarding)/chronotype",
  "/(onboarding)/goals",
  "/(onboarding)/permissions",
  "/(onboarding)/consent",
] as const;

function ProgressDots() {
  const theme = useTheme();
  const pathname = usePathname();
  const currentIndex = STEPS.findIndex((s) => s.endsWith(pathname));

  return (
    <View style={styles.dotsContainer}>
      {STEPS.map((step, i) => (
        <View
          key={step}
          style={[
            styles.dot,
            {
              backgroundColor:
                i <= currentIndex
                  ? theme.primary
                  : withOpacity(theme.textSecondary, 0.3),
            },
            i === currentIndex && styles.dotActive,
          ]}
        />
      ))}
    </View>
  );
}

export default function OnboardingLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={{ paddingTop: insets.top + 12 }}>
        <ProgressDots />
      </View>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: theme.background },
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
    borderRadius: 12,
  },
});
