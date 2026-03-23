import { forwardRef, useCallback, useMemo, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";

import { useTheme } from "../theme/ThemeProvider";

type AppBottomSheetProps = {
  children: ReactNode;
  snapPoints?: (string | number)[];
  onClose?: () => void;
  enableDynamicSizing?: boolean;
};

export const AppBottomSheet = forwardRef<BottomSheet, AppBottomSheetProps>(
  (
    {
      children,
      snapPoints: customSnapPoints,
      onClose,
      enableDynamicSizing = false,
    },
    ref,
  ) => {
    const theme = useTheme();
    const snapPoints = useMemo(
      () => customSnapPoints ?? ["40%", "70%"],
      [customSnapPoints],
    );

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      [],
    );

    return (
      <BottomSheet
        ref={ref}
        snapPoints={enableDynamicSizing ? undefined : snapPoints}
        enableDynamicSizing={enableDynamicSizing}
        enablePanDownToClose
        onClose={onClose}
        index={-1}
        backdropComponent={renderBackdrop}
        backgroundStyle={{
          backgroundColor: theme.card,
          borderRadius: 24,
        }}
        handleIndicatorStyle={{
          backgroundColor: theme.textTertiary,
          width: 40,
        }}
      >
        <BottomSheetView style={styles.content}>{children}</BottomSheetView>
      </BottomSheet>
    );
  },
);

AppBottomSheet.displayName = "AppBottomSheet";

const styles = StyleSheet.create({
  content: {
    padding: 20,
  },
});
