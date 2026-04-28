import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../shared/theme/ThemeProvider";

const FAQ_KEYS = [
  { q: "faqSleepQ", a: "faqSleepA" },
  { q: "faqPrivacyQ", a: "faqPrivacyA" },
  { q: "faqCaptchaQ", a: "faqCaptchaA" },
  { q: "faqExportQ", a: "faqExportA" },
  { q: "faqChronotypeQ", a: "faqChronotypeA" },
  { q: "faqCoachQ", a: "faqCoachA" },
] as const;

function FaqRow({ questionKey, answerKey }: { questionKey: string; answerKey: string }) {
  const theme = useTheme();
  const { t } = useTranslation("profile");
  const [expanded, setExpanded] = useState(false);

  return (
    <Pressable
      onPress={() => setExpanded(!expanded)}
      style={[styles.faqRow, { borderBottomColor: theme.borderLight }]}
      accessibilityRole="button"
      accessibilityLabel={t(questionKey)}
      accessibilityState={{ expanded }}
    >
      <View style={styles.faqHeader}>
        <Text style={[styles.faqQuestion, { color: theme.text }]}>{t(questionKey)}</Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.textTertiary}
        />
      </View>
      {expanded && (
        <Text style={[styles.faqAnswer, { color: theme.textSecondary }]}>
          {t(answerKey)}
        </Text>
      )}
    </Pressable>
  );
}

export default function HelpScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("profile");
  const { t: tc } = useTranslation("common");

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tc("back")}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>{t("helpTitle")}</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>{t("faqTitle")}</Text>

      {FAQ_KEYS.map((item) => (
        <FaqRow key={item.q} questionKey={item.q} answerKey={item.a} />
      ))}

      <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 24 }]}>{t("contactTitle")}</Text>

      <Pressable
        style={[styles.contactRow, { backgroundColor: withOpacity(theme.primary, 0.08) }]}
        onPress={() => void Linking.openURL("mailto:hola@amanecer.app?subject=Ayuda%20con%20Amanecer")}
        accessibilityRole="link"
        accessibilityLabel={t("contactEmail")}
      >
        <Ionicons name="mail-outline" size={20} color={theme.primary} />
        <Text style={[styles.contactText, { color: theme.text }]}>hola@amanecer.app</Text>
      </Pressable>

      <Text style={[styles.versionText, { color: theme.textTertiary }]}>
        Amanecer v1.0.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  title: { fontSize: 20, fontWeight: "bold" },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12 },
  faqRow: { paddingVertical: 14, borderBottomWidth: 1 },
  faqHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  faqQuestion: { fontSize: 14, fontWeight: "500", flex: 1, marginRight: 8 },
  faqAnswer: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  contactText: { fontSize: 15, fontWeight: "500" },
  versionText: { fontSize: 12, textAlign: "center", marginTop: 32 },
});
