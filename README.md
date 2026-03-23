# Amanecer

**Your mindful morning companion** — Smart alarm, affirmations, gratitude journal, and sleep tracking in one privacy-first app.

## Features

- :alarm_clock: **Smart Alarm** — Wake up gently with intelligent alarm scheduling, gradual volume, and custom dismiss challenges (math, shake, photo)
- :sun_with_face: **Daily Affirmations** — Personalized positive affirmations delivered at the right moment, browseable by category
- :pray: **Gratitude Journal** — Voice, photo, and text entries with mood tracking and science-backed reminder scheduling
- :crescent_moon: **Sleep Tracking** — Accelerometer-based sleep phase detection, snoring detection, and detailed reports
- :robot: **AI Coach** — Claude-powered wellness companion for sleep hygiene tips and mindfulness guidance
- :earth_americas: **Bilingual** — Full Spanish and English support with i18next
- :lock: **Privacy-First** — All data stored locally on device (SQLite + MMKV), no tracking without consent
- :new_moon: **AMOLED Dark Mode** — True black theme with warm amber/lavender palette, zero aggressive blues

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native 0.83 + Expo SDK 55 (New Architecture) |
| Navigation | Expo Router (file-based, typed routes) |
| Monorepo | Turborepo + pnpm workspaces |
| State | Zustand (client) + TanStack Query (server, future) |
| Database | expo-sqlite + Drizzle ORM (offline-first) |
| Storage | MMKV (preferences), SecureStore (secrets) |
| AI | Claude API (future) |
| Linting | oxlint |
| CI/CD | GitHub Actions + EAS Build |

## Project Structure

```
amanecer/
├── apps/
│   └── mobile/               # Expo app
│       ├── app/              # Expo Router screens
│       │   ├── (tabs)/       # Main tab navigation
│       │   ├── (onboarding)/ # First-launch flow
│       │   ├── (modals)/     # Modal screens
│       │   ├── alarm/        # Alarm screens
│       │   ├── gratitude/    # Gratitude detail screens
│       │   ├── settings/     # Settings screens
│       │   └── sleep/        # Sleep detail screens
│       ├── features/         # Feature vertical slices
│       ├── shared/           # Cross-feature code
│       │   ├── components/   # Shared UI components
│       │   ├── hooks/        # Shared hooks
│       │   ├── i18n/         # Translations
│       │   ├── providers/    # Context providers
│       │   ├── services/     # Service layer
│       │   ├── stores/       # Shared Zustand stores
│       │   ├── theme/        # Theme & design tokens
│       │   └── utils/        # Utility functions
│       └── assets/           # Fonts, images, sounds
├── packages/
│   ├── ai-prompts/           # AI prompt templates
│   ├── db/                   # Drizzle schema & migrations
│   ├── shared-types/         # Shared TypeScript types
│   ├── shared-utils/         # Pure utility functions
│   └── ui/                   # Design tokens & components
└── docs/                     # Architecture & research docs
```

## Getting Started

### Prerequisites

- Node.js >= 20
- pnpm >= 10
- Android Studio (for Android builds)
- Expo CLI (`npx expo`)

### Installation

```bash
git clone https://github.com/your-username/amanecer.git
cd amanecer
pnpm install
```

### Development

```bash
# Start Expo dev server
pnpm dev

# Start only mobile app
pnpm --filter @amanecer/mobile dev

# Direct Expo start
cd apps/mobile && pnpm exec expo start
```

## Build

### Local (GitHub Actions)

Push to `main` triggers a development APK build via GitHub Actions. The APK is uploaded as a release artifact.

### EAS Build

```bash
# Development build (APK with dev client)
cd apps/mobile
eas build --profile development --platform android

# Preview build (internal distribution)
eas build --profile preview --platform android

# Production build (AAB for Play Store)
eas build --profile production --platform android
```

## Testing

```bash
# Run all tests
pnpm test

# Run mobile tests only
pnpm --filter @amanecer/mobile test

# Type checking
pnpm typecheck

# Linting
pnpm lint
```

## Verification

Before committing, always run:

```bash
cd apps/mobile && pnpm exec tsc --noEmit   # Zero type errors
pnpm exec oxlint                            # Zero lint warnings
pnpm test                                   # All tests pass
```

## Contributing

1. Create a feature branch: `feat/my-feature`, `fix/my-fix`, or `refactor/my-refactor`
2. Follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
3. Write commits in English, UI text in Spanish
4. Run verification checks before opening a PR
5. Squash merge PRs into `main`

### Code Conventions

- TypeScript strict mode, no `any` (use `unknown` and narrow)
- One component per file, PascalCase filenames
- Feature-based vertical slices: `features/{name}/`
- Warm color palette only, zero aggressive blues
- All async operations must handle errors

## License

MIT
