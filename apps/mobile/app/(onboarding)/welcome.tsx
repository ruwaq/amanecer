import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { spacing, typography } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { Button } from "../../shared/components/Button";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function WelcomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("onboarding");

  const VALUE_PROPS = [
    { icon: "\u{1F319}", text: t("valueProp1") },
    { icon: "\u{2728}", text: t("valueProp2") },
    { icon: "\u{1F4D6}", text: t("valueProp3") },
  ] as const;

  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.sunEmoji}>{"\u{1F305}"}</Text>
        <Text style={[styles.appName, { color: theme.primary }]}>{t("appName")}</Text>
        <Text style={[styles.tagline, { color: theme.textSecondary }]}>
          {t("tagline")}
        </Text>
      </View>

      <View style={styles.valueProps}>
        {VALUE_PROPS.map((prop) => (
          <View
            key={prop.text}
            style={[
              styles.valueProp,
              { backgroundColor: withOpacity(theme.primary, 0.08) },
            ]}
          >
            <Text style={styles.valuePropIcon}>{prop.icon}</Text>
            <Text style={[styles.valuePropText, { color: theme.text }]}>
              {prop.text}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Button
          title={t("getStarted")}
          onPress={() => router.push("/(onboarding)/chronotype")}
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
  hero: {
    alignItems: "center",
    marginTop: spacing[16],
  },
  sunEmoji: {
    fontSize: 64,
    marginBottom: spacing[4],
  },
  appName: {
    fontSize: typography.fontSize["5xl"],
    fontWeight: "bold",
    letterSpacing: -1,
    marginBottom: spacing[2],
  },
  tagline: {
    fontSize: typography.fontSize.lg,
    textAlign: "center",
    lineHeight: typography.fontSize.lg * typography.lineHeight.relaxed,
  },
  valueProps: {
    gap: spacing[3],
  },
  valueProp: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[4],
    borderRadius: 16,
  },
  valuePropIcon: {
    fontSize: 28,
  },
  valuePropText: {
    fontSize: typography.fontSize.base,
    fontWeight: "500",
    flex: 1,
  },
  footer: {
    paddingBottom: spacing[10],
  },
});
