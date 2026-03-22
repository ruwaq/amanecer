# Amanecer — Wellness App

Smart alarm + affirmations + gratitude. Privacy-first. All phones (Android, iOS, Huawei).

## Tech Stack
- **Framework**: React Native 0.83 + Expo SDK 55 (New Architecture)
- **Monorepo**: Turborepo + pnpm workspaces
- **State**: Zustand (client), TanStack Query (server, future)
- **DB**: expo-sqlite + Drizzle ORM (offline-first)
- **Storage**: MMKV (prefs), SecureStore (secrets), SQLCipher (future)
- **Backend**: Supabase (future)
- **AI**: Claude API (future) + on-device ML (future)
- **Linting**: oxlint (Biome has no ARM64 binary for Termux)
- **Config**: app.config.ts (not app.json)

## Commands
```bash
pnpm dev                          # Start Expo dev server
pnpm --filter @amanecer/mobile dev  # Start only mobile
pnpm lint                         # Lint all packages (oxlint)
pnpm typecheck                    # TypeScript check all
pnpm test                         # Run all tests
pnpm --filter @amanecer/mobile test # Test mobile only
cd apps/mobile && pnpm exec expo start  # Expo direct
```

## Verification — IMPORTANT
After ANY code change, run these before committing:
1. `cd apps/mobile && pnpm exec tsc --noEmit` — zero errors
2. `pnpm exec oxlint` — zero warnings
3. `pnpm test` — all tests pass (when tests exist)

## Dependency Rules
```
packages/shared-types  → no internal deps
packages/shared-utils  → shared-types
packages/ui            → no internal deps
packages/db            → shared-types (for enums)
packages/ai-prompts    → no internal deps
apps/mobile            → ALL packages
```
IMPORTANT: packages/ must NEVER import from apps/. Features must NEVER import from other features — use shared/ instead.

## Conventions
- Feature-based vertical slices: `features/{name}/{components,hooks,stores,services}/`
- One Zustand store per feature, named `use{Feature}Store`
- Expo Router file-based navigation only — never imperative `navigation.navigate()`
- Components: PascalCase, one per file. Hooks: `use` prefix, camelCase
- Commits in English, semantic: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
- Code comments in English. UI text in Spanish
- Design: warm colors (amber primary), ZERO aggressive blues, AMOLED true black dark mode
- No `console.log` in committed code — use proper error boundaries
- All async operations MUST handle errors
- No `any` type — use `unknown` and narrow

See @docs/architecture/v2-refined.md for detailed architecture decisions.
