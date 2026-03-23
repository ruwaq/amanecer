import { Component, type ErrorInfo, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { Theme } from "@amanecer/ui";

// Error reporting placeholder — ready for Sentry integration
function reportError(error: Error, feature: string, componentStack: string | null): void {
  // TODO: Sentry.captureException(error, { tags: { feature }, extra: { componentStack } })
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.error(`[FeatureErrorBoundary:${feature}]`, error, componentStack);
  }
}

// ── i18n strings (inline to avoid hook usage in class component) ──
const STRINGS = {
  es: {
    title: "Algo salio mal",
    message: "Esta seccion tuvo un problema. El resto de la app sigue funcionando.",
    retry: "Reintentar",
  },
  en: {
    title: "Something went wrong",
    message: "This section had a problem. The rest of the app still works.",
    retry: "Retry",
  },
} as const;

// ── Fallback UI ──────────────────────────────────────
function ErrorFallback({
  feature,
  theme,
  onReset,
}: {
  feature: string;
  theme: Theme;
  onReset: () => void;
}) {
  // Default to Spanish (app's primary language)
  const strings = STRINGS.es;

  return (
    <View
      style={[styles.container, { backgroundColor: theme.surface }]}
      accessibilityRole="alert"
    >
      <Ionicons name="warning-outline" size={40} color={theme.textTertiary} />
      <Text style={[styles.featureLabel, { color: theme.textTertiary }]}>
        {feature}
      </Text>
      <Text style={[styles.title, { color: theme.text }]}>{strings.title}</Text>
      <Text style={[styles.message, { color: theme.textSecondary }]}>
        {strings.message}
      </Text>
      <Pressable
        onPress={onReset}
        style={[styles.retryButton, { backgroundColor: theme.primary }]}
        accessibilityRole="button"
        accessibilityLabel={strings.retry}
      >
        <Ionicons name="refresh" size={18} color={theme.primaryText} />
        <Text style={[styles.retryText, { color: theme.primaryText }]}>
          {strings.retry}
        </Text>
      </Pressable>
    </View>
  );
}

// ── Error Boundary (class component — React requirement) ──
interface FeatureErrorBoundaryProps {
  feature: string;
  theme: Theme;
  children: ReactNode;
}

interface FeatureErrorBoundaryState {
  hasError: boolean;
}

export class FeatureErrorBoundary extends Component<
  FeatureErrorBoundaryProps,
  FeatureErrorBoundaryState
> {
  constructor(props: FeatureErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): FeatureErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    reportError(error, this.props.feature, info.componentStack ?? null);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          feature={this.props.feature}
          theme={this.props.theme}
          onReset={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}

// ── Styles ───────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 8,
  },
  featureLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 8,
  },
  message: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 16,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
