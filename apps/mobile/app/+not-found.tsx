import { Link, Stack } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { ScreenContainer } from "../shared/components/ScreenContainer";
import { useTheme } from "../shared/theme/ThemeProvider";

export default function NotFoundScreen() {
  const theme = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: "Oops!" }} />
      <ScreenContainer scrollable={false} style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>
          Esta pantalla no existe.
        </Text>
        <Link href="/(tabs)/sleep" style={styles.link}>
          <Text style={[styles.linkText, { color: theme.primary }]}>
            Volver al inicio
          </Text>
        </Link>
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
  linkText: {
    fontSize: 14,
  },
});
