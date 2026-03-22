# Amanecer - Wellness App

## About
Smart alarm + positive affirmations + gratitude journal. Privacy-first, science-based, designed for all phones (Android, iOS, Huawei).

## Tech Stack
- **Framework**: React Native 0.83 + Expo SDK 55 (New Architecture)
- **Monorepo**: Turborepo + pnpm workspaces
- **State**: Zustand (client) + TanStack Query (server, future)
- **DB**: expo-sqlite + Drizzle ORM (offline-first)
- **Storage**: MMKV (prefs), SecureStore (secrets)
- **Styling**: Will add NativeWind v4
- **Backend**: Supabase (future)
- **AI**: Claude API (future) + on-device ML (future)
- **Linting**: oxlint (Biome has no ARM64/Android binary)

## Project Structure
```
apps/mobile/          # Expo app
  app/                # Expo Router (file-based routing)
  features/           # Feature modules (sleep, affirmations, gratitude, ai-coach)
  shared/             # Shared components, hooks, theme, utils
  modules/            # Native Kotlin/Swift modules (future)
packages/
  shared-types/       # TypeScript type definitions
  shared-utils/       # Utility functions
  db/                 # Drizzle ORM schema
  ai-prompts/         # AI system prompts
  ui/                 # Design tokens (colors, typography, spacing)
docs/                 # Research and architecture documents
```

## Commands
- `pnpm dev` — Start Expo dev server
- `pnpm lint` — Lint all packages
- `pnpm typecheck` — TypeScript check

## Conventions
- Feature-based vertical slices (each feature has own components, hooks, stores, services)
- Zustand stores per feature
- Expo Router file-based navigation
- oxlint for linting (fast, Rust-based, works on ARM64/Termux)
- Commits in English, semantic: feat, fix, docs, refactor, test, chore
- Code comments in English
- UI text in Spanish (primary language)
- Design: warm colors (amber primary), no aggressive blues, AMOLED dark mode
