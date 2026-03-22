---
paths:
  - "apps/mobile/**/*.{ts,tsx}"
---

# Mobile Development Rules

## Components
- PascalCase filenames, one component per file
- Use `ScreenContainer` wrapper for all tab screens
- Use `Card` component for content sections — never raw View with manual shadow/border
- Use `useTheme()` hook for ALL colors — never hardcode hex values except in tokens

## Navigation
- Expo Router file-based routing ONLY
- Use `useRouter()` for programmatic navigation
- Use `<Link>` for declarative navigation
- Modals go in `app/(modals)/`, tabs in `app/(tabs)/`

## State
- One Zustand store per feature at `features/{name}/stores/{name}Store.ts`
- Use `immer` middleware for complex state updates
- Persist to MMKV for preferences, expo-sqlite for data
- Secrets (tokens, keys) go in SecureStore, NEVER MMKV

## Styling
- Use StyleSheet.create() — never inline style objects (except dynamic values)
- Dynamic colors via `useTheme()` applied inline
- Use design tokens from `@amanecer/ui` for spacing, radii, typography
- Night mode: warm colors only, zero blue light

## Imports Order
1. React / React Native
2. Expo packages
3. Third-party libraries
4. @amanecer/* packages
5. Relative feature imports (../../features/)
6. Relative shared imports (../../shared/)

## Error Handling
- Wrap async operations in try/catch
- Use error boundaries per feature (if sleep crashes, gratitude still works)
- Show user-friendly error messages in Spanish
- Log errors to Sentry (when configured)
