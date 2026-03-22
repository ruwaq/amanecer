---
name: new-screen
description: Create a new screen following project patterns
---

Create a new screen at the path specified in $ARGUMENTS.

Steps:
1. Read an existing screen (e.g., `apps/mobile/app/(tabs)/sleep.tsx`) to understand patterns
2. Create the route file following Expo Router conventions
3. The screen MUST:
   - Import and use `ScreenContainer` from `shared/components/`
   - Import and use `useTheme()` for all colors
   - Import and use `Card` for content sections
   - Have proper TypeScript types
   - Have Spanish UI text
4. If it's a tab screen, update `app/(tabs)/_layout.tsx` to add the tab
5. If it's a modal, update `app/_layout.tsx` to add the Stack.Screen
6. Run `pnpm exec tsc --noEmit` to verify zero errors
7. Run `pnpm exec oxlint` to verify zero warnings
