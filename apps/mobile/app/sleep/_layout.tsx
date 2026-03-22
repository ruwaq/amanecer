import { Stack } from "expo-router";

import { useTheme } from "../../shared/theme/ThemeProvider";

export default function SleepLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="tracking" />
      <Stack.Screen name="report" />
    </Stack>
  );
}
