import { Stack } from "expo-router";

import { useTheme } from "../../shared/theme/ThemeProvider";

export default function AlarmLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="create" />
      <Stack.Screen name="[id]" />
      <Stack.Screen
        name="sound-picker"
        options={{ animation: "slide_from_bottom" }}
      />
      <Stack.Screen
        name="ring"
        options={{
          animation: "fade",
          gestureEnabled: false,
          contentStyle: { backgroundColor: "#000000" },
        }}
      />
    </Stack>
  );
}
