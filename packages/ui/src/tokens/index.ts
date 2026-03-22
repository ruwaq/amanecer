/**
 * Amanecer Design Tokens
 *
 * Warm, circadian-friendly palette.
 * No aggressive blues. AMOLED-optimized dark mode.
 * Time-adaptive: warm at night, bright in morning.
 */

// ── Colors ─────────────────────────────────────────
export const colors = {
  // Primary: Amber (warm, energizing, sunrise)
  amber: {
    50: "#FFFBEB",
    100: "#FEF3C7",
    200: "#FDE68A",
    300: "#FCD34D",
    400: "#FBBF24",
    500: "#F59E0B",
    600: "#D97706",
    700: "#B45309",
    800: "#92400E",
    900: "#78350F",
    950: "#451A03",
  },

  // Secondary: Lavender (calm, meditation, sleep)
  lavender: {
    50: "#FAF5FF",
    100: "#F3E8FF",
    200: "#E9D5FF",
    300: "#D8B4FE",
    400: "#C084FC",
    500: "#A855F7",
    600: "#9333EA",
    700: "#7E22CE",
    800: "#6B21A8",
    900: "#581C87",
    950: "#3B0764",
  },

  // Accent: Sage (gratitude, growth, nature)
  sage: {
    50: "#F0FDF4",
    100: "#DCFCE7",
    200: "#BBF7D0",
    300: "#86EFAC",
    400: "#4ADE80",
    500: "#22C55E",
    600: "#16A34A",
    700: "#15803D",
    800: "#166534",
    900: "#14532D",
    950: "#052E16",
  },

  // Neutral: Warm grays (never cold/blue)
  neutral: {
    50: "#FAFAF9",
    100: "#F5F5F4",
    200: "#E7E5E4",
    300: "#D6D3D1",
    400: "#A8A29E",
    500: "#78716C",
    600: "#57534E",
    700: "#44403C",
    800: "#292524",
    900: "#1C1917",
    950: "#0C0A09",
  },

  // Semantic
  success: "#22C55E",
  warning: "#F59E0B",
  error: "#EF4444",
  info: "#8B5CF6", // purple, not blue

  // Special
  white: "#FFFFFF",
  black: "#000000",
  amoledBlack: "#000000", // true black for AMOLED
} as const;

// ── Theme type ─────────────────────────────────────
export type Theme = {
  background: string;
  surface: string;
  surfaceVariant: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  primary: string;
  primaryText: string;
  secondary: string;
  accent: string;
  border: string;
  borderLight: string;
  card: string;
  overlay: string;
  tabBar: string;
  tabBarInactive: string;
};

// ── Light Theme ────────────────────────────────────
export const lightTheme: Theme = {
  background: "#FFFBF5", // warm cream
  surface: "#FFFFFF",
  surfaceVariant: colors.neutral[100],
  text: colors.neutral[900],
  textSecondary: colors.neutral[500],
  textTertiary: colors.neutral[400],
  primary: colors.amber[600],
  primaryText: "#FFFFFF",
  secondary: colors.lavender[500],
  accent: colors.sage[500],
  border: colors.neutral[200],
  borderLight: colors.neutral[100],
  card: "#FFFFFF",
  overlay: "rgba(28, 25, 23, 0.5)",
  tabBar: "#FFFFFF",
  tabBarInactive: colors.neutral[400],
};

// ── Dark Theme (AMOLED optimized) ──────────────────
export const darkTheme: Theme = {
  background: "#000000", // true AMOLED black
  surface: colors.neutral[900],
  surfaceVariant: colors.neutral[800],
  text: "#F5F5DC", // warm white (not pure white)
  textSecondary: colors.neutral[400],
  textTertiary: colors.neutral[500],
  primary: colors.amber[500],
  primaryText: colors.neutral[900],
  secondary: colors.lavender[400],
  accent: colors.sage[400],
  border: colors.neutral[800],
  borderLight: colors.neutral[900],
  card: colors.neutral[900],
  overlay: "rgba(0, 0, 0, 0.7)",
  tabBar: colors.neutral[950],
  tabBarInactive: colors.neutral[600],
};

// ── Night Theme (extra warm for bedtime) ───────────
export const nightTheme: Theme = {
  ...darkTheme,
  primary: colors.amber[700],
  secondary: colors.lavender[700],
  text: "#D4C5A9", // muted warm (less bright)
  textSecondary: colors.neutral[500],
};

// ── Typography ─────────────────────────────────────
export const typography = {
  fontFamily: {
    regular: "Inter-Regular",
    medium: "Inter-Medium",
    semibold: "Inter-SemiBold",
    bold: "Inter-Bold",
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 30,
    "4xl": 36,
    "5xl": 48,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

// ── Spacing (4px base) ─────────────────────────────
export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
} as const;

// ── Border Radius ──────────────────────────────────
export const radii = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  "2xl": 24,
  full: 9999,
} as const;

// ── Shadows ────────────────────────────────────────
export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
} as const;

// ── Animation Durations ────────────────────────────
export const durations = {
  fast: 150,
  normal: 300,
  slow: 500,
  verySlow: 1000,
} as const;
