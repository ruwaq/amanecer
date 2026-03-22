import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { withOpacity } from "@amanecer/shared-utils";

import {
  detectSleepPatterns,
  type SleepPattern,
} from "../../ai-coach/services/personalizationService";
import { Card } from "../../../shared/components/Card";
import { SectionTitle } from "../../../shared/components/SectionTitle";
import { useTheme } from "../../../shared/theme/ThemeProvider";

// ── Tag Icons ─────────────────────────────────────

const TAG_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  cafeina: "cafe-outline",
  cafe: "cafe-outline",
  ejercicio: "fitness-outline",
  estres: "thunderstorm-outline",
  alcohol: "wine-outline",
  pantallas: "phone-portrait-outline",
  meditacion: "leaf-outline",
  lectura: "book-outline",
  cena_tarde: "restaurant-outline",
  siesta: "bed-outline",
};

const TAG_DISPLAY_NAMES: Record<string, string> = {
  cafeina: "Cafeina",
  cafe: "Cafe",
  ejercicio: "Ejercicio",
  estres: "Estres",
  alcohol: "Alcohol",
  pantallas: "Pantallas",
  meditacion: "Meditacion",
  lectura: "Lectura",
  cena_tarde: "Cena tarde",
  siesta: "Siesta",
};

// ── Component ─────────────────────────────────────

function PatternCard({ pattern }: { pattern: SleepPattern }) {
  const theme = useTheme();

  const diff = Math.round(
    Math.abs(pattern.avgScoreWith - pattern.avgScoreWithout),
  );
  const isPositive = pattern.impact === "positive";
  const impactColor = isPositive ? "#4CAF50" : "#EF5350";
  const icon = TAG_ICONS[pattern.tag] ?? "help-circle-outline";
  const displayName = TAG_DISPLAY_NAMES[pattern.tag] ?? pattern.tag;

  const sign = isPositive ? "+" : "-";
  const impactLabel = isPositive ? "Beneficioso" : "Perjudicial";

  return (
    <Card style={styles.patternCard}>
      <View style={styles.patternRow}>
        <View
          style={[
            styles.patternIcon,
            { backgroundColor: withOpacity(impactColor, 0.12) },
          ]}
        >
          <Ionicons name={icon} size={20} color={impactColor} />
        </View>
        <View style={styles.patternContent}>
          <Text style={[styles.patternTag, { color: theme.text }]}>
            {displayName}
          </Text>
          <Text
            style={[styles.patternDetail, { color: theme.textSecondary }]}
          >
            {sign}{diff} pts en sleep score ({pattern.sampleSize} noches)
          </Text>
        </View>
        <View
          style={[
            styles.impactBadge,
            { backgroundColor: withOpacity(impactColor, 0.12) },
          ]}
        >
          <Text style={[styles.impactText, { color: impactColor }]}>
            {impactLabel}
          </Text>
        </View>
      </View>
    </Card>
  );
}

/**
 * Sleep pattern insights component.
 * Shows detected correlations between habits/tags and sleep score.
 * Only renders when there are patterns with 3+ data points.
 */
export function SleepPatterns() {
  const theme = useTheme();
  const [patterns, setPatterns] = useState<SleepPattern[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPatterns = useCallback(async () => {
    setLoading(true);
    try {
      const detected = await detectSleepPatterns();
      // Only show patterns with meaningful impact (not neutral)
      const meaningful = detected.filter((p) => p.impact !== "neutral");
      setPatterns(meaningful);
    } catch {
      setPatterns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPatterns();
  }, [loadPatterns]);

  // Don't render anything if no patterns or loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={theme.primary} />
      </View>
    );
  }

  if (patterns.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <SectionTitle title="Patrones de sueno" />
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Basado en tus registros de sueno
      </Text>
      {patterns.map((pattern) => (
        <PatternCard key={pattern.tag} pattern={pattern} />
      ))}
    </View>
  );
}

// ── Styles ────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  loadingContainer: {
    paddingVertical: 16,
    alignItems: "center",
  },
  subtitle: {
    fontSize: 12,
    marginBottom: 12,
    marginTop: -4,
  },
  patternCard: {
    marginBottom: 8,
    padding: 14,
  },
  patternRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  patternIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  patternContent: {
    flex: 1,
  },
  patternTag: {
    fontSize: 15,
    fontWeight: "600",
  },
  patternDetail: {
    fontSize: 12,
    marginTop: 2,
  },
  impactBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  impactText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
