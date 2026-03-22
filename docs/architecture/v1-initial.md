# Arquitectura Tecnica: Wellness App
## Smart Alarm + Affirmations + Gratitude + AI Coach

> Documento de arquitectura para desarrollador solo.
> Android/Termux como entorno de desarrollo.
> Stack: React Native + Expo + Supabase.

---

## INDICE

1. [Monorepo Structure](#1-monorepo-structure)
2. [App Architecture Patterns](#2-app-architecture-patterns)
3. [Data Layer Architecture](#3-data-layer-architecture)
4. [Backend Architecture](#4-backend-architecture)
5. [AI System Architecture](#5-ai-system-architecture)
6. [Testing Architecture](#6-testing-architecture)
7. [Observability and Analytics](#7-observability-and-analytics)
8. [Security Architecture](#8-security-architecture)
9. [Performance Optimization](#9-performance-optimization)
10. [Deployment and Distribution](#10-deployment-and-distribution)
11. [Scalability Milestones](#11-scalability-milestones)

---

## 1. MONOREPO STRUCTURE

### Decision: Turborepo + pnpm workspaces

**Por que Turborepo y no Nx:**

| Criterio | Turborepo | Nx |
|----------|-----------|-----|
| Setup complexity | Minimo (1 archivo turbo.json) | Pesado (plugins, generators, nx.json) |
| Learning curve | 30 min | 2-3 dias |
| Cache local | Excelente | Excelente |
| Cache remoto | Vercel (gratis para hobby) | Nx Cloud (gratis limitado) |
| Overhead en CI | Bajo (~14KB) | Alto (muchas deps) |
| Mantenimiento solo dev | Ideal | Overkill |
| Expo compatibility | Nativa | Requiere plugin |
| Rendimiento | 80ms con cache (vs 110-140s sin) | Similar con cache |

**Turborepo gana para solo dev** por simplicidad radical. Nx es para equipos de 10+ personas con multiples tecnologias. Rush es enterprise-only, descartado.

**Por que pnpm:**
- Espacio en disco: symlinks en vez de copias (critico en movil con 1TB)
- `workspace:*` protocol nativo
- Strict dependency resolution (evita phantom dependencies)
- Soportado oficialmente por Expo desde SDK 52+

### Estructura completa del monorepo

```
serenity/                          # Root del monorepo
├── apps/
│   ├── mobile/                    # Expo app (Android/iOS)
│   │   ├── app/                   # Expo Router (file-based routing)
│   │   │   ├── (tabs)/            # Tab navigator layout
│   │   │   │   ├── _layout.tsx    # Tab bar config
│   │   │   │   ├── index.tsx      # Home/Dashboard
│   │   │   │   ├── alarm.tsx      # Smart Alarm tab
│   │   │   │   ├── journal.tsx    # Gratitude + Affirmations
│   │   │   │   └── coach.tsx      # AI Coach tab
│   │   │   ├── (auth)/            # Auth flow group
│   │   │   │   ├── _layout.tsx
│   │   │   │   ├── login.tsx
│   │   │   │   └── onboarding.tsx
│   │   │   ├── alarm/             # Alarm detail screens
│   │   │   │   ├── [id].tsx       # Edit alarm
│   │   │   │   └── ring.tsx       # Alarm ringing screen
│   │   │   ├── sleep/             # Sleep tracking screens
│   │   │   │   ├── tracking.tsx   # Active sleep session
│   │   │   │   └── report.tsx     # Sleep report
│   │   │   ├── journal/           # Journal detail screens
│   │   │   │   ├── gratitude/
│   │   │   │   │   └── [id].tsx
│   │   │   │   └── affirmation/
│   │   │   │       └── [id].tsx
│   │   │   ├── settings/
│   │   │   │   ├── index.tsx
│   │   │   │   ├── profile.tsx
│   │   │   │   └── subscription.tsx
│   │   │   ├── _layout.tsx        # Root layout
│   │   │   └── +not-found.tsx
│   │   ├── src/
│   │   │   ├── features/          # Feature modules (ver seccion 2)
│   │   │   │   ├── alarm/
│   │   │   │   ├── sleep/
│   │   │   │   ├── journal/
│   │   │   │   ├── affirmations/
│   │   │   │   ├── coach/
│   │   │   │   └── auth/
│   │   │   ├── components/        # Shared UI components
│   │   │   │   ├── ui/            # Primitives (Button, Card, Input)
│   │   │   │   └── composed/     # Complex (SleepChart, MoodPicker)
│   │   │   ├── hooks/             # App-specific hooks
│   │   │   ├── providers/         # Context providers
│   │   │   └── services/          # Native service wrappers
│   │   ├── assets/
│   │   │   ├── sounds/            # Alarm sounds, nature sounds
│   │   │   ├── animations/        # Rive/Lottie files
│   │   │   └── images/
│   │   ├── drizzle/               # Generated migrations
│   │   ├── app.json
│   │   ├── metro.config.js
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── web/                       # Next.js landing page
│       ├── app/                   # App Router
│       │   ├── page.tsx           # Landing
│       │   ├── blog/
│       │   └── privacy/
│       ├── components/
│       ├── next.config.js
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   ├── shared/                    # Shared business logic
│   │   ├── src/
│   │   │   ├── types/             # TypeScript types/interfaces
│   │   │   │   ├── alarm.ts
│   │   │   │   ├── sleep.ts
│   │   │   │   ├── journal.ts
│   │   │   │   └── user.ts
│   │   │   ├── constants/         # App constants, enums
│   │   │   ├── utils/             # Pure utility functions
│   │   │   │   ├── date.ts
│   │   │   │   ├── sleep-score.ts
│   │   │   │   └── streaks.ts
│   │   │   └── validation/        # Zod schemas
│   │   │       ├── alarm.ts
│   │   │       └── journal.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── db/                        # Database schema + queries
│   │   ├── src/
│   │   │   ├── schema/            # Drizzle schema definitions
│   │   │   │   ├── alarm.ts
│   │   │   │   ├── sleep.ts
│   │   │   │   ├── journal.ts
│   │   │   │   ├── affirmation.ts
│   │   │   │   └── user.ts
│   │   │   ├── queries/           # Typed query functions
│   │   │   └── migrations/
│   │   ├── drizzle.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── ui/                        # Shared UI kit (RN + Web)
│   │   ├── src/
│   │   │   ├── primitives/        # Button, Text, Card
│   │   │   ├── theme/             # Colors, spacing, typography
│   │   │   └── icons/
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── ai/                        # AI client + prompts
│       ├── src/
│       │   ├── prompts/           # System prompts for coach
│       │   ├── client.ts          # Anthropic/OpenAI client
│       │   └── types.ts
│       ├── tsconfig.json
│       └── package.json
│
├── tooling/                       # Dev tooling configs
│   ├── eslint/                    # Shared ESLint config
│   │   └── base.js
│   ├── typescript/                # Shared tsconfig
│   │   └── base.json
│   └── prettier/
│       └── index.js
│
├── turbo.json                     # Turborepo config
├── pnpm-workspace.yaml            # Workspace definition
├── package.json                   # Root scripts
├── .npmrc                         # pnpm config
├── .gitignore
└── .github/
    └── workflows/
        ├── ci.yml                 # Lint + Test + Type-check
        └── eas-build.yml          # EAS Build on PR merge
```

### Archivos de configuracion clave

**pnpm-workspace.yaml:**
```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'tooling/*'
```

**turbo.json:**
```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", ".expo/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "typecheck": {
      "dependsOn": ["^build"]
    },
    "test": {
      "dependsOn": ["^build"]
    }
  }
}
```

**Root package.json:**
```json
{
  "name": "serenity",
  "private": true,
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "lint": "turbo lint",
    "typecheck": "turbo typecheck",
    "test": "turbo test",
    "clean": "turbo clean && rm -rf node_modules"
  },
  "devDependencies": {
    "turbo": "^2.4",
    "typescript": "^5.7"
  },
  "packageManager": "pnpm@9.15.0"
}
```

**.npmrc:**
```ini
# pnpm con Expo funciona mejor en modo hoisted
# desde SDK 54 soporta isolated, pero hoisted es mas estable
node-linker=hoisted
```

### Code sharing entre RN y Next.js

El paquete `packages/ui` usa `react-native-web` para compartir componentes:
- En mobile: usa React Native primitives directamente
- En web: Next.js con `react-native-web` transpila los componentes
- `packages/shared` es puro TypeScript, funciona en ambos sin config extra

---

## 2. APP ARCHITECTURE PATTERNS

### Decision: Feature-Based Vertical Slices (no Clean Architecture)

**Clean Architecture** (capas estrictas: domain > use cases > adapters > framework) es **overkill para solo dev**. Agrega 3-4x mas archivos sin beneficio real hasta que el equipo supere 5 personas.

**Feature-Based Architecture** agrupa todo por funcionalidad:

```
src/features/alarm/
├── components/           # UI components de esta feature
│   ├── AlarmCard.tsx
│   ├── AlarmEditor.tsx
│   ├── TimeWheel.tsx
│   └── DismissChallenge.tsx
├── hooks/                # Custom hooks
│   ├── useAlarms.ts      # Query + mutations
│   ├── useAlarmScheduler.ts
│   └── useSmartWakeup.ts
├── stores/               # Zustand store de esta feature
│   └── alarm.store.ts
├── services/             # Business logic + native bridges
│   ├── alarm.service.ts
│   └── sound.service.ts
├── utils/                # Feature-specific utils
│   └── alarm-time.ts
├── types.ts              # Feature types (extiende shared)
└── index.ts              # Public API (barrel export)
```

### Cada feature tiene:

1. **components/** - UI pura, recibe props, no conoce stores directamente
2. **hooks/** - Conectan stores/services con componentes
3. **stores/** - Estado local de la feature (Zustand)
4. **services/** - Logica de negocio, llamadas a DB/API
5. **types.ts** - Tipos locales
6. **index.ts** - Barrel export (API publica de la feature)

### State Management: Zustand con stores por feature

```typescript
// src/features/alarm/stores/alarm.store.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage';
import type { Alarm } from '@serenity/shared/types';

interface AlarmState {
  alarms: Alarm[];
  activeAlarmId: string | null;
  // Actions
  addAlarm: (alarm: Alarm) => void;
  toggleAlarm: (id: string) => void;
  deleteAlarm: (id: string) => void;
  setActiveAlarm: (id: string | null) => void;
}

export const useAlarmStore = create<AlarmState>()(
  persist(
    (set, get) => ({
      alarms: [],
      activeAlarmId: null,

      addAlarm: (alarm) =>
        set((state) => ({
          alarms: [...state.alarms, alarm],
        })),

      toggleAlarm: (id) =>
        set((state) => ({
          alarms: state.alarms.map((a) =>
            a.id === id ? { ...a, enabled: !a.enabled } : a
          ),
        })),

      deleteAlarm: (id) =>
        set((state) => ({
          alarms: state.alarms.filter((a) => a.id !== id),
        })),

      setActiveAlarm: (id) => set({ activeAlarmId: id }),
    }),
    {
      name: 'alarm-store',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);
```

### Patron de comunicacion entre features

**NO usar Event Bus / Pub-Sub** para solo dev. Es over-engineering que complica el debugging. En su lugar:

1. **Stores compartidos**: Si alarm necesita datos de sleep, importa el hook
2. **Callbacks en navegacion**: Pasar resultados via route params
3. **React Context** para estado truly global (auth, theme, connectivity)

```typescript
// Cross-feature: Coach feature accede a datos de sleep y journal
// src/features/coach/hooks/useCoachContext.ts
import { useSleepStore } from '@/features/sleep/stores/sleep.store';
import { useJournalStore } from '@/features/journal/stores/journal.store';

export function useCoachContext() {
  const recentSleep = useSleepStore((s) => s.recentRecords);
  const recentGratitude = useJournalStore((s) => s.recentEntries);

  return {
    sleepQuality: calculateAvgQuality(recentSleep),
    moodTrend: calculateMoodTrend(recentGratitude),
    streakDays: calculateStreak(recentGratitude),
  };
}
```

### Navigation con Expo Router

Expo Router v4 (SDK 55) usa file-based routing:
- **Automatic deep linking** para cada pantalla
- **Typed routes** previenen links rotos en compilacion
- **Layouts** (`_layout.tsx`) para tabs, stacks, modals
- **Groups** `(auth)`, `(tabs)` para agrupar sin afectar URL

### Dependency Injection: No vale la pena

En React Native, los hooks ya son el patron de DI:
- `useAlarmService()` inyecta el servicio correcto
- Para testing, mockeas el modulo con Jest
- Frameworks como `tsyringe` o `inversify` agregan complejidad sin valor para solo dev

---

## 3. DATA LAYER ARCHITECTURE

### Estrategia: Offline-First con expo-sqlite + Drizzle ORM

### Comparativa de bases de datos locales

| Criterio | expo-sqlite | op-sqlite | WatermelonDB |
|----------|-------------|-----------|--------------|
| **Mantenedor** | Expo team | Comunidad (1 dev) | Nozbe |
| **Rendimiento** | Bueno (WAL mode) | Mejor (~30% mas rapido) | Bueno (lazy loading) |
| **Integracion Expo** | Nativa (SDK 52+) | Config plugin | Config plugin |
| **Reactive queries** | Via Drizzle/manual | Si, built-in | Si, observable |
| **Migrations** | Drizzle Kit | Manual/custom | Built-in |
| **Encryption** | SQLCipher (plugin) | SQLCipher | No built-in |
| **Query builder** | Drizzle ORM | Raw SQL | ORM propio |
| **Vector search** | sqlite-vec extension | sqlite-vec | No |
| **Sync engine** | Manual/PowerSync | Manual | Built-in (pull/push) |
| **Estabilidad** | Alta (respaldado por Expo) | Media (breaking changes) | Alta |
| **Tamano bundle** | Incluido en Expo | +800KB | +1.2MB |

### Decision: expo-sqlite + Drizzle ORM

**Razones:**
1. **Zero config** con Expo SDK 52+ (Metro auto-configura)
2. **Drizzle ORM** da type-safety completa + migraciones automaticas
3. **SQLCipher** incluido como plugin para encriptar datos sensibles
4. **sqlite-vec** para embeddings locales (AI coach)
5. **Mantenido por Expo** = updates garantizados con cada SDK
6. op-sqlite es mas rapido pero riesgo de single-maintainer
7. WatermelonDB tiene sync built-in pero su ORM es opinado y rigido

### MMKV vs SQLite: Que va donde

| Dato | Storage | Razon |
|------|---------|-------|
| JWT tokens | SecureStore | Encriptacion nativa del OS |
| User preferences | MMKV | Acceso sincrono, <2KB por valor |
| Theme, language | MMKV | Lectura inmediata al startup |
| Onboarding completado | MMKV | Flag booleano simple |
| Feature flags cache | MMKV | Key-value rapido |
| Sleep records | SQLite | Datos relacionales, queries complejas |
| Gratitude entries | SQLite (encrypted) | Texto sensible, busqueda FTS |
| Affirmations | SQLite | Categorias, favoritos, queries |
| Alarm configurations | SQLite + MMKV cache | Relacional + lectura rapida al boot |
| AI chat history | SQLite | Mensajes con timestamps, busqueda |
| Streaks/stats | SQLite (computed) | Aggregaciones complejas |
| Audio recordings | File system + SQLite metadata | Archivos grandes en disco |

### Database Schema (Drizzle)

```typescript
// packages/db/src/schema/sleep.ts
import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const sleepRecords = sqliteTable('sleep_records', {
  id: text('id').primaryKey(), // ULID
  userId: text('user_id').notNull(),
  bedtime: integer('bedtime', { mode: 'timestamp' }).notNull(),
  wakeTime: integer('wake_time', { mode: 'timestamp' }),
  targetWakeTime: integer('target_wake_time', { mode: 'timestamp' }).notNull(),
  smartWakeWindow: integer('smart_wake_window').default(30), // minutes
  sleepScore: integer('sleep_score'), // 0-100
  sleepDuration: integer('sleep_duration'), // minutes
  // Phases detected by sensors
  lightSleepMins: integer('light_sleep_mins'),
  deepSleepMins: integer('deep_sleep_mins'),
  remSleepMins: integer('rem_sleep_mins'),
  awakeMins: integer('awake_mins'),
  // Audio
  snoringDetected: integer('snoring_detected', { mode: 'boolean' }),
  audioRecordingPath: text('audio_recording_path'),
  // Sync
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

// packages/db/src/schema/journal.ts
export const gratitudeEntries = sqliteTable('gratitude_entries', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  content: text('content').notNull(), // Encrypted at app level
  mood: integer('mood'), // 1-5 scale
  tags: text('tags'), // JSON array
  photoPath: text('photo_path'),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

// packages/db/src/schema/affirmation.ts
export const affirmations = sqliteTable('affirmations', {
  id: text('id').primaryKey(),
  userId: text('user_id'),        // null = system affirmation
  content: text('content').notNull(),
  category: text('category').notNull(), // self-love, confidence, health...
  isFavorite: integer('is_favorite', { mode: 'boolean' }).default(false),
  timesShown: integer('times_shown').default(0),
  lastShownAt: integer('last_shown_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

// packages/db/src/schema/alarm.ts
export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  time: text('time').notNull(), // HH:mm format
  label: text('label'),
  enabled: integer('enabled', { mode: 'boolean' }).default(true),
  repeatDays: text('repeat_days'), // JSON: [1,2,3,4,5] (Mon-Fri)
  soundId: text('sound_id').default('default'),
  vibration: integer('vibration', { mode: 'boolean' }).default(true),
  smartWake: integer('smart_wake', { mode: 'boolean' }).default(false),
  smartWakeWindow: integer('smart_wake_window').default(30),
  dismissType: text('dismiss_type').default('swipe'), // swipe, math, shake, photo
  snoozeEnabled: integer('snooze_enabled', { mode: 'boolean' }).default(true),
  snoozeDuration: integer('snooze_duration').default(9), // minutes
  // Morning routine
  showAffirmation: integer('show_affirmation', { mode: 'boolean' }).default(true),
  showGratitudePrompt: integer('show_gratitude_prompt', { mode: 'boolean' }).default(false),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

// packages/db/src/schema/user.ts
export const userStats = sqliteTable('user_stats', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().unique(),
  currentStreak: integer('current_streak').default(0),
  longestStreak: integer('longest_streak').default(0),
  totalGratitudeEntries: integer('total_gratitude_entries').default(0),
  totalSleepSessions: integer('total_sleep_sessions').default(0),
  avgSleepScore: real('avg_sleep_score'),
  lastActiveDate: text('last_active_date'), // YYYY-MM-DD
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});
```

### Sync Architecture: PowerSync + Supabase

**Decision: PowerSync para sync, NO manual ni CRDTs.**

**Por que PowerSync:**
- Sync bidireccional automatico Postgres <-> SQLite
- Basado en WAL replication (no polling)
- Offline-first: lee/escribe SQLite local, cola cambios para subir
- Conflict resolution configurable
- React Native SDK oficial
- Free tier: 2GB sync/mes, 50 conexiones concurrentes

**Por que NO CRDTs:**
- Complejidad enorme para implementar bien
- Para wellness data, last-write-wins es suficiente
- El usuario tipico usa 1 solo dispositivo
- CRDTs agregan overhead de metadata significativo

**Por que NO sync manual:**
- Conflict resolution es un problema resuelto (no reinventar)
- Edge cases infinitos (network interruptions, partial writes)
- PowerSync maneja todo esto por $0 en free tier

**Sync flow:**
```
[Mobile SQLite] <--PowerSync SDK--> [PowerSync Cloud] <--WAL--> [Supabase Postgres]
     |                                                               |
     | Local reads/writes                                   RLS policies
     | (instant, offline)                                   Edge Functions
```

**Costo proyectado de PowerSync:**
- 0-1K usuarios: Free ($0)
- 1K-10K usuarios: Pro ($49/mes)
- 10K-50K usuarios: Pro con overages (~$100-200/mes)
- 50K+: Team ($599/mes)

### Data Encryption

Para datos sensibles (journal entries, AI chat):

```typescript
// Encryption at app level using expo-crypto
import * as Crypto from 'expo-crypto';

// SQLCipher for entire database encryption
// In app.json plugin config:
// ["expo-sqlite", { "useSQLCipher": true }]

// Para campos individuales sensibles:
// Encrypt before insert, decrypt after read
// Key derivada del user password via PBKDF2
```

La DB principal usa SQLCipher (full-database encryption). Los journal entries se encriptan adicionalmente a nivel de campo antes de insertarlos, usando una clave derivada del usuario. Esto da doble capa: si alguien extrae el archivo .db, no puede leer nada.

---

## 4. BACKEND ARCHITECTURE

### Decision: Supabase como backend principal

### Por que Supabase y no las alternativas

| Criterio | Supabase | Cloudflare Workers + D1 | PocketBase |
|----------|----------|------------------------|------------|
| Auth built-in | Si (Google, Apple, email, magic link) | No (implementar manual) | Si |
| Database | Postgres (potente) | D1 SQLite (limitado) | SQLite |
| Realtime | Built-in | Durable Objects (complejo) | No |
| Storage | Built-in (S3-compatible) | R2 | Local |
| Edge Functions | Deno (simple) | Workers (excelente) | No |
| Vector/AI | pgvector built-in | Vectorize (beta) | No |
| Sync con PowerSync | Oficial | No | No |
| Row Level Security | Built-in | Manual | Basico |
| Pricing (inicio) | $0 (generous free) | $0 (generous free) | $0 (self-host) |
| Escalabilidad | Excelente | Excelente | Limitada |
| Vendor lock-in | Medio (es Postgres, migrable) | Alto (Cloudflare APIs) | Bajo |

**Supabase gana** por la integracion completa: Auth + DB + Storage + Edge Functions + Realtime + pgvector + PowerSync support. Todo en un solo servicio. Para solo dev, minimizar servicios es critico.

**Cloudflare Workers** se mantiene como opcion B para funciones edge-heavy (procesamiento de audio, AI proxy con baja latencia). Se puede usar **hybrid**: Supabase para core + Cloudflare Workers para funciones especificas.

### Supabase Pricing (actualizado)

| Tier | Costo | Database | Storage | Bandwidth | Auth MAUs | Edge Functions |
|------|-------|----------|---------|-----------|-----------|----------------|
| Free | $0 | 500MB | 1GB | 2GB | 50K | 500K invocaciones |
| Pro | $25/mes | 8GB | 100GB | 250GB | 100K | 2M invocaciones |
| Team | $599/mes | 8GB + addons | 100GB | 250GB | 100K | 2M + |

**Importante:** Free tier es MUY generoso para MVP. 500MB de DB + 50K auth users + 500K edge function calls. No necesitas pagar hasta tener traccion real.

### Row Level Security (RLS) Patterns

```sql
-- Users can only see their own data
CREATE POLICY "Users see own sleep records"
ON sleep_records FOR SELECT
USING (auth.uid() = user_id);

-- Users can only insert their own data
CREATE POLICY "Users insert own records"
ON sleep_records FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own data
CREATE POLICY "Users update own records"
ON sleep_records FOR UPDATE
USING (auth.uid() = user_id);

-- Service role bypass for Edge Functions
-- (use supabase service key only in server-side code)
```

### Edge Functions para AI

```typescript
// supabase/functions/ai-coach/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Anthropic from 'npm:@anthropic-ai/sdk';

serve(async (req) => {
  const { sleepData, journalEntries, userProfile } = await req.json();

  const client = new Anthropic({
    apiKey: Deno.env.get('ANTHROPIC_API_KEY'),
  });

  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 500,
    cache_control: { type: 'ephemeral' }, // Cache user profile
    system: WELLNESS_COACH_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: buildCoachContext(sleepData, journalEntries, userProfile),
      },
    ],
  });

  return new Response(JSON.stringify({ message: response.content }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
```

### Storage para Audio Recordings

Supabase Storage para recordings de sueno:
- Bucket privado con RLS
- Upload directo desde el movil con pre-signed URLs
- Limite de 50MB por archivo (suficiente para 8h de audio comprimido)
- Lifecycle rules: auto-delete despues de 30 dias (configurable)

### Background Jobs

**pg_cron** para tareas periodicas en Supabase:
```sql
-- Daily: calcular sleep scores agregados
SELECT cron.schedule(
  'daily-sleep-stats',
  '0 6 * * *', -- 6am UTC
  $$SELECT compute_daily_sleep_stats()$$
);

-- Weekly: generar AI insights
SELECT cron.schedule(
  'weekly-ai-insights',
  '0 9 * * 1', -- Lunes 9am UTC
  $$SELECT generate_weekly_insights()$$
);
```

Para tareas mas complejas (procesamiento de audio, batch AI):
- **Inngest** como event-driven workflow engine
- Trigger desde Supabase webhooks
- Retries automaticos, rate limiting, logging
- Free tier: 25K events/mes

### API Design: Sin tRPC, sin GraphQL

**Decision: REST con Supabase client SDK + Edge Functions.**

- tRPC requiere un server custom que contradice usar Supabase
- GraphQL es overkill para este tipo de app
- Supabase JS client ya da type-safety con generated types
- Edge Functions para endpoints custom (AI, procesamiento)

```bash
# Generar tipos de Supabase
npx supabase gen types typescript --project-id <ref> > packages/shared/src/types/database.ts
```

---

## 5. AI SYSTEM ARCHITECTURE

### Modelo de AI: Claude Haiku 4.5 como principal

| Tarea | Modelo | Razon | Costo estimado |
|-------|--------|-------|----------------|
| Daily coaching tips | Haiku 4.5 | Rapido, barato, suficiente | ~$0.001/user/dia |
| Sleep analysis | Haiku 4.5 | Datos estructurados, patrones simples | ~$0.002/analisis |
| Affirmation generation | Haiku 4.5 | Texto corto, creativo basico | ~$0.0005/batch |
| Deep wellness conversation | Sonnet 4 | Necesita mas empatia/profundidad | ~$0.01/conversacion |
| Weekly insights report | Sonnet 4 | Analisis complejo de tendencias | ~$0.005/reporte |

**Costo estimado por usuario activo/mes: $0.05-0.15**

### Prompt Caching Strategy

Anthropic prompt caching reduce costos 90% en cache hits:

```
Cache Layer 1 (STATIC - casi nunca cambia):
├── System prompt del wellness coach (~2K tokens)
├── Knowledge base de sleep science (~4K tokens)
├── CBT-I techniques reference (~3K tokens)
└── Safety guidelines (~1K tokens)
    = ~10K tokens cached, TTL 1h ($0.10/MTok read vs $1/MTok fresh)

Cache Layer 2 (PER-USER - cambia diario):
├── User profile + preferences (~500 tokens)
├── Recent sleep data (7 dias) (~800 tokens)
└── Recent journal summary (~500 tokens)
    = ~1.8K tokens cached, TTL 5min
```

**Savings con caching:**
- Sin cache: ~10K tokens * $1/MTok = $0.01 por request
- Con cache hit: ~10K tokens * $0.10/MTok = $0.001 por request
- **90% reduction** en el bloque estatico

### RAG System para Wellness Knowledge

**Stack: Supabase pgvector + Claude embeddings**

```sql
-- Table para knowledge base
CREATE TABLE wellness_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  category TEXT NOT NULL, -- sleep-science, cbt-i, mindfulness, nutrition
  embedding VECTOR(1024), -- Dimension depends on model
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index para busqueda rapida
CREATE INDEX ON wellness_knowledge
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Funcion de busqueda semantica
CREATE FUNCTION match_knowledge(
  query_embedding VECTOR(1024),
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 5
) RETURNS TABLE (id UUID, content TEXT, similarity FLOAT)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT wk.id, wk.content, 1 - (wk.embedding <=> query_embedding) AS similarity
  FROM wellness_knowledge wk
  WHERE 1 - (wk.embedding <=> query_embedding) > match_threshold
  ORDER BY wk.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
```

**Que indexar:**
- Sleep hygiene guidelines (National Sleep Foundation)
- CBT-I (Cognitive Behavioral Therapy for Insomnia) techniques
- Mindfulness and gratitude research summaries
- Affirmation libraries categorized por tema
- Common sleep disorders info (para referir a profesionales)
- Nutrition and exercise impact on sleep

**Chunking strategy:**
- Chunks de 300-500 tokens con 50 tokens de overlap
- Un chunk = un concepto/tecnica completa
- Metadata: source, category, difficulty level

### On-Device vs Cloud AI

| Tarea | Donde | Razon |
|-------|-------|-------|
| Snoring detection | On-device | Privacidad, no subir audio |
| Sleep phase estimation | On-device | Real-time, no latencia |
| Simple affirmation selection | On-device | No necesita AI, reglas simples |
| Mood sentiment analysis | On-device | TFLite model pequeno |
| Coaching conversation | Cloud (Claude) | Requiere LLM completo |
| Weekly sleep analysis | Cloud (Claude) | Analisis complejo |
| Custom affirmation generation | Cloud (Claude) | Creatividad |
| Knowledge base search | Cloud (pgvector) | DB centralizada |

**On-device pipeline:**
- TensorFlow Lite para modelos de audio (snoring, ~5MB model)
- Heuristic algorithms para sleep phases (acelerometro)
- Reglas basadas en datos para seleccion de affirmations

### AI Safety Guardrails

**CRITICO para una wellness app:**

1. **Disclaimer permanente**: "No soy profesional de salud mental. Si necesitas ayuda urgente, contacta [linea de crisis]"

2. **Deteccion de crisis**:
```typescript
const CRISIS_KEYWORDS = [
  'suicid', 'kill myself', 'end my life', 'self-harm',
  'don\'t want to live', 'no reason to live',
  // Espanol
  'suicid', 'matarme', 'acabar con mi vida', 'autolesion',
];

// En CADA respuesta del AI coach, verificar input del usuario
function checkForCrisis(userMessage: string): boolean {
  const normalized = userMessage.toLowerCase();
  return CRISIS_KEYWORDS.some(kw => normalized.includes(kw));
}

// Si detectado: NO responder con AI coach
// Mostrar recursos de crisis inmediatamente:
// - Linea Nacional de Prevencion del Suicidio
// - 988 Suicide & Crisis Lifeline (US)
// - Boton de llamada directa
```

3. **System prompt boundaries**:
- NO diagnosticar condiciones medicas
- NO recomendar medicamentos
- NO reemplazar terapia profesional
- SI sugerir hablar con profesional cuando apropiado
- SI ofrecer tecnicas de mindfulness/respiracion basicas

4. **Content moderation** para affirmations user-generated:
- Filtro basico de toxicidad antes de guardar
- NO permitir affirmations que promuevan danio
- Reportar contenido preocupante (con consentimiento)

5. **Rate limiting** en conversaciones:
- Max 20 mensajes por sesion de coaching
- Cooldown de 1 hora entre sesiones intensas
- Recordatorio de que es una herramienta, no un terapeuta

---

## 6. TESTING ARCHITECTURE

### Estrategia pragmatica para solo dev

**Regla 80/20**: El 80% del valor viene del 20% de los tests correctos.

### Piramide de testing adaptada

```
        /\
       /E2E\        5-10 flujos criticos (Maestro)
      /------\
     / Integr \     Hooks + stores + DB queries
    /----------\
   / Unit Tests \   Utils, pure functions, validators
  /--------------\
```

### Unit Tests: Jest

```typescript
// packages/shared/src/utils/__tests__/sleep-score.test.ts
import { calculateSleepScore } from '../sleep-score';

describe('calculateSleepScore', () => {
  it('returns 100 for perfect 8h sleep', () => {
    expect(calculateSleepScore({
      duration: 480, // 8 hours
      deepSleepPct: 0.25,
      remPct: 0.20,
      awakenings: 0,
    })).toBe(100);
  });

  it('penalizes less than 6h sleep', () => {
    const score = calculateSleepScore({
      duration: 300, // 5 hours
      deepSleepPct: 0.25,
      remPct: 0.20,
      awakenings: 1,
    });
    expect(score).toBeLessThan(70);
  });
});
```

**Que testear con unit tests:**
- Funciones puras en `packages/shared/utils/`
- Zod validations en `packages/shared/validation/`
- Sleep score calculations
- Streak algorithms
- Date/time utilities
- Alarm scheduling logic

### Integration Tests: React Native Testing Library

```typescript
// src/features/alarm/hooks/__tests__/useAlarms.test.tsx
import { renderHook, act } from '@testing-library/react-native';
import { useAlarmStore } from '../stores/alarm.store';

describe('useAlarmStore', () => {
  beforeEach(() => {
    useAlarmStore.getState().alarms = [];
  });

  it('adds and toggles alarm', () => {
    const { result } = renderHook(() => useAlarmStore());

    act(() => {
      result.current.addAlarm({
        id: '1',
        time: '07:00',
        enabled: true,
        // ...
      });
    });

    expect(result.current.alarms).toHaveLength(1);

    act(() => {
      result.current.toggleAlarm('1');
    });

    expect(result.current.alarms[0].enabled).toBe(false);
  });
});
```

### E2E Tests: Maestro

**Decision: Maestro sobre Detox y Appium.**

| Criterio | Maestro | Detox | Appium |
|----------|---------|-------|--------|
| Setup | 1 comando | Complejo | Muy complejo |
| Syntax | YAML (simple) | JS (verbose) | Multi-lenguaje |
| Velocidad | Rapido | Medio | Lento |
| Estabilidad | Alta (no flaky) | Media (flaky) | Baja |
| React Native | Excelente | Bueno | Bueno |
| CI integration | GitHub Actions | Si | Si |
| Learning curve | 1 hora | 1 dia | 2 dias |
| Cloud option | Si (paid) | No | Sauce Labs |

```yaml
# e2e/flows/morning-routine.yaml
appId: com.serenity.app
---
- launchApp
- assertVisible: "Good Morning"
- tapOn: "Dismiss Alarm"
- assertVisible: "Today's Affirmation"
- tapOn: "Next"
- assertVisible: "What are you grateful for?"
- inputText: "Beautiful sunrise today"
- tapOn: "Save"
- assertVisible: "Streak: 5 days"
```

```yaml
# e2e/flows/create-alarm.yaml
appId: com.serenity.app
---
- launchApp
- tapOn: "Alarm"
- tapOn: "Add Alarm"
- inputText:
    id: "alarm-time"
    text: "06:30"
- tapOn: "Smart Wake"
- tapOn: "Save"
- assertVisible: "06:30"
- assertVisible: "Smart Wake"
```

### Test Coverage Targets (realistas para solo dev)

| Capa | Target | Prioridad |
|------|--------|-----------|
| Utils/validators | 90%+ | Alta |
| Stores (Zustand) | 80%+ | Alta |
| Hooks | 60%+ | Media |
| Components | 40%+ | Baja |
| E2E flows | 5-10 criticos | Alta |
| Snapshot tests | NO USAR | - |

**Snapshot tests**: No valen la pena. Generan ruido, se actualizan sin revisar, dan falsa sensacion de cobertura. Mejor invertir en E2E con Maestro.

### CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo lint typecheck test

  e2e:
    needs: quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: mobile-dev-inc/action-maestro-cloud@v2
        with:
          api-key: ${{ secrets.MAESTRO_CLOUD_KEY }}
          app-file: app-release.apk
          workspace: e2e/flows/

  eas-build:
    needs: [quality]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: eas build --platform all --non-interactive --profile preview

  eas-update:
    needs: [quality]
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: eas update --branch preview --message "${{ github.event.pull_request.title }}"
```

---

## 7. OBSERVABILITY AND ANALYTICS

### Error Tracking: Sentry

**Decision: Sentry** (no Bugsnag, no Firebase Crashlytics)

- React Native SDK oficial con source maps
- Session replay para ver exactamente que paso
- Performance monitoring (time-to-interactive, slow frames)
- Free tier: 5K errors/mes, 10K transactions/mes
- Setup: 1 comando (`npx @sentry/wizard@latest -i reactNative`)

```typescript
// App root
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: 'https://xxx@sentry.io/xxx',
  tracesSampleRate: 0.2,     // 20% de transactions
  replaysSessionSampleRate: 0,  // No grabar todas las sesiones
  replaysOnErrorSampleRate: 1,  // Grabar 100% de sesiones con error
  integrations: [
    Sentry.mobileReplayIntegration(),
  ],
});
```

### Analytics: PostHog

**Decision: PostHog** (no Mixpanel, no Amplitude)

| Criterio | PostHog | Mixpanel | Amplitude |
|----------|---------|----------|-----------|
| Free tier | 1M events/mes | 20M events/mes | 50K MTU |
| Feature flags | Incluido | No | No |
| Session replay | Incluido | No | Session Replay addon |
| Self-host option | Si | No | No |
| Privacy | EU hosting option | US only | US only |
| React Native SDK | Si | Si | Si |
| Pricing transparencia | Excelente | Confusa | Confusa |

**PostHog gana** porque incluye analytics + feature flags + session replay en un solo servicio. 1M events/mes gratis es suficiente para 10K+ usuarios.

**Eventos clave a trackear:**

```typescript
// Engagement
posthog.capture('alarm_created', { smartWake: true, repeatDays: 5 });
posthog.capture('alarm_dismissed', { method: 'swipe', snoozeCount: 0 });
posthog.capture('gratitude_entry_saved', { wordCount: 45, mood: 4 });
posthog.capture('affirmation_viewed', { category: 'confidence' });
posthog.capture('affirmation_favorited');
posthog.capture('coach_conversation_started');
posthog.capture('coach_message_sent', { messageLength: 120 });

// Sleep
posthog.capture('sleep_tracking_started');
posthog.capture('sleep_tracking_completed', { duration: 450, score: 82 });

// Retention
posthog.capture('streak_milestone', { days: 7 });
posthog.capture('streak_milestone', { days: 30 });

// Monetization
posthog.capture('paywall_viewed', { trigger: 'coach_limit' });
posthog.capture('subscription_started', { plan: 'monthly' });
```

### Feature Flags: PostHog (incluido)

No necesitas un servicio separado. PostHog feature flags:

```typescript
// Gradual rollout de nuevo feature
if (posthog.isFeatureEnabled('smart-wake-v2')) {
  // New smart wake algorithm
}

// A/B testing
const variant = posthog.getFeatureFlag('onboarding-flow');
// 'control' | 'variant-a' | 'variant-b'
```

### Performance Monitoring

Metricas criticas para sleep tracking app:

| Metrica | Target | Herramienta |
|---------|--------|-------------|
| Cold start | < 2s | Sentry Performance |
| TTI (time to interactive) | < 3s | Sentry Performance |
| JS frame rate | 60 FPS | RN Performance Monitor |
| Battery drain (8h tracking) | < 15% | Custom metric + PostHog |
| Memory usage (during tracking) | < 200MB | Custom metric |
| Crash-free sessions | > 99.5% | Sentry |
| API latency (p95) | < 500ms | Sentry |

---

## 8. SECURITY ARCHITECTURE

### Health Data Protection

Esta app maneja datos de salud. Aunque no es HIPAA-compliant (requiere certificacion formal), seguir **HIPAA-adjacent best practices**:

1. **Encryption at rest**: SQLCipher para la DB local
2. **Encryption in transit**: HTTPS obligatorio (Supabase default)
3. **Encryption at field level**: Journal entries encriptados antes de guardar
4. **Minimal data collection**: Solo guardar lo necesario
5. **Data retention policy**: Auto-delete recordings despues de 30 dias
6. **User data export**: Boton para exportar todos sus datos (GDPR Art. 20)
7. **Right to deletion**: Boton para borrar cuenta + todos los datos

### Storage Security Layers

```
┌──────────────────────────────────────────┐
│ expo-secure-store (OS Keychain/Keystore) │
│ ├── JWT access token                     │
│ ├── JWT refresh token                    │
│ ├── Encryption key (for journal)         │
│ └── Biometric-protected master key       │
├──────────────────────────────────────────┤
│ MMKV (AES-256 encrypted)                 │
│ ├── User preferences                     │
│ ├── Feature flags cache                  │
│ ├── Theme settings                       │
│ └── Onboarding state                     │
├──────────────────────────────────────────┤
│ SQLite + SQLCipher (full DB encryption)  │
│ ├── Sleep records                        │
│ ├── Alarms                               │
│ ├── Gratitude entries (field-encrypted)  │
│ ├── Affirmations                         │
│ ├── AI chat history (field-encrypted)    │
│ └── User stats                           │
├──────────────────────────────────────────┤
│ File System (app-private directory)      │
│ ├── Audio recordings (encrypted)         │
│ └── Cached assets                        │
└──────────────────────────────────────────┘
```

### Biometric Auth para Journal Privado

```typescript
import * as LocalAuthentication from 'expo-local-authentication';

async function unlockJournal(): Promise<boolean> {
  const compatible = await LocalAuthentication.hasHardwareAsync();
  if (!compatible) return true; // Fallback: allow access

  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (!enrolled) return true; // No biometrics configured

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock your journal',
    cancelLabel: 'Cancel',
    disableDeviceFallback: false, // Allow PIN fallback
    fallbackLabel: 'Use passcode',
  });

  return result.success;
}
```

### API Security

1. **JWT con refresh tokens** (Supabase Auth maneja esto):
   - Access token: 1 hora de vida
   - Refresh token: 30 dias
   - Auto-refresh via Supabase JS client

2. **Rate limiting** en Edge Functions:
   - AI coach: 30 requests/hora por usuario
   - Auth: 5 intentos/15 min
   - General API: 100 requests/min

3. **Input validation** con Zod en CADA endpoint:
```typescript
import { z } from 'zod';

const GratitudeEntrySchema = z.object({
  content: z.string().min(1).max(5000),
  mood: z.number().int().min(1).max(5),
  tags: z.array(z.string().max(50)).max(10).optional(),
});
```

### Audio Recording Privacy

**Consideraciones legales:**
- Informar claramente que la app graba audio durante el sueno
- Consentimiento explicito antes de activar grabacion
- Audio procesado on-device para snoring detection
- Audio raw NUNCA se sube al servidor por default
- Opcion del usuario para guardar clips de snoring (opt-in)
- Auto-delete en 30 dias con notificacion previa

---

## 9. PERFORMANCE OPTIMIZATION

### App Startup Optimization

**Target: Cold start < 2 segundos**

1. **Hermes engine** (incluido en Expo SDK 52+): Bytecode pre-compilado
2. **Lazy loading de features**:
```typescript
// Solo cargar coach cuando el usuario navega ahi
const CoachScreen = React.lazy(() => import('@/features/coach/screens/CoachScreen'));
```

3. **Minimal root component**: Solo auth check + navigation setup
4. **MMKV para datos criticos de startup**: Theme, auth state, last screen
5. **Preload critico, defer el resto**:
```typescript
// _layout.tsx
const [fontsLoaded] = useFonts({
  'Inter-Regular': require('./assets/fonts/Inter-Regular.ttf'),
});
// DB init en paralelo con font loading
```

### Battery Optimization (CRITICO para sleep tracking)

**El reto**: La app corre 6-8 horas continuas durante la noche.

**Estrategia por capas:**

```
Prioridad 1: Foreground Service (Android)
├── Mantiene la app viva toda la noche
├── Muestra notificacion persistente "Sleep tracking active"
├── Requiere: android.permission.FOREGROUND_SERVICE
└── expo-task-manager para registrar la tarea

Prioridad 2: Sensor Sampling Optimizado
├── Acelerometro: 1 sample/segundo (no 200Hz!)
│   └── Suficiente para detectar movimiento en sueno
├── Microfono: sample 30s cada 5 min
│   └── Analizar on-device, descartar si no hay snoring
└── NO usar giroscopio (innecesario, gasta bateria)

Prioridad 3: Processing Batched
├── Acumular datos en buffer de 5 minutos
├── Procesar batch -> determinar sleep phase
├── Guardar resultado en SQLite
└── NO procesar cada sample individualmente

Prioridad 4: Screen Off
├── expo-keep-awake solo para la pantalla de tracking
├── Desactivar al empezar a dormir
└── Reactivar solo cuando la alarma suena
```

**Budget de bateria target: < 10-15% en 8 horas**

```typescript
// Configuracion de sensores optimizada para bateria
const ACCELEROMETER_INTERVAL = 1000; // 1 sample/sec (no 5ms!)
const AUDIO_SAMPLE_DURATION = 30_000; // 30 seconds
const AUDIO_SAMPLE_INTERVAL = 300_000; // Every 5 minutes
const BATCH_PROCESS_INTERVAL = 300_000; // Process every 5 min
```

### Android Battery Optimization Whitelisting

```typescript
// Pedir al usuario que desactive battery optimization para la app
import { Linking, Platform } from 'react-native';

if (Platform.OS === 'android') {
  // Guiar al usuario a Settings > Battery > Unrestricted
  Linking.openSettings();
}
// Tambien: REQUEST_IGNORE_BATTERY_OPTIMIZATIONS permission
```

### Memory Management During Night Tracking

```
Budget de memoria para sesion nocturna:
├── Audio buffer: ~10MB (rotativo)
├── Sensor buffer: ~5MB (5 min window)
├── SQLite WAL: ~20MB max
├── React Native runtime: ~80MB
├── UI (minimized): ~20MB
└── Total target: < 150MB
    (Android mata procesos > 512MB tipicamente)
```

### Bundle Size Optimization

| Tecnica | Impacto |
|---------|---------|
| Hermes (bytecode) | -30% tamano JS |
| Tree shaking | Automatico con Metro |
| Lazy routes (Expo Router) | Split por pantalla |
| Optimizar imagenes (WebP) | -60% vs PNG |
| Animations: Rive > Lottie | Rive: ~10KB vs Lottie: ~50KB por animacion |
| Remove unused expo modules | expo-doctor identifica |

**Rive vs Lottie:**
- Rive: archivos 10x mas pequenos, interactividad programable, state machines
- Lottie: ecosistema mas grande, After Effects workflow
- **Decision: Rive** para animaciones interactivas (breathing exercise, sleep visualization), Lottie para animaciones simples (loading, success)

### List Performance

```typescript
// FlashList en vez de FlatList (Shopify, 10x mas rapido)
import { FlashList } from '@shopify/flash-list';

<FlashList
  data={affirmations}
  renderItem={({ item }) => <AffirmationCard affirmation={item} />}
  estimatedItemSize={120}
  keyExtractor={(item) => item.id}
/>
```

---

## 10. DEPLOYMENT AND DISTRIBUTION

### EAS Build Strategy

**Free tier (suficiente para empezar):**
- 15 builds Android + 15 builds iOS por mes
- Queue priority: baja (10-30 min de espera)
- Build timeout: 45 min

**Workflow:**

```
Development:
  Local dev (Expo Go o dev build)
  ↓
  PR → EAS Update (OTA preview para testers)
  ↓
  Merge to main → EAS Build (preview profile)
  ↓
Release:
  Tag v1.x.x → EAS Build (production profile)
  ↓
  EAS Submit → Play Store / App Store
```

**eas.json:**
```json
{
  "cli": { "version": ">= 13.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "autoIncrement": true,
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "internal"
      }
    }
  }
}
```

### Play Store Rollout Strategy

```
Fase 1: Internal Testing (tu cuenta + 5 testers)
  ├── Validar flujos criticos
  ├── Verificar alarma en 5+ dispositivos
  └── Duracion: 1-2 semanas

Fase 2: Closed Beta (50-100 usuarios invitados)
  ├── Feedback form integrado
  ├── Monitor Sentry crashes
  ├── Iterar rapido con EAS Update (OTA)
  └── Duracion: 2-4 semanas

Fase 3: Open Beta (cualquiera puede unirse)
  ├── ASO: optimizar listing
  ├── Monitor retention D1, D7, D30
  ├── A/B test onboarding con PostHog
  └── Duracion: 2-4 semanas

Fase 4: Production (100% rollout)
  ├── Staged rollout: 5% → 20% → 50% → 100%
  ├── Monitor crash rate < 0.5%
  └── Hotfixes via EAS Update (sin review)
```

### OTA Updates (EAS Update)

**Poder critico**: Actualizar JS bundle SIN pasar por review de Play Store.

Util para:
- Bug fixes urgentes
- Copys y traducciones
- Ajustes de UI
- Nuevos prompts de AI
- Feature flag changes

**NO se puede** actualizar via OTA:
- Native modules nuevos
- Permissions nuevos
- SDK version changes

### Versioning Strategy

```
Semantic Versioning:
  MAJOR.MINOR.PATCH (e.g., 1.3.2)

  MAJOR: Breaking changes, redesign completo
  MINOR: New feature (smart wake, new journal type)
  PATCH: Bug fixes, improvements

Build number: Auto-increment via EAS

Git tags: v1.0.0, v1.1.0, v1.1.1

Branch strategy:
  main → production builds
  develop → preview builds
  feat/* → feature branches
  fix/* → bug fix branches
```

### App Store Optimization (ASO)

**Keywords principales** (investigar volumen):
- smart alarm, gentle alarm, sleep tracker
- gratitude journal, daily affirmations
- wellness coach, AI coach, self-care
- morning routine, sleep sounds
- mindfulness, meditation timer

**Screenshot strategy**: 5-8 screenshots mostrando:
1. Smart alarm with sunrise animation
2. Personalized affirmation card
3. Gratitude journal with mood tracker
4. Sleep report with score
5. AI coach conversation
6. Streak/progress dashboard

---

## 11. SCALABILITY MILESTONES

### 0-1K Usuarios (MVP - Meses 1-6)

**Infraestructura:**
- Supabase Free tier ($0)
- PowerSync Free tier ($0)
- EAS Free tier ($0)
- Sentry Free tier ($0)
- PostHog Free tier ($0)

**Costo total: $0-25/mes** (dominio + Apple Developer $99/ano)

**Que es suficiente:**
- Single Supabase project
- SQLite local + PowerSync sync
- Edge Functions para AI (500K calls gratis)
- 500MB database (sobra para 1K users)
- No CDN necesario
- No caching layer

**Arquitectura:**
```
[Mobile App] → [Supabase Free]
                ├── Auth
                ├── Postgres (500MB)
                ├── Storage (1GB)
                ├── Edge Functions
                └── PowerSync Free
```

### 1K-10K Usuarios (Growth - Meses 6-12)

**Cambios necesarios:**
- Supabase Pro ($25/mes) - mas DB, mas bandwidth
- PowerSync Pro ($49/mes) - 1K concurrent connections
- EAS Starter ($19/mes) - builds mas rapidos
- Anthropic costs: ~$50-150/mes (AI coaching)

**Costo total: ~$150-300/mes**

**Que necesita cambiar:**
- Implementar caching en Edge Functions (Redis/KV)
- Optimizar queries de Postgres (indices, EXPLAIN ANALYZE)
- Setup monitoring alertas (Sentry + PostHog)
- Considerar CDN para assets estaticos (sounds, animations)
- Background job queue para batch AI processing

**Arquitectura:**
```
[Mobile App] → [Supabase Pro]
                ├── Auth (10K MAU included)
                ├── Postgres (8GB) + pgvector
                ├── Storage (100GB)
                ├── Edge Functions (2M calls)
                ├── pg_cron (background jobs)
                └── [PowerSync Pro]

[Inngest] ← webhooks ← [Supabase]
  └── Batch AI processing
  └── Weekly reports
```

### 10K-100K Usuarios (Scale - Meses 12-24)

**Cambios necesarios:**
- Supabase Pro + compute addon ($25 + ~$50-100/mes)
- PowerSync Team ($599/mes) - 10K concurrent
- EAS Production ($199/mes)
- Anthropic costs: ~$500-1500/mes
- Cloudflare R2 para audio storage ($15/TB)
- Custom domain + CDN

**Costo total: ~$1,000-2,500/mes**

**Que necesita cambiar:**
- **Database**: Read replicas para queries pesados
- **Storage**: Migrar audio a Cloudflare R2 (sin egress fees)
- **AI**: Batch processing obligatorio, prompt caching agresivo
- **CDN**: Cloudflare para assets + API caching
- **Monitoring**: Alertas avanzadas, on-call rotation (solo tu)
- **Database schema**: Partitioning por fecha en sleep_records
- **API**: Rate limiting por plan de usuario (free vs premium)

**Arquitectura:**
```
[Mobile App] → [Cloudflare CDN] → [Supabase Pro + Compute]
                                    ├── Auth (100K MAU)
                                    ├── Postgres + Read Replica
                                    │   └── pgvector (RAG)
                                    ├── Edge Functions
                                    └── [PowerSync Team]

[Cloudflare R2] ← audio uploads ← [Mobile App]

[Inngest] ← webhooks ← [Supabase]
  ├── Batch AI (Claude Haiku)
  ├── Weekly reports (Claude Sonnet)
  ├── Audio processing pipeline
  └── Notification scheduling
```

### 100K-1M Usuarios (Enterprise - Meses 24+)

**Cambios necesarios:**
- Supabase Team/Enterprise ($599+/mes)
- PowerSync Enterprise (custom)
- Multi-region deployment
- Dedicated Postgres instances
- AI: Negociar pricing con Anthropic (volume discount)
- Equipo: YA NO ERES SOLO DEV (contratar 2-3 personas)

**Costo total: ~$5,000-15,000/mes**

**Que necesita cambiar:**
- **Multi-region**: Supabase en US + EU (GDPR)
- **Database**: Sharding por region, connection pooling (PgBouncer)
- **Microservices**: Separar AI service, notification service, audio processing
- **Queue system**: Dedicado (BullMQ o equivalente)
- **Kubernetes/containers**: Para servicios custom (NO en Termux)
- **Data warehouse**: Para analytics avanzados
- **Compliance**: GDPR audit, privacy policy review legal
- **SLA**: 99.9% uptime target

**Esta etapa requiere repensar la arquitectura.** Pero la base (Expo + Supabase + PowerSync) escala hasta 100K sin cambios mayores.

---

## RESUMEN DE STACK FINAL

```
MONOREPO:        Turborepo + pnpm workspaces
FRAMEWORK:       React Native + Expo SDK 55
NAVIGATION:      Expo Router v4
STATE:           Zustand (per-feature stores)
STYLING:         Nativewind (Tailwind for RN) o Tamagui
DB LOCAL:        expo-sqlite + Drizzle ORM + SQLCipher
KV STORE:        MMKV (preferences, cache)
SECURE STORE:    expo-secure-store (tokens, keys)
SYNC:            PowerSync + Supabase
BACKEND:         Supabase (Auth + DB + Storage + Edge Functions)
AI:              Claude Haiku 4.5 (daily) + Sonnet 4 (deep)
AI KNOWLEDGE:    Supabase pgvector (RAG)
AUDIO:           expo-audio (background recording)
SENSORS:         expo-sensors (accelerometer for sleep)
NOTIFICATIONS:   expo-notifications (alarms, reminders)
ANIMATIONS:      Rive (interactive) + Reanimated (gestures)
LISTS:           FlashList (Shopify)
TESTING:         Jest + RNTL + Maestro (E2E)
ERROR TRACKING:  Sentry
ANALYTICS:       PostHog (analytics + feature flags)
CI/CD:           GitHub Actions + EAS Build/Update/Submit
DEPLOYMENT:      EAS + Play Store staged rollout
OTA UPDATES:     EAS Update
```

**Costo inicial: $0/mes (todo en free tiers)**
**Costo a 10K usuarios: ~$150-300/mes**
**Costo a 100K usuarios: ~$1,000-2,500/mes**
