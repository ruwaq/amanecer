import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { spacing, typography } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { Button } from "../../shared/components/Button";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { Preferences } from "../../shared/services/storage";

export default function ConsentScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("onboarding");

  const [healthConsent, setHealthConsent] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  const canContinue = healthConsent && disclaimerAccepted;

  const handleContinue = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Preferences.setOnboardingComplete(true);
    router.replace("/(tabs)" as never);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.text }]}>
          {t("consentTitle")}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t("consentSubtitle")}
        </Text>

        {/* Health data consent */}
        <Pressable
          style={[styles.consentCard, { backgroundColor: theme.card, borderColor: healthConsent ? theme.primary : theme.border }]}
          onPress={() => {
            setHealthConsent(!healthConsent);
            void Haptics.selectionAsync();
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: healthConsent }}
        >
          <View style={[styles.checkbox, healthConsent && { backgroundColor: theme.primary }]}>
            {healthConsent && <Ionicons name="checkmark" size={16} color="#000" />}
          </View>
          <View style={styles.consentText}>
            <Text style={[styles.consentLabel, { color: theme.text }]}>
              {t("healthDataConsent")}
            </Text>
            <Text style={[styles.consentDesc, { color: theme.textTertiary }]}>
              {t("healthDataConsentDesc")}
            </Text>
          </View>
        </Pressable>

        {/* Medical disclaimer */}
        <Pressable
          style={[styles.consentCard, { backgroundColor: theme.card, borderColor: disclaimerAccepted ? theme.primary : theme.border }]}
          onPress={() => {
            setDisclaimerAccepted(!disclaimerAccepted);
            void Haptics.selectionAsync();
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: disclaimerAccepted }}
        >
          <View style={[styles.checkbox, disclaimerAccepted && { backgroundColor: theme.primary }]}>
            {disclaimerAccepted && <Ionicons name="checkmark" size={16} color="#000" />}
          </View>
          <View style={styles.consentText}>
            <Text style={[styles.consentLabel, { color: theme.text }]}>
              {t("disclaimerConsent")}
            </Text>
            <Text style={[styles.consentDesc, { color: theme.textTertiary }]}>
              {t("disclaimerConsentDesc")}
            </Text>
          </View>
        </Pressable>

        {/* Privacy highlight */}
        <View style={[styles.privacyBox, { backgroundColor: withOpacity(theme.primary, 0.08) }]}>
          <Ionicons name="shield-checkmark" size={20} color={theme.primary} />
          <Text style={[styles.privacyText, { color: theme.textSecondary }]}>
            {t("privacyHighlight")}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={t("startUsing")}
          onPress={handleContinue}
          disabled={!canContinue}
          size="lg"
          style={styles.button}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing[6],
  },
  scroll: {
    flex: 1,
  },
  title: {
    fontSize: typography.fontSize["2xl"],
    fontWeight: "bold",
    marginTop: 60,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 32,
  },
  consentCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: 16,
    gap: 12,
    alignItems: "flex-start",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#555",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  consentText: {
    flex: 1,
  },
  consentLabel: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  consentDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  privacyBox: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 12,
    gap: 10,
    alignItems: "flex-start",
    marginTop: 8,
  },
  privacyText: {
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  footer: {
    paddingTop: 16,
  },
  button: {
    width: "100%",
  },
});
