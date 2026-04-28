import { type ReactNode } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "../theme/ThemeProvider";

type ScreenContainerProps = {
  children: ReactNode;
  scrollable?: boolean;
  style?: ViewStyle;
  onRefresh?: () => Promise<void> | void;
  refreshing?: boolean;
};

// Extra bottom padding so content doesn't hide behind tab bar
const TAB_BAR_HEIGHT = Platform.OS === "ios" ? 88 : 64;

export function ScreenContainer({
  children,
  scrollable = true,
  style,
  onRefresh,
  refreshing = false,
}: ScreenContainerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const containerStyle: ViewStyle = {
    flex: 1,
    backgroundColor: theme.background,
    paddingTop: insets.top,
  };

  if (!scrollable) {
    return <View style={[containerStyle, style]}>{children}</View>;
  }

  return (
    <ScrollView
      style={containerStyle}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: TAB_BAR_HEIGHT + 16 },
        style,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
  },
});
