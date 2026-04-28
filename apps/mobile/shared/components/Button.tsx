import { Pressable, StyleSheet, Text, type ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";

import { useTheme } from "../theme/ThemeProvider";

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "outlined";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  style,
}: ButtonProps) {
  const theme = useTheme();

  const handlePress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const bgColor =
    variant === "primary"
      ? theme.primary
      : variant === "secondary"
        ? theme.surfaceVariant
        : variant === "outlined"
          ? "transparent"
          : "transparent";

  const textColor =
    variant === "primary"
      ? theme.primaryText
      : variant === "ghost"
        ? theme.primary
        : variant === "outlined"
          ? theme.primary
          : theme.text;

  const borderWidth = variant === "outlined" ? 1 : 0;
  const borderColor = variant === "outlined" ? theme.primary : "transparent";

  const height = size === "sm" ? 44 : size === "lg" ? 56 : 46;
  const fontSize = size === "sm" ? 14 : size === "lg" ? 18 : 16;

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bgColor,
          height,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
          borderWidth,
          borderColor,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: textColor, fontSize }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  text: {
    fontWeight: "600",
  },
});
