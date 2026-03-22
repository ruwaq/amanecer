import { Stack } from "expo-router";

export default function AffirmationLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="wallpaper-preview" />
      <Stack.Screen name="display-settings" />
    </Stack>
  );
}
