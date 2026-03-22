import { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { typography } from "@amanecer/ui";

import { useTheme } from "../theme/ThemeProvider";

type SectionTitleProps = {
  title: string;
  action?: ReactNode;
};

export function SectionTitle({ title, action }: SectionTitleProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {action && <View style={styles.action}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: "bold",
  },
  action: {
    flexShrink: 0,
  },
});
