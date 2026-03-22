import { type ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { useTheme } from "../theme/ThemeProvider";

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: "default" | "elevated" | "outlined";
};

export function Card({ children, style, variant = "default" }: CardProps) {
  const theme = useTheme();

  const variantStyles: ViewStyle =
    variant === "elevated"
      ? {
          backgroundColor: theme.card,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }
      : variant === "outlined"
        ? {
            backgroundColor: "transparent",
            borderWidth: 1,
            borderColor: theme.border,
          }
        : { backgroundColor: theme.card };

  return (
    <View style={[styles.card, variantStyles, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 20,
  },
});
