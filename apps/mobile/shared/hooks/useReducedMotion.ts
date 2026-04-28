import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Returns true if the user has "Reduce Motion" enabled in system settings.
 * Components should replace scale/transform animations with simple fades
 * when this returns true.
 */
export function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Check initial value
    AccessibilityInfo.isReduceMotionEnabled().then(setReducedMotion).catch(() => {
      // Default to false if query fails
    });

    // Listen for changes
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReducedMotion,
    );

    return () => {
      subscription.remove();
    };
  }, []);

  return reducedMotion;
}
