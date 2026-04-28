import { Link, Stack } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenContainer } from "../shared/components/ScreenContainer";
import { useTheme } from "../shared/theme/ThemeProvider";

export default function NotFoundScreen() {
  const theme = useTheme();
  const { t } = useTranslation("common");

  return (
    <>
      <Stack.Screen options={{ title: t("error") }} />
      <ScreenContainer scrollable={false} style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>
          {t("error")}
        </Text>
        <Link href="/(tabs)/sleep" style={styles.link}>
          <Text style={[styles.linkText, { color: theme.primary }]}>
            {t("back")}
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
