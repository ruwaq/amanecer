import { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { typography } from "@amanecer/ui";

import { useTheme } from "../theme/ThemeProvider";

export type ScreenHeaderProps = {
  title: string;
  action?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
};

export function ScreenHeader({ title, action, left, right }: ScreenHeaderProps) {
  const theme = useTheme();
  const rightContent = right ?? action;

  return (
    <View style={styles.container}>
      {left ? <View style={styles.left}>{left}</View> : null}
      <Text style={[styles.title, { color: theme.text }, left ? styles.titleWithLeft : undefined]}>
        {title}
      </Text>
      {rightContent ? <View style={styles.action}>{rightContent}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 20,
  },
  title: {
    fontSize: typography.fontSize["3xl"],
    fontWeight: "bold",
  },
  left: {
    flexShrink: 0,
    marginRight: 12,
  },
  titleWithLeft: {
    flex: 1,
  },
  action: {
    flexShrink: 0,
  },
});
