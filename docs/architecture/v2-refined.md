# Arquitectura Tecnica v2: Wellness App (Serenity)
## Smart Alarm + Affirmations + Gratitude + AI Coach

> Refinamiento production-grade del documento v1.
> Cada seccion incluye configuraciones exactas, justificaciones y codigo.

---

## INDICE

1. [Monorepo Mejorado](#1-monorepo-structure-mejorado)
2. [State Management Detallado](#2-state-management-architecture)
3. [Navigation Architecture](#3-navigation-architecture)
4. [Database Schema Completo](#4-database-schema-completo)
5. [API y Service Layer](#5-api-y-service-layer)
6. [Native Module Architecture](#6-native-module-architecture)
7. [AI Integration Architecture](#7-ai-integration-architecture)
8. [Notification y Scheduling System](#8-notification-y-scheduling-system)
9. [Theming y Design Tokens](#9-theming-y-design-tokens)
10. [Error Handling y Resilience](#10-error-handling-y-resilience)

---

## 1. MONOREPO STRUCTURE MEJORADO

### Mejoras sobre v1

El v1 tenia la estructura correcta pero faltaban configuraciones exactas para que
todo compile, resuelva tipos entre paquetes, y el build pipeline sea determinista.

### pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'tooling/*'
```

### Root package.json (completo)

```json
{
  "name": "serenity",
  "private": true,
  "scripts": {
    "dev": "turbo dev",
    "dev:mobile": "turbo dev --filter=@serenity/mobile",
    "dev:web": "turbo dev --filter=@serenity/web",
    "build": "turbo build",
    "lint": "turbo lint",
    "typecheck": "turbo typecheck",
    "test": "turbo test",
    "test:e2e": "turbo test:e2e",
    "clean": "turbo clean && rm -rf node_modules",
    "db:generate": "turbo db:generate --filter=@serenity/db",
    "db:push": "turbo db:push --filter=@serenity/db",
    "format": "prettier --write \"**/*.{ts,tsx,json,md}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,json,md}\""
  },
  "devDependencies": {
    "turbo": "^2.4",
    "typescript": "^5.7",
    "prettier": "^3.4"
  },
  "packageManager": "pnpm@9.15.4",
  "engines": {
    "node": ">=22.0.0"
  },
  "pnpm": {
    "overrides": {
      "react": "^19.1.0",
      "react-native": "0.79.x"
    }
  }
}
```

### .npmrc (critico para Expo + pnpm)

```ini
# Expo SDK 55 funciona con hoisted; isolated es experimental
node-linker=hoisted
# Evita que pnpm auto-instale peer deps incorrectas
auto-install-peers=true
# Mantiene un unico lockfile
shamefully-hoist=true
# Evita phantom deps en packages internos
strict-peer-dependencies=false
```

### turbo.json (completo con dependencias correctas)

```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "globalDependencies": ["**/.env.*local", ".env"],
  "globalEnv": ["NODE_ENV", "EXPO_PUBLIC_*"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", ".expo/**"],
      "inputs": ["src/**", "tsconfig.json", "package.json"]
    },
    "dev": {
      "cache": false,
      "persistent": true,
      "dependsOn": ["^build"]
    },
    "lint": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "*.config.{js,ts,mjs}"]
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "tsconfig.json"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"],
      "inputs": ["src/**", "__tests__/**", "*.config.{js,ts}"]
    },
    "test:e2e": {
      "dependsOn": ["build"],
      "cache": false
    },
    "db:generate": {
      "cache": false
    },
    "db:push": {
      "cache": false
    },
    "clean": {
      "cache": false
    }
  }
}
```

**Justificacion del pipeline:**
- `build` depende de `^build` (builds de dependencias primero): shared -> db -> ui -> mobile
- `dev` tiene `persistent: true` porque es un server que no termina
- `dev` depende de `^build` para que packages esten compilados antes de que metro los importe
- `lint` y `typecheck` dependen de `^build` porque necesitan los tipos generados
- `test:e2e` depende de `build` completo (no cacheado, siempre fresh)
- `globalEnv` con `EXPO_PUBLIC_*` invalida cache si cambian env vars publicas

### Build order resultante (determinista)

```
1. @serenity/typescript-config  (tooling, no build needed)
2. @serenity/eslint-config      (tooling, no build needed)
3. @serenity/shared              (types, utils, validation)
4. @serenity/db                  (schema, queries - depende de shared)
5. @serenity/ai                  (prompts, client - depende de shared)
6. @serenity/ui                  (components - depende de shared)
7. @serenity/mobile              (app - depende de todos)
8. @serenity/web                 (landing - depende de shared, ui)
```

### Package configs exactos

**packages/shared/package.json:**
```json
{
  "name": "@serenity/shared",
  "version": "0.0.1",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./types": "./src/types/index.ts",
    "./types/*": "./src/types/*.ts",
    "./utils": "./src/utils/index.ts",
    "./utils/*": "./src/utils/*.ts",
    "./validation": "./src/validation/index.ts",
    "./validation/*": "./src/validation/*.ts",
    "./constants": "./src/constants/index.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint src/",
    "test": "jest"
  },
  "devDependencies": {
    "@serenity/typescript-config": "workspace:*",
    "@serenity/eslint-config": "workspace:*",
    "typescript": "^5.7"
  },
  "dependencies": {
    "zod": "^3.24"
  }
}
```

**Por que `main` apunta a .ts y no a dist/:**
En monorepos con Expo, Metro y Next.js transpilan los archivos TS directamente.
No necesitas compilar packages internos a JS. Esto elimina el paso de build para
packages internos y simplifica enormemente el DX. Metro (Expo) resuelve .ts nativo.
Next.js usa `transpilePackages` en su config.

**packages/shared/tsconfig.json:**
```json
{
  "extends": "@serenity/typescript-config/base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*.ts"]
}
```

**packages/db/package.json:**
```json
{
  "name": "@serenity/db",
  "version": "0.0.1",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./schema": "./src/schema/index.ts",
    "./schema/*": "./src/schema/*.ts",
    "./queries": "./src/queries/index.ts",
    "./queries/*": "./src/queries/*.ts",
    "./client": "./src/client.ts"
  },
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:push": "drizzle-kit push",
    "typecheck": "tsc --noEmit",
    "lint": "eslint src/",
    "test": "jest"
  },
  "dependencies": {
    "@serenity/shared": "workspace:*",
    "drizzle-orm": "^0.39",
    "expo-sqlite": "~15.1.0"
  },
  "devDependencies": {
    "@serenity/typescript-config": "workspace:*",
    "drizzle-kit": "^0.30"
  }
}
```

**packages/ui/package.json:**
```json
{
  "name": "@serenity/ui",
  "version": "0.0.1",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./primitives": "./src/primitives/index.ts",
    "./theme": "./src/theme/index.ts",
    "./icons": "./src/icons/index.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint src/"
  },
  "dependencies": {
    "@serenity/shared": "workspace:*",
    "react-native-reanimated": "~3.17",
    "react-native-gesture-handler": "~2.25"
  },
  "peerDependencies": {
    "react": ">=19.0.0",
    "react-native": ">=0.79.0"
  },
  "devDependencies": {
    "@serenity/typescript-config": "workspace:*"
  }
}
```

**packages/ai/package.json:**
```json
{
  "name": "@serenity/ai",
  "version": "0.0.1",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./prompts": "./src/prompts/index.ts",
    "./types": "./src/types.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint src/",
    "test": "jest"
  },
  "dependencies": {
    "@serenity/shared": "workspace:*",
    "zod": "^3.24"
  },
  "devDependencies": {
    "@serenity/typescript-config": "workspace:*"
  }
}
```

**apps/mobile/package.json (parcial, deps clave):**
```json
{
  "name": "@serenity/mobile",
  "version": "0.0.1",
  "private": true,
  "main": "expo-router/entry",
  "scripts": {
    "dev": "expo start",
    "build:android": "eas build --platform android",
    "build:ios": "eas build --platform ios",
    "lint": "eslint app/ src/",
    "typecheck": "tsc --noEmit",
    "test": "jest",
    "test:e2e": "maestro test e2e/"
  },
  "dependencies": {
    "@serenity/shared": "workspace:*",
    "@serenity/db": "workspace:*",
    "@serenity/ui": "workspace:*",
    "@serenity/ai": "workspace:*",
    "expo": "~55.0.0",
    "expo-router": "~4.0.0",
    "expo-sqlite": "~15.1.0",
    "expo-secure-store": "~14.1.0",
    "expo-notifications": "~0.30.0",
    "expo-sensors": "~14.1.0",
    "expo-av": "~15.1.0",
    "expo-local-authentication": "~15.1.0",
    "expo-crypto": "~14.1.0",
    "react": "^19.1.0",
    "react-native": "0.79.2",
    "react-native-reanimated": "~3.17",
    "react-native-gesture-handler": "~2.25",
    "react-native-mmkv": "^3.2",
    "zustand": "^5.0",
    "@tanstack/react-query": "^5.68",
    "@supabase/supabase-js": "^2.49",
    "@powersync/react-native": "^1.15",
    "drizzle-orm": "^0.39",
    "@shopify/flash-list": "^1.7",
    "@sentry/react-native": "^6.7",
    "posthog-react-native": "^3.4",
    "rive-react-native": "^8.6",
    "burnt": "^0.12"
  },
  "devDependencies": {
    "@serenity/typescript-config": "workspace:*",
    "@serenity/eslint-config": "workspace:*",
    "@types/react": "^19.1",
    "jest": "^29",
    "@testing-library/react-native": "^12",
    "jest-expo": "~55.0"
  }
}
```

### Shared TypeScript Config

**tooling/typescript/base.json:**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": false,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true
  },
  "exclude": ["node_modules", "dist", "coverage"]
}
```

**apps/mobile/tsconfig.json:**
```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "paths": {
      "@/*": ["./src/*"],
      "@serenity/shared": ["../../packages/shared/src"],
      "@serenity/shared/*": ["../../packages/shared/src/*"],
      "@serenity/db": ["../../packages/db/src"],
      "@serenity/db/*": ["../../packages/db/src/*"],
      "@serenity/ui": ["../../packages/ui/src"],
      "@serenity/ui/*": ["../../packages/ui/src/*"],
      "@serenity/ai": ["../../packages/ai/src"],
      "@serenity/ai/*": ["../../packages/ai/src/*"]
    }
  },
  "include": ["app/**/*.ts", "app/**/*.tsx", "src/**/*.ts", "src/**/*.tsx", "*.config.ts"]
}
```

**Nota sobre paths:** Expo SDK 55 con Metro resuelve workspaces automaticamente.
Los paths en tsconfig son solo para que el IDE (nvim LSP, VS Code) resuelva imports.
Metro usa la resolucion real de pnpm workspaces, no tsconfig paths.

### metro.config.js (apps/mobile)

```javascript
// Expo SDK 55 auto-configura Metro para monorepos.
// Solo necesitas config custom si agregas extensiones de archivo o aliases.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support for SQL migration files (Drizzle)
config.resolver.sourceExts.push('sql');

module.exports = config;
```

### Native Module Code en Monorepo

Los modulos nativos Kotlin/Swift viven dentro de `apps/mobile/modules/`:

```
apps/mobile/
├── modules/
│   ├── alarm-module/
│   │   ├── android/
│   │   │   └── src/main/java/com/serenity/alarm/
│   │   │       └── AlarmModule.kt
│   │   ├── expo-module.config.json
│   │   ├── index.ts
│   │   └── src/
│   │       └── AlarmModule.ts     # TS bindings
│   ├── sleep-tracking-module/
│   │   ├── android/
│   │   │   └── src/main/java/com/serenity/sleep/
│   │   │       ├── SleepTrackingModule.kt
│   │   │       └── SleepForegroundService.kt
│   │   ├── expo-module.config.json
│   │   ├── index.ts
│   │   └── src/
│   │       └── SleepTrackingModule.ts
│   ├── widget-module/
│   │   └── ...
│   └── aod-module/
│       └── ...
```

**Por que dentro de apps/mobile y no en packages/:**
- Los modulos nativos solo los usa la app mobile
- Expo Modules API espera que esten en el proyecto de la app o en node_modules
- Ponerlos en packages/ requeriria config extra de autolinking
- Si en el futuro necesitas compartirlos, los mueves a packages/ y los publicas como expo plugins

**expo-module.config.json (por modulo):**
```json
{
  "platforms": ["android"],
  "android": {
    "modules": ["com.serenity.alarm.AlarmModule"]
  }
}
```

---

## 2. STATE MANAGEMENT ARCHITECTURE

### Arquitectura de 5 capas de estado

```
┌─────────────────────────────────────────────────────────┐
│  CAPA 5: URL State (Expo Router params/search params)   │
│  - Filters, sort order, active tab, pagination          │
│  - Shareable via deep links                             │
├─────────────────────────────────────────────────────────┤
│  CAPA 4: Server State (TanStack Query)                  │
│  - Supabase data, AI responses, sync status             │
│  - Auto-cache, background refetch, optimistic updates   │
├─────────────────────────────────────────────────────────┤
│  CAPA 3: Client State (Zustand per-feature stores)      │
│  - UI state, form drafts, in-progress operations        │
│  - Active alarm, current tracking session               │
├─────────────────────────────────────────────────────────┤
│  CAPA 2: Persistent KV (MMKV)                           │
│  - User preferences, theme, onboarding flags            │
│  - Feature flags cache, last sync timestamp             │
├─────────────────────────────────────────────────────────┤
│  CAPA 1: Secure Storage (SecureStore)                   │
│  - JWT tokens, encryption keys, biometric flags         │
└─────────────────────────────────────────────────────────┘
│  CAPA 0: Persistent Relational (SQLite + Drizzle)       │
│  - Sleep records, journal entries, affirmations, alarms │
│  - Full-text search, complex queries, sync queue        │
└─────────────────────────────────────────────────────────┘
```

### Decision Tree: Donde poner cada dato

```
¿Es un secreto (token, key, password)?
  → SI: SecureStore
  → NO: continua

¿Es dato relacional con queries complejas?
  → SI: SQLite (via Drizzle)
  → NO: continua

¿Necesita sincronizarse con el server?
  → SI: ¿Viene del server y se lee frecuentemente?
    → SI: TanStack Query (cache automatico)
    → NO: SQLite (PowerSync lo sync)
  → NO: continua

¿Es una preferencia simple (key-value, <2KB)?
  → SI: MMKV
  → NO: continua

¿Es estado de UI temporal (no sobrevive restart)?
  → SI: Zustand (sin persist)
  → NO: continua

¿Es un filtro/sort/paginacion que debe ser shareable?
  → SI: URL state (route params)
  → NO: Zustand (con o sin persist segun durabilidad)
```

### Zustand Store Design por Feature

**Patron: Un store por feature con slices internos**

```typescript
// src/features/alarm/stores/alarm.store.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { mmkvStorage } from '@/lib/mmkv';
import type { Alarm, AlarmFormDraft } from '@serenity/shared/types';

// Separar tipos de estado vs acciones
interface AlarmState {
  // Transient UI state (no persist)
  activeAlarmId: string | null;
  editDraft: AlarmFormDraft | null;
  isRinging: boolean;
  snoozeCount: number;

  // Cached from SQLite (persist for instant boot)
  nextAlarmTime: string | null;
  enabledAlarmCount: number;
}

interface AlarmActions {
  setActiveAlarm: (id: string | null) => void;
  setEditDraft: (draft: AlarmFormDraft | null) => void;
  startRinging: (alarmId: string) => void;
  dismiss: () => void;
  snooze: () => void;
  updateCachedState: (nextTime: string | null, count: number) => void;
}

type AlarmStore = AlarmState & AlarmActions;

// Initial state separado para testing y reset
const initialState: AlarmState = {
  activeAlarmId: null,
  editDraft: null,
  isRinging: false,
  snoozeCount: 0,
  nextAlarmTime: null,
  enabledAlarmCount: 0,
};

export const useAlarmStore = create<AlarmStore>()(
  persist(
    immer((set) => ({
      ...initialState,

      setActiveAlarm: (id) => set((s) => { s.activeAlarmId = id; }),

      setEditDraft: (draft) => set((s) => { s.editDraft = draft; }),

      startRinging: (alarmId) => set((s) => {
        s.isRinging = true;
        s.activeAlarmId = alarmId;
        s.snoozeCount = 0;
      }),

      dismiss: () => set((s) => {
        s.isRinging = false;
        s.activeAlarmId = null;
        s.snoozeCount = 0;
      }),

      snooze: () => set((s) => {
        s.snoozeCount += 1;
        s.isRinging = false;
      }),

      updateCachedState: (nextTime, count) => set((s) => {
        s.nextAlarmTime = nextTime;
        s.enabledAlarmCount = count;
      }),
    })),
    {
      name: 'alarm-store',
      storage: createJSONStorage(() => mmkvStorage),
      // Solo persistir lo que necesita sobrevivir un restart
      partialize: (state) => ({
        nextAlarmTime: state.nextAlarmTime,
        enabledAlarmCount: state.enabledAlarmCount,
      }),
    }
  )
);
```

**Mejoras sobre v1:**
1. `immer` middleware: mutaciones inmutables con syntax mutable (menos boilerplate)
2. `partialize`: solo persiste lo necesario, no el estado UI transitorio
3. Estado e interfaz separados (AlarmState vs AlarmActions)
4. Initial state extraido para facilitar testing y reset

### Zustand: Acceso cross-feature (mejorado)

```typescript
// src/features/coach/hooks/useCoachContext.ts
// Patron: selector granular para evitar re-renders innecesarios
import { useAlarmStore } from '@/features/alarm/stores/alarm.store';
import { useSleepStore } from '@/features/sleep/stores/sleep.store';
import { useJournalStore } from '@/features/journal/stores/journal.store';
import { useShallow } from 'zustand/react/shallow';

export function useCoachContext() {
  // useShallow previene re-renders si el objeto resultante es igual
  const sleepData = useSleepStore(useShallow((s) => ({
    avgScore: s.weeklyAvgScore,
    lastSessionScore: s.lastSessionScore,
    streak: s.trackingStreak,
  })));

  const journalData = useJournalStore(useShallow((s) => ({
    recentMoods: s.recentMoods,
    gratitudeStreak: s.currentStreak,
    lastEntryDate: s.lastEntryDate,
  })));

  const alarmData = useAlarmStore(useShallow((s) => ({
    nextAlarmTime: s.nextAlarmTime,
    enabledCount: s.enabledAlarmCount,
  })));

  return { sleepData, journalData, alarmData };
}
```

### Zustand Store Testing

```typescript
// src/features/alarm/stores/__tests__/alarm.store.test.ts
import { useAlarmStore } from '../alarm.store';

// Reset store between tests
beforeEach(() => {
  useAlarmStore.setState({
    activeAlarmId: null,
    editDraft: null,
    isRinging: false,
    snoozeCount: 0,
    nextAlarmTime: null,
    enabledAlarmCount: 0,
  });
});

describe('AlarmStore', () => {
  it('starts ringing and tracks snooze count', () => {
    const { startRinging, snooze, dismiss } = useAlarmStore.getState();

    startRinging('alarm-1');
    expect(useAlarmStore.getState().isRinging).toBe(true);
    expect(useAlarmStore.getState().activeAlarmId).toBe('alarm-1');

    snooze();
    expect(useAlarmStore.getState().snoozeCount).toBe(1);
    expect(useAlarmStore.getState().isRinging).toBe(false);

    startRinging('alarm-1');
    snooze();
    expect(useAlarmStore.getState().snoozeCount).toBe(2);

    dismiss();
    expect(useAlarmStore.getState().snoozeCount).toBe(0);
    expect(useAlarmStore.getState().isRinging).toBe(false);
  });

  it('only persists cached state', () => {
    const { startRinging, updateCachedState } = useAlarmStore.getState();

    startRinging('alarm-1');
    updateCachedState('07:00', 3);

    // Simulate what would be persisted
    const store = useAlarmStore;
    const persisted = store.persist.getOptions().partialize?.(
      store.getState()
    );

    expect(persisted).toEqual({
      nextAlarmTime: '07:00',
      enabledAlarmCount: 3,
    });
    // isRinging should NOT be persisted
    expect(persisted).not.toHaveProperty('isRinging');
  });
});
```

### TanStack Query Integration

```typescript
// src/lib/query-client.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Datos de wellness no cambian cada segundo
      staleTime: 5 * 60 * 1000, // 5 min antes de considerar stale
      gcTime: 30 * 60 * 1000,   // 30 min en cache despues de unmount
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
      // Offline-first: no refetch si no hay network
      networkMode: 'offlineFirst',
    },
    mutations: {
      networkMode: 'offlineFirst',
      retry: 1,
    },
  },
});
```

**Patron: Zustand para client state, TanStack Query para server state:**

```typescript
// src/features/sleep/hooks/useSleepInsights.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSleepStore } from '../stores/sleep.store';

// SERVER STATE: Viene de Supabase, cacheado por TanStack Query
export function useSleepInsights(period: 'week' | 'month') {
  return useQuery({
    queryKey: ['sleep', 'insights', period],
    queryFn: async () => {
      const { data, error } = await supabase
        .functions
        .invoke('generate-sleep-insights', {
          body: { period },
        });
      if (error) throw error;
      return data as SleepInsight;
    },
    staleTime: 60 * 60 * 1000, // 1h - insights no cambian seguido
    enabled: !!useSleepStore.getState().lastSessionScore, // Solo si hay datos
  });
}

// MUTATION con optimistic update
export function useToggleAlarm() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      // Write to local SQLite first (instant)
      await db.update(alarms).set({ enabled }).where(eq(alarms.id, id));
      // PowerSync will sync to Supabase automatically
    },
    // Optimistic: update UI immediately
    onMutate: async ({ id, enabled }) => {
      await queryClient.cancelQueries({ queryKey: ['alarms'] });
      const previous = queryClient.getQueryData(['alarms']);
      queryClient.setQueryData(['alarms'], (old: Alarm[]) =>
        old.map((a) => a.id === id ? { ...a, enabled } : a)
      );
      return { previous };
    },
    // Rollback on error
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['alarms'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
    },
  });
}
```

### MMKV Setup

```typescript
// src/lib/mmkv.ts
import { MMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

// Instance principal para preferences
export const mmkv = new MMKV({
  id: 'serenity-prefs',
  encryptionKey: 'serenity-mmkv-key', // Basic encryption
});

// Adapter para Zustand persist
export const mmkvStorage: StateStorage = {
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => mmkv.set(name, value),
  removeItem: (name) => mmkv.delete(name),
};

// Typed helpers para preferences
export const Preferences = {
  getTheme: () => mmkv.getString('theme') as 'light' | 'dark' | 'auto' ?? 'auto',
  setTheme: (theme: 'light' | 'dark' | 'auto') => mmkv.set('theme', theme),

  getOnboardingComplete: () => mmkv.getBoolean('onboarding-complete') ?? false,
  setOnboardingComplete: (v: boolean) => mmkv.set('onboarding-complete', v),

  getLastSyncAt: () => mmkv.getNumber('last-sync-at') ?? 0,
  setLastSyncAt: (ts: number) => mmkv.set('last-sync-at', ts),

  getChronotype: () => mmkv.getString('chronotype') as Chronotype | undefined,
  setChronotype: (c: Chronotype) => mmkv.set('chronotype', c),
};
```

---

## 3. NAVIGATION ARCHITECTURE

### Expo Router v4: File Structure Exacta

```
apps/mobile/app/
├── _layout.tsx                  # Root layout: providers, fonts, splash
├── +not-found.tsx               # 404 screen
├── +html.tsx                    # Web-only HTML wrapper (optional)
│
├── (auth)/                      # Auth group (no auth required)
│   ├── _layout.tsx              # Stack layout for auth flow
│   ├── welcome.tsx              # First launch screen
│   ├── login.tsx                # Email/social login
│   ├── register.tsx             # Sign up
│   └── forgot-password.tsx      # Password recovery
│
├── (onboarding)/                # One-time onboarding
│   ├── _layout.tsx              # Stack with progress indicator
│   ├── chronotype.tsx           # Morning person? Night owl?
│   ├── goals.tsx                # What matters: sleep, gratitude, both?
│   ├── alarm-setup.tsx          # First alarm configuration
│   ├── permissions.tsx          # Request notifications, sensors, etc
│   └── ready.tsx                # All set! Let's go
│
├── (tabs)/                      # Main app (authenticated)
│   ├── _layout.tsx              # Tab navigator with custom tab bar
│   ├── index.tsx                # Home/Dashboard (today's overview)
│   ├── sleep.tsx                # Sleep tab (tracking + history)
│   ├── journal.tsx              # Gratitude + Affirmations
│   └── profile.tsx              # Settings + stats + subscription
│
├── alarm/                       # Alarm screens (stack, outside tabs)
│   ├── _layout.tsx              # Stack layout
│   ├── [id].tsx                 # Edit alarm
│   ├── create.tsx               # New alarm
│   ├── ring.tsx                 # Alarm ringing (full-screen intent)
│   └── dismiss/
│       ├── _layout.tsx
│       ├── math.tsx             # Math CAPTCHA
│       ├── shake.tsx            # Shake phone
│       ├── photo.tsx            # Take photo of specific place
│       └── scan.tsx             # Scan QR code
│
├── sleep/                       # Sleep detail screens
│   ├── _layout.tsx
│   ├── tracking.tsx             # Active sleep session (AMOLED clock)
│   ├── report/
│   │   ├── [id].tsx             # Individual night report
│   │   └── weekly.tsx           # Weekly sleep report
│   └── sounds.tsx               # Sleep sounds browser
│
├── journal/                     # Journal detail screens
│   ├── _layout.tsx
│   ├── gratitude/
│   │   ├── [id].tsx             # View/edit entry
│   │   └── create.tsx           # New gratitude entry
│   ├── affirmation/
│   │   ├── browse.tsx           # Browse affirmations
│   │   ├── [id].tsx             # Affirmation detail
│   │   └── create.tsx           # Create custom affirmation
│   └── mood/
│       └── history.tsx          # Mood history chart
│
├── coach/                       # AI coach screens
│   ├── _layout.tsx
│   ├── index.tsx                # Conversation list
│   ├── [conversationId].tsx     # Active conversation
│   └── insights.tsx             # AI-generated insights dashboard
│
├── settings/                    # Settings screens
│   ├── _layout.tsx
│   ├── index.tsx                # Settings home
│   ├── notifications.tsx        # Notification preferences
│   ├── sleep-preferences.tsx    # Sleep tracking config
│   ├── privacy.tsx              # Data, export, delete account
│   ├── subscription.tsx         # Plan management
│   └── about.tsx                # App info, licenses
│
└── (modals)/                    # Modal group
    ├── _layout.tsx              # Group with presentation: 'modal'
    ├── quick-gratitude.tsx      # Quick entry from notification/widget
    ├── morning-routine.tsx      # Post-alarm flow (affirmation -> gratitude)
    ├── sleep-start.tsx          # "Ready to sleep?" confirmation
    └── permission-request.tsx   # Runtime permission explanations
```

### Root Layout (providers + auth redirect)

```typescript
// app/_layout.tsx
import { Slot, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from '@/providers/theme';
import { AuthProvider, useAuth } from '@/providers/auth';
import { DatabaseProvider } from '@/providers/database';
import { queryClient } from '@/lib/query-client';
import * as SplashScreen from 'expo-splash-screen';
import * as Sentry from '@sentry/react-native';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = segments[0] === '(onboarding)';

    if (!session && !inAuthGroup) {
      // Not signed in, redirect to auth
      router.replace('/(auth)/welcome');
    } else if (session && inAuthGroup) {
      // Signed in, check if onboarding needed
      if (!session.onboardingComplete) {
        router.replace('/(onboarding)/chronotype');
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [session, isLoading, segments]);

  return <Slot />;
}

function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <DatabaseProvider>
            <ThemeProvider>
              <RootLayoutNav />
            </ThemeProvider>
          </DatabaseProvider>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(RootLayout);
```

### Tab Layout con Custom Tab Bar

```typescript
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { View, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/providers/theme';
import {
  HomeIcon,
  MoonIcon,
  BookHeartIcon,
  UserIcon,
} from '@serenity/ui/icons';

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: insets.bottom,
          height: 60 + insets.bottom,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarIcon: ({ color, size }) => (
            <HomeIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="sleep"
        options={{
          title: 'Sleep',
          tabBarIcon: ({ color, size }) => (
            <MoonIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarIcon: ({ color, size }) => (
            <BookHeartIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <UserIcon color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
```

### Deep Linking Config

```json
// app.json (parcial)
{
  "expo": {
    "scheme": "serenity",
    "android": {
      "intentFilters": [
        {
          "action": "VIEW",
          "autoVerify": true,
          "data": [
            {
              "scheme": "https",
              "host": "serenity.app",
              "pathPrefix": "/share"
            }
          ],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    }
  }
}
```

**Deep links generados automaticamente por Expo Router:**
```
serenity://alarm/ring           → Alarm ringing screen
serenity://journal/gratitude/create  → Quick gratitude entry
serenity://coach/abc123         → Specific conversation
serenity://sleep/tracking       → Active sleep session
```

### Modal Group Config

```typescript
// app/(modals)/_layout.tsx
import { Stack } from 'expo-router';

export default function ModalsLayout() {
  return (
    <Stack
      screenOptions={{
        presentation: 'modal',
        headerShown: false,
        gestureEnabled: true,
        // iOS: swipe down to dismiss
        // Android: back button to dismiss
      }}
    >
      <Stack.Screen
        name="quick-gratitude"
        options={{ presentation: 'formSheet' }}
      />
      <Stack.Screen
        name="morning-routine"
        options={{
          presentation: 'fullScreenModal',
          gestureEnabled: false, // User must complete the flow
        }}
      />
      <Stack.Screen
        name="sleep-start"
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
        }}
      />
    </Stack>
  );
}
```

---

## 4. DATABASE SCHEMA COMPLETO

### Principios de diseno

1. **ULIDs** como primary keys (sortable, no leak creation time like UUID v4)
2. **Timestamps como integers** (unixepoch) - mas eficiente en SQLite que TEXT
3. **JSON en TEXT columns** para datos semi-estructurados (tags, metadata)
4. **Soft deletes** con `deletedAt` para datos que se sincronizan
5. **Indices en columnas de query frecuente** (userId, createdAt, foreign keys)
6. **Columna syncedAt** en toda tabla que se sincroniza via PowerSync

### Schema Completo (Drizzle)

```typescript
// packages/db/src/schema/user.ts
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),                    // ULID
  supabaseId: text('supabase_id').unique(),       // Maps to Supabase auth.uid()
  email: text('email'),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  chronotype: text('chronotype'),                 // 'early_bird' | 'night_owl' | 'neutral'
  timezone: text('timezone').notNull()            // IANA timezone e.g. 'America/New_York'
    .default('UTC'),
  locale: text('locale').default('en'),
  goalSleepHours: integer('goal_sleep_hours').default(8),
  goalWakeTime: text('goal_wake_time'),           // HH:mm
  goalBedtime: text('goal_bedtime'),              // HH:mm
  subscriptionTier: text('subscription_tier')     // 'free' | 'premium'
    .default('free'),
  subscriptionExpiresAt: integer('subscription_expires_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
});


// packages/db/src/schema/sleep.ts
export const sleepSessions = sqliteTable('sleep_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  // Timing
  bedtime: integer('bedtime', { mode: 'timestamp' }).notNull(),
  sleepOnsetTime: integer('sleep_onset_time', { mode: 'timestamp' }), // When actually fell asleep
  wakeTime: integer('wake_time', { mode: 'timestamp' }),
  outOfBedTime: integer('out_of_bed_time', { mode: 'timestamp' }),
  targetWakeTime: integer('target_wake_time', { mode: 'timestamp' }),
  // Smart alarm
  smartWakeEnabled: integer('smart_wake_enabled', { mode: 'boolean' }).default(false),
  smartWakeWindowMins: integer('smart_wake_window_mins').default(30),
  actualWakeTrigger: text('actual_wake_trigger'), // 'smart' | 'scheduled' | 'manual'
  // Duration (in minutes)
  totalDurationMins: integer('total_duration_mins'),
  sleepDurationMins: integer('sleep_duration_mins'), // Excluding awake time
  // Phases (in minutes)
  lightSleepMins: integer('light_sleep_mins'),
  deepSleepMins: integer('deep_sleep_mins'),
  remSleepMins: integer('rem_sleep_mins'),
  awakeMins: integer('awake_mins'),
  awakenings: integer('awakenings').default(0),
  // Scores (0-100)
  sleepScore: integer('sleep_score'),
  sleepEfficiency: integer('sleep_efficiency'),   // (sleep time / in bed time) * 100
  // Tracking method
  trackingMethod: text('tracking_method'),        // 'accelerometer' | 'sonar' | 'manual'
  // Status
  status: text('status').notNull().default('active'), // 'active' | 'completed' | 'cancelled'
  // Metadata
  notes: text('notes'),
  tags: text('tags'),                             // JSON array: ["caffeine", "exercise", "stress"]
  // Sync
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_sleep_sessions_user_created').on(table.userId, table.createdAt),
  index('idx_sleep_sessions_status').on(table.status),
]);


export const sleepPhases = sqliteTable('sleep_phases', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull()
    .references(() => sleepSessions.id, { onDelete: 'cascade' }),
  phase: text('phase').notNull(),                 // 'awake' | 'light' | 'deep' | 'rem'
  startTime: integer('start_time', { mode: 'timestamp' }).notNull(),
  endTime: integer('end_time', { mode: 'timestamp' }).notNull(),
  durationMins: integer('duration_mins').notNull(),
  confidence: integer('confidence'),              // 0-100 detection confidence
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
}, (table) => [
  index('idx_sleep_phases_session').on(table.sessionId),
  index('idx_sleep_phases_time').on(table.startTime),
]);


export const sleepAudioEvents = sqliteTable('sleep_audio_events', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull()
    .references(() => sleepSessions.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(),        // 'snoring' | 'sleep_talk' | 'cough' | 'noise'
  startTime: integer('start_time', { mode: 'timestamp' }).notNull(),
  endTime: integer('end_time', { mode: 'timestamp' }),
  durationSecs: integer('duration_secs'),
  intensity: integer('intensity'),                // 0-100
  audioClipPath: text('audio_clip_path'),         // Local file path
  audioClipUrl: text('audio_clip_url'),           // Supabase Storage URL (if uploaded)
  confidence: integer('confidence'),              // ML model confidence 0-100
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
}, (table) => [
  index('idx_audio_events_session').on(table.sessionId),
  index('idx_audio_events_type').on(table.eventType),
]);


export const sleepEnvironment = sqliteTable('sleep_environment', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull()
    .references(() => sleepSessions.id, { onDelete: 'cascade' }),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
  ambientLightLux: real('ambient_light_lux'),
  ambientNoiseDba: real('ambient_noise_dba'),
  temperatureCelsius: real('temperature_celsius'),  // From phone sensor or manual
  humidityPercent: real('humidity_percent'),
}, (table) => [
  index('idx_sleep_env_session').on(table.sessionId),
]);


// packages/db/src/schema/alarm.ts
export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  // Time config
  time: text('time').notNull(),                   // HH:mm (24h format)
  repeatDays: text('repeat_days'),                // JSON: [1,2,3,4,5] Mon=1, Sun=7
  label: text('label'),
  enabled: integer('enabled', { mode: 'boolean' }).default(true),
  // Smart wake
  smartWakeEnabled: integer('smart_wake_enabled', { mode: 'boolean' }).default(false),
  smartWakeWindowMins: integer('smart_wake_window_mins').default(30),
  // Sound
  soundId: text('sound_id').default('gentle_morning'),
  soundVolume: integer('sound_volume').default(70), // 0-100
  vibrationEnabled: integer('vibration_enabled', { mode: 'boolean' }).default(true),
  vibrationPattern: text('vibration_pattern').default('gentle'), // 'gentle' | 'medium' | 'strong'
  gradualVolume: integer('gradual_volume', { mode: 'boolean' }).default(true),
  gradualVolumeDurationSecs: integer('gradual_volume_duration_secs').default(60),
  // Dismiss
  dismissType: text('dismiss_type').default('swipe'), // 'swipe' | 'math' | 'shake' | 'photo' | 'qr'
  dismissDifficulty: integer('dismiss_difficulty').default(1), // 1-3
  // Snooze
  snoozeEnabled: integer('snooze_enabled', { mode: 'boolean' }).default(true),
  snoozeDurationMins: integer('snooze_duration_mins').default(9),
  snoozeLimit: integer('snooze_limit').default(3),
  // Morning routine integration
  showAffirmation: integer('show_affirmation', { mode: 'boolean' }).default(true),
  showGratitudePrompt: integer('show_gratitude_prompt', { mode: 'boolean' }).default(false),
  startSleepTracking: integer('start_sleep_tracking', { mode: 'boolean' }).default(false),
  // Bedtime reminder
  bedtimeReminderEnabled: integer('bedtime_reminder_enabled', { mode: 'boolean' }).default(false),
  bedtimeReminderMinsBefore: integer('bedtime_reminder_mins_before').default(30),
  // Metadata
  nextTriggerAt: integer('next_trigger_at', { mode: 'timestamp' }),
  lastTriggeredAt: integer('last_triggered_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_alarms_user').on(table.userId),
  index('idx_alarms_enabled').on(table.enabled),
  index('idx_alarms_next_trigger').on(table.nextTriggerAt),
]);


// packages/db/src/schema/affirmation.ts
export const affirmationCategories = sqliteTable('affirmation_categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),                   // 'self_love', 'confidence', 'health', ...
  displayName: text('display_name').notNull(),    // Localized display name
  icon: text('icon'),                             // Icon name or emoji
  color: text('color'),                           // Hex color for UI
  sortOrder: integer('sort_order').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

export const affirmations = sqliteTable('affirmations', {
  id: text('id').primaryKey(),
  userId: text('user_id')                         // null = system/built-in
    .references(() => users.id),
  categoryId: text('category_id').notNull()
    .references(() => affirmationCategories.id),
  content: text('content').notNull(),
  source: text('source').notNull()                // 'system' | 'user' | 'ai_generated'
    .default('system'),
  language: text('language').default('en'),
  // AI generation context
  generatedForGoal: text('generated_for_goal'),   // What user goal triggered generation
  generatedFromMood: integer('generated_from_mood'), // Mood at generation time
  // Engagement
  isFavorite: integer('is_favorite', { mode: 'boolean' }).default(false),
  isArchived: integer('is_archived', { mode: 'boolean' }).default(false),
  timesShown: integer('times_shown').default(0),
  lastShownAt: integer('last_shown_at', { mode: 'timestamp' }),
  // Sync
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_affirmations_user').on(table.userId),
  index('idx_affirmations_category').on(table.categoryId),
  index('idx_affirmations_source').on(table.source),
  index('idx_affirmations_favorite').on(table.isFavorite),
]);

export const affirmationViews = sqliteTable('affirmation_views', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  affirmationId: text('affirmation_id').notNull()
    .references(() => affirmations.id),
  surface: text('surface').notNull(),             // 'alarm' | 'widget' | 'aod' | 'notification' | 'browse' | 'wallpaper'
  interaction: text('interaction'),               // 'viewed' | 'favorited' | 'shared' | 'dismissed'
  durationSecs: integer('duration_secs'),         // How long user looked at it
  viewedAt: integer('viewed_at', { mode: 'timestamp' }).notNull()
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_affirm_views_user_date').on(table.userId, table.viewedAt),
  index('idx_affirm_views_affirm').on(table.affirmationId),
  index('idx_affirm_views_surface').on(table.surface),
]);


// packages/db/src/schema/journal.ts
export const gratitudeEntries = sqliteTable('gratitude_entries', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  // Content (encrypted at field level for extra sensitivity)
  content: text('content').notNull(),             // Encrypted text
  contentPlain: text('content_plain'),            // Plaintext for FTS (only in local DB, never synced)
  // Mood
  mood: integer('mood'),                          // 1-5 scale (1=awful, 5=amazing)
  moodLabel: text('mood_label'),                  // 'awful' | 'bad' | 'okay' | 'good' | 'amazing'
  // Media
  photoPath: text('photo_path'),                  // Local path
  photoUrl: text('photo_url'),                    // Supabase Storage URL
  voiceNotePath: text('voice_note_path'),         // Local path
  voiceNoteUrl: text('voice_note_url'),           // Supabase Storage URL
  voiceNoteDurationSecs: integer('voice_note_duration_secs'),
  // Context
  promptId: text('prompt_id')                     // Which prompt inspired this entry
    .references(() => gratitudePrompts.id),
  tags: text('tags'),                             // JSON array
  // Sync
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_gratitude_user_created').on(table.userId, table.createdAt),
  index('idx_gratitude_mood').on(table.mood),
]);

export const gratitudePrompts = sqliteTable('gratitude_prompts', {
  id: text('id').primaryKey(),
  content: text('content').notNull(),
  category: text('category'),                     // 'people' | 'nature' | 'growth' | 'small_things' | 'challenges'
  source: text('source').notNull().default('system'), // 'system' | 'ai_generated'
  language: text('language').default('en'),
  // Timing context
  timeOfDay: text('time_of_day'),                 // 'morning' | 'evening' | 'any'
  dayOfWeek: text('day_of_week'),                 // JSON array or null for any day
  season: text('season'),                         // 'spring' | 'summer' | 'fall' | 'winter' | null
  // Usage tracking
  timesUsed: integer('times_used').default(0),
  lastUsedAt: integer('last_used_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});


// packages/db/src/schema/mood.ts
export const moodRecords = sqliteTable('mood_records', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  mood: integer('mood').notNull(),                // 1-5
  moodLabel: text('mood_label').notNull(),
  note: text('note'),                             // Optional short note
  context: text('context'),                       // 'morning_checkin' | 'alarm_dismiss' | 'journal' | 'manual'
  // Correlation data
  sleepSessionId: text('sleep_session_id')
    .references(() => sleepSessions.id),
  sleepScoreAtTime: integer('sleep_score_at_time'),
  // Sync
  recordedAt: integer('recorded_at', { mode: 'timestamp' }).notNull()
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_mood_user_date').on(table.userId, table.recordedAt),
]);


// packages/db/src/schema/streaks.ts
export const streaks = sqliteTable('streaks', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  feature: text('feature').notNull(),             // 'gratitude' | 'sleep_tracking' | 'affirmation' | 'overall'
  currentStreak: integer('current_streak').default(0),
  longestStreak: integer('longest_streak').default(0),
  lastActiveDate: text('last_active_date'),       // YYYY-MM-DD (using text for date comparison)
  // "Garden" metaphor state
  gardenStage: text('garden_stage').default('seed'), // 'seed' | 'sprout' | 'bloom' | 'tree' | 'forest'
  // Grace period: missing 1 day doesn't break streak
  graceDaysUsed: integer('grace_days_used').default(0),
  maxGraceDays: integer('max_grace_days').default(1),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_streaks_user_feature').on(table.userId, table.feature),
]);


// packages/db/src/schema/ai.ts
export const aiConversations = sqliteTable('ai_conversations', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  title: text('title'),                           // Auto-generated from first message
  topic: text('topic'),                           // 'sleep' | 'stress' | 'gratitude' | 'general'
  messageCount: integer('message_count').default(0),
  // Summary for context window management
  summary: text('summary'),                       // AI-generated summary of conversation so far
  summaryUpdatedAt: integer('summary_updated_at', { mode: 'timestamp' }),
  // Status
  status: text('status').default('active'),       // 'active' | 'archived'
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_ai_conv_user').on(table.userId),
  index('idx_ai_conv_status').on(table.status),
]);

export const aiMessages = sqliteTable('ai_messages', {
  id: text('id').primaryKey(),
  conversationId: text('conversation_id').notNull()
    .references(() => aiConversations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(),                   // 'user' | 'assistant'
  content: text('content').notNull(),             // Encrypted
  // Token usage tracking (for cost monitoring)
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  model: text('model'),                           // 'claude-haiku-4-5' | 'claude-sonnet-4'
  // Metadata
  contextUsed: text('context_used'),              // JSON: what user data was included
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_ai_msg_conv').on(table.conversationId),
  index('idx_ai_msg_created').on(table.createdAt),
]);


// packages/db/src/schema/tags.ts
export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  name: text('name').notNull(),                   // 'caffeine' | 'exercise' | 'alcohol' | 'stress' | custom
  icon: text('icon'),                             // Emoji or icon name
  category: text('category'),                     // 'substance' | 'activity' | 'emotion' | 'custom'
  isSystem: integer('is_system', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
}, (table) => [
  index('idx_tags_user').on(table.userId),
]);

// Many-to-many: tags can be on sleep sessions or gratitude entries
export const sleepSessionTags = sqliteTable('sleep_session_tags', {
  sessionId: text('session_id').notNull()
    .references(() => sleepSessions.id, { onDelete: 'cascade' }),
  tagId: text('tag_id').notNull()
    .references(() => tags.id, { onDelete: 'cascade' }),
}, (table) => [
  index('idx_sleep_tags_session').on(table.sessionId),
  index('idx_sleep_tags_tag').on(table.tagId),
]);


// packages/db/src/schema/achievements.ts
export const achievements = sqliteTable('achievements', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),                   // Internal name
  displayName: text('display_name').notNull(),
  description: text('description').notNull(),
  icon: text('icon').notNull(),                   // Emoji or asset name
  category: text('category').notNull(),           // 'sleep' | 'gratitude' | 'affirmation' | 'streak' | 'exploration'
  // Unlock condition
  conditionType: text('condition_type').notNull(), // 'count' | 'streak' | 'score' | 'special'
  conditionTarget: integer('condition_target'),    // e.g., 7 for "7-day streak"
  conditionField: text('condition_field'),         // Which field to check
  // Rarity
  rarity: text('rarity').default('common'),       // 'common' | 'uncommon' | 'rare' | 'legendary'
  sortOrder: integer('sort_order').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
});

export const userAchievements = sqliteTable('user_achievements', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  achievementId: text('achievement_id').notNull()
    .references(() => achievements.id),
  unlockedAt: integer('unlocked_at', { mode: 'timestamp' }).notNull()
    .default(sql`(unixepoch())`),
  seenByUser: integer('seen_by_user', { mode: 'boolean' }).default(false),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_user_achievements_user').on(table.userId),
]);


// packages/db/src/schema/settings.ts
export const settings = sqliteTable('settings', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id),
  feature: text('feature').notNull(),             // 'alarm' | 'sleep' | 'journal' | 'coach' | 'notifications' | 'general'
  key: text('key').notNull(),
  value: text('value').notNull(),                 // JSON stringified value
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .default(sql`(unixepoch())`),
  syncedAt: integer('synced_at', { mode: 'timestamp' }),
}, (table) => [
  index('idx_settings_user_feature').on(table.userId, table.feature),
]);
```

### Migration Strategy

```typescript
// packages/db/drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/schema/*.ts',
  out: './drizzle',
});
```

**Workflow de migraciones:**
```bash
# 1. Modificas el schema en packages/db/src/schema/
# 2. Generas la migracion:
pnpm --filter @serenity/db db:generate

# 3. Se crea un archivo SQL en packages/db/drizzle/XXXX_migration_name.sql
# 4. En el app startup, las migraciones se aplican automaticamente:
```

```typescript
// apps/mobile/src/providers/database.tsx
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '@serenity/db/drizzle/migrations';

const sqlite = openDatabaseSync('serenity.db', {
  enableChangeListener: true, // For reactive queries
});

export const db = drizzle(sqlite);

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    // Show error screen, report to Sentry
    return <MigrationErrorScreen error={error} />;
  }

  if (!success) {
    // Show loading while migrations run
    return <LoadingScreen />;
  }

  return <>{children}</>;
}
```

### Common Query Patterns

```typescript
// packages/db/src/queries/sleep.ts
import { db } from '../client';
import { sleepSessions, sleepPhases, sleepAudioEvents } from '../schema';
import { eq, desc, and, gte, lte, sql, avg, count } from 'drizzle-orm';

// Most common: Get recent sleep sessions for dashboard
export async function getRecentSessions(userId: string, limit = 7) {
  return db
    .select()
    .from(sleepSessions)
    .where(
      and(
        eq(sleepSessions.userId, userId),
        eq(sleepSessions.status, 'completed'),
        // No soft-deleted
        sql`${sleepSessions.deletedAt} IS NULL`
      )
    )
    .orderBy(desc(sleepSessions.createdAt))
    .limit(limit);
}

// Get session with all related data (for report screen)
export async function getSessionWithDetails(sessionId: string) {
  const session = await db
    .select()
    .from(sleepSessions)
    .where(eq(sleepSessions.id, sessionId))
    .limit(1);

  if (!session[0]) return null;

  const phases = await db
    .select()
    .from(sleepPhases)
    .where(eq(sleepPhases.sessionId, sessionId))
    .orderBy(sleepPhases.startTime);

  const audioEvents = await db
    .select()
    .from(sleepAudioEvents)
    .where(eq(sleepAudioEvents.sessionId, sessionId))
    .orderBy(sleepAudioEvents.startTime);

  return { ...session[0], phases, audioEvents };
}

// Weekly average for trends
export async function getWeeklyAverage(userId: string, weeksBack = 4) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - weeksBack * 7);

  return db
    .select({
      week: sql<string>`strftime('%Y-%W', ${sleepSessions.createdAt}, 'unixepoch')`,
      avgScore: avg(sleepSessions.sleepScore),
      avgDuration: avg(sleepSessions.sleepDurationMins),
      avgEfficiency: avg(sleepSessions.sleepEfficiency),
      sessionCount: count(),
    })
    .from(sleepSessions)
    .where(
      and(
        eq(sleepSessions.userId, userId),
        eq(sleepSessions.status, 'completed'),
        gte(sleepSessions.createdAt, Math.floor(startDate.getTime() / 1000)),
      )
    )
    .groupBy(sql`strftime('%Y-%W', ${sleepSessions.createdAt}, 'unixepoch')`)
    .orderBy(sql`strftime('%Y-%W', ${sleepSessions.createdAt}, 'unixepoch')`);
}

// Correlation: sleep score vs tags
export async function getSleepTagCorrelation(userId: string) {
  return db
    .select({
      tagName: tags.name,
      avgScore: avg(sleepSessions.sleepScore),
      count: count(),
    })
    .from(sleepSessionTags)
    .innerJoin(sleepSessions, eq(sleepSessionTags.sessionId, sleepSessions.id))
    .innerJoin(tags, eq(sleepSessionTags.tagId, tags.id))
    .where(eq(sleepSessions.userId, userId))
    .groupBy(tags.name)
    .having(sql`count(*) >= 3`) // Minimum data for correlation
    .orderBy(avg(sleepSessions.sleepScore));
}
```

### Data Retention Policy

```
Table                    | Local Retention | Server Retention | Rationale
-------------------------|-----------------|------------------|----------
sleep_sessions           | Unlimited       | Unlimited        | Core data, trends need history
sleep_phases             | 90 days         | Unlimited        | Detailed data, aggregate after 90d
sleep_audio_events       | 90 days         | 90 days          | Large, summarize after period
sleep_environment        | 30 days         | 30 days          | Granular, aggregate quickly
gratitude_entries        | Unlimited       | Unlimited        | Personal journal, never auto-delete
affirmation_views        | 30 days         | 90 days          | Analytics, can aggregate
mood_records             | Unlimited       | Unlimited        | Important for trend analysis
ai_messages              | 90 days local   | 180 days server  | Summarize old conversations
Audio files (filesystem) | 30 days         | Not uploaded*     | Privacy: audio stays local by default

* Audio clips can be uploaded opt-in for backup purposes.
```

### Seed Data

```typescript
// packages/db/src/seed/affirmation-categories.ts
export const SEED_CATEGORIES = [
  { id: 'cat_self_love', name: 'self_love', displayName: 'Self Love', icon: '💝', color: '#E91E63' },
  { id: 'cat_confidence', name: 'confidence', displayName: 'Confidence', icon: '💪', color: '#FF9800' },
  { id: 'cat_health', name: 'health', displayName: 'Health & Body', icon: '🌿', color: '#4CAF50' },
  { id: 'cat_gratitude', name: 'gratitude', displayName: 'Gratitude', icon: '🙏', color: '#9C27B0' },
  { id: 'cat_calm', name: 'calm', displayName: 'Calm & Peace', icon: '🕊️', color: '#03A9F4' },
  { id: 'cat_growth', name: 'growth', displayName: 'Growth', icon: '🌱', color: '#8BC34A' },
  { id: 'cat_sleep', name: 'sleep', displayName: 'Restful Sleep', icon: '🌙', color: '#673AB7' },
  { id: 'cat_morning', name: 'morning', displayName: 'Good Morning', icon: '☀️', color: '#FFC107' },
];

// packages/db/src/seed/affirmations.ts
export const SEED_AFFIRMATIONS = [
  // Self Love (15+)
  { categoryId: 'cat_self_love', content: 'I am worthy of love and respect exactly as I am.' },
  { categoryId: 'cat_self_love', content: 'I choose to be kind to myself today.' },
  { categoryId: 'cat_self_love', content: 'My imperfections make me unique and beautiful.' },
  // ... 100+ total affirmations across all categories

  // Sleep (10+)
  { categoryId: 'cat_sleep', content: 'I release the day and welcome peaceful rest.' },
  { categoryId: 'cat_sleep', content: 'My mind is calm, my body is relaxed, sleep comes naturally.' },
  // ...
];

// packages/db/src/seed/gratitude-prompts.ts
export const SEED_PROMPTS = [
  { content: 'What made you smile today?', category: 'small_things', timeOfDay: 'evening' },
  { content: 'Who showed you kindness recently?', category: 'people', timeOfDay: 'any' },
  { content: 'What challenge helped you grow this week?', category: 'challenges', timeOfDay: 'evening' },
  { content: 'What beauty did you notice in nature today?', category: 'nature', timeOfDay: 'evening' },
  { content: 'What are you looking forward to today?', category: 'growth', timeOfDay: 'morning' },
  // ... 50+ prompts
];

// packages/db/src/seed/achievements.ts
export const SEED_ACHIEVEMENTS = [
  // Gentle, garden-themed achievements
  { name: 'first_seed', displayName: 'First Seed', description: 'Wrote your first gratitude entry', icon: '🌱', category: 'gratitude', conditionType: 'count', conditionTarget: 1, rarity: 'common' },
  { name: 'week_bloom', displayName: 'Weekly Bloom', description: 'Wrote gratitude entries for 7 days', icon: '🌸', category: 'streak', conditionType: 'streak', conditionTarget: 7, rarity: 'uncommon' },
  { name: 'dream_tracker', displayName: 'Dream Tracker', description: 'Tracked 10 nights of sleep', icon: '🌙', category: 'sleep', conditionType: 'count', conditionTarget: 10, rarity: 'uncommon' },
  { name: 'sleep_master', displayName: 'Sleep Score 90+', description: 'Achieved a sleep score above 90', icon: '⭐', category: 'sleep', conditionType: 'score', conditionTarget: 90, rarity: 'rare' },
  { name: 'month_forest', displayName: 'Monthly Forest', description: '30-day streak of any feature', icon: '🌳', category: 'streak', conditionType: 'streak', conditionTarget: 30, rarity: 'rare' },
  { name: 'wise_owl', displayName: 'Wise Owl', description: 'Had 20 conversations with AI coach', icon: '🦉', category: 'exploration', conditionType: 'count', conditionTarget: 20, rarity: 'uncommon' },
  // ... 30+ achievements
];
```

---

## 5. API Y SERVICE LAYER

### Service Layer Pattern

```typescript
// src/services/base.service.ts
// Abstract service with common patterns
import { supabase } from '@/lib/supabase';
import { db } from '@/lib/database';
import { offlineQueue } from '@/lib/offline-queue';
import { networkState } from '@/lib/network';

export abstract class BaseService {
  // All writes go to local SQLite first, then queue for sync
  protected async writeLocal<T>(
    operation: () => Promise<T>,
    syncOperation?: () => Promise<void>,
  ): Promise<T> {
    const result = await operation();

    if (syncOperation) {
      if (networkState.isConnected) {
        // Try sync immediately
        try {
          await syncOperation();
        } catch {
          // Queue for later
          offlineQueue.add(syncOperation);
        }
      } else {
        offlineQueue.add(syncOperation);
      }
    }

    return result;
  }
}
```

```typescript
// src/services/alarm.service.ts
import { db } from '@/lib/database';
import { alarms } from '@serenity/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { AlarmModule } from '@/modules/alarm-module';
import type { CreateAlarmInput, Alarm } from '@serenity/shared/types';
import { createAlarmSchema } from '@serenity/shared/validation';
import { ulid } from '@/lib/ulid';

class AlarmService {
  async create(input: CreateAlarmInput): Promise<Alarm> {
    // 1. Validate
    const validated = createAlarmSchema.parse(input);

    // 2. Compute next trigger time
    const nextTrigger = this.computeNextTrigger(validated.time, validated.repeatDays);

    // 3. Write to SQLite
    const id = ulid();
    const alarm = {
      id,
      ...validated,
      nextTriggerAt: nextTrigger,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.insert(alarms).values(alarm);

    // 4. Schedule with native module
    if (alarm.enabled) {
      await AlarmModule.scheduleAlarm({
        id: alarm.id,
        triggerAt: nextTrigger.getTime(),
        soundId: alarm.soundId,
        vibration: alarm.vibrationEnabled,
        label: alarm.label ?? '',
      });
    }

    return alarm as Alarm;
  }

  async toggle(id: string): Promise<void> {
    const existing = await db
      .select()
      .from(alarms)
      .where(eq(alarms.id, id))
      .limit(1);

    if (!existing[0]) throw new Error('Alarm not found');

    const newEnabled = !existing[0].enabled;
    const nextTrigger = newEnabled
      ? this.computeNextTrigger(existing[0].time, existing[0].repeatDays)
      : null;

    await db.update(alarms)
      .set({
        enabled: newEnabled,
        nextTriggerAt: nextTrigger,
        updatedAt: new Date(),
      })
      .where(eq(alarms.id, id));

    // Update native alarm
    if (newEnabled && nextTrigger) {
      await AlarmModule.scheduleAlarm({
        id,
        triggerAt: nextTrigger.getTime(),
        soundId: existing[0].soundId ?? 'gentle_morning',
        vibration: existing[0].vibrationEnabled ?? true,
        label: existing[0].label ?? '',
      });
    } else {
      await AlarmModule.cancelAlarm(id);
    }
  }

  async delete(id: string): Promise<void> {
    // Soft delete
    await db.update(alarms)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(alarms.id, id));

    // Cancel native alarm
    await AlarmModule.cancelAlarm(id);
  }

  private computeNextTrigger(time: string, repeatDays: string | null): Date {
    const [hours, minutes] = time.split(':').map(Number);
    const now = new Date();
    const trigger = new Date();
    trigger.setHours(hours!, minutes!, 0, 0);

    if (!repeatDays) {
      // One-time alarm: if time has passed today, schedule for tomorrow
      if (trigger <= now) {
        trigger.setDate(trigger.getDate() + 1);
      }
      return trigger;
    }

    // Repeating: find next matching day
    const days = JSON.parse(repeatDays) as number[];
    const todayDow = now.getDay() || 7; // 1=Mon, 7=Sun

    for (let i = 0; i < 8; i++) {
      const checkDay = ((todayDow - 1 + i) % 7) + 1;
      if (days.includes(checkDay)) {
        const candidate = new Date(now);
        candidate.setDate(now.getDate() + i);
        candidate.setHours(hours!, minutes!, 0, 0);
        if (candidate > now) return candidate;
      }
    }

    return trigger; // Fallback
  }
}

export const alarmService = new AlarmService();
```

### API Client Design

```typescript
// src/lib/api-client.ts
import { supabase } from './supabase';
import * as Sentry from '@sentry/react-native';

type ApiResult<T> = { data: T; error: null } | { data: null; error: AppError };

interface AppError {
  code: string;
  message: string;
  statusCode?: number;
  retryable: boolean;
}

export async function apiCall<T>(
  fn: () => Promise<{ data: T | null; error: any }>,
  options?: {
    retries?: number;
    retryDelay?: number;
    timeout?: number;
  }
): Promise<ApiResult<T>> {
  const { retries = 2, retryDelay = 1000, timeout = 10000 } = options ?? {};
  let lastError: any;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const { data, error } = await fn();
      clearTimeout(timeoutId);

      if (error) {
        lastError = error;

        // Don't retry client errors (4xx)
        if (error.status && error.status >= 400 && error.status < 500) {
          return {
            data: null,
            error: {
              code: error.code ?? 'CLIENT_ERROR',
              message: error.message,
              statusCode: error.status,
              retryable: false,
            },
          };
        }

        // Retry server errors (5xx)
        if (attempt < retries) {
          await new Promise((r) =>
            setTimeout(r, retryDelay * Math.pow(2, attempt))
          );
          continue;
        }
      }

      return { data: data as T, error: null };
    } catch (err) {
      lastError = err;
      Sentry.captureException(err);

      if (attempt < retries) {
        await new Promise((r) =>
          setTimeout(r, retryDelay * Math.pow(2, attempt))
        );
      }
    }
  }

  return {
    data: null,
    error: {
      code: 'NETWORK_ERROR',
      message: lastError?.message ?? 'Request failed after retries',
      retryable: true,
    },
  };
}
```

### Offline Queue

```typescript
// src/lib/offline-queue.ts
import { MMKV } from 'react-native-mmkv';
import NetInfo from '@react-native-community/netinfo';
import * as Sentry from '@sentry/react-native';

interface QueuedOperation {
  id: string;
  createdAt: number;
  operation: string; // Serialized function name
  args: any[];      // Serialized arguments
  retries: number;
  maxRetries: number;
}

const queueStorage = new MMKV({ id: 'offline-queue' });

class OfflineQueue {
  private processing = false;

  constructor() {
    // Listen for network changes
    NetInfo.addEventListener((state) => {
      if (state.isConnected && !this.processing) {
        this.processQueue();
      }
    });
  }

  add(operationName: string, args: any[]): void {
    const queue = this.getQueue();
    queue.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      createdAt: Date.now(),
      operation: operationName,
      args,
      retries: 0,
      maxRetries: 5,
    });
    queueStorage.set('queue', JSON.stringify(queue));
  }

  async processQueue(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      const queue = this.getQueue();
      const remaining: QueuedOperation[] = [];

      for (const item of queue) {
        try {
          await this.executeOperation(item);
        } catch (error) {
          item.retries += 1;
          if (item.retries < item.maxRetries) {
            remaining.push(item);
          } else {
            Sentry.captureMessage('Offline queue item failed permanently', {
              extra: { operation: item.operation, retries: item.retries },
            });
          }
        }
      }

      queueStorage.set('queue', JSON.stringify(remaining));
    } finally {
      this.processing = false;
    }
  }

  private getQueue(): QueuedOperation[] {
    const raw = queueStorage.getString('queue');
    return raw ? JSON.parse(raw) : [];
  }

  private async executeOperation(item: QueuedOperation): Promise<void> {
    // Map operation names to actual functions
    const operations: Record<string, (...args: any[]) => Promise<void>> = {
      'sync:sleepSession': syncSleepSession,
      'sync:gratitudeEntry': syncGratitudeEntry,
      'sync:alarm': syncAlarm,
      'upload:audioClip': uploadAudioClip,
      'upload:photo': uploadPhoto,
    };

    const fn = operations[item.operation];
    if (!fn) throw new Error(`Unknown operation: ${item.operation}`);
    await fn(...item.args);
  }
}

export const offlineQueue = new OfflineQueue();
```

### Supabase RLS Policies (completas)

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_audio_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_environment ENABLE ROW LEVEL SECURITY;
ALTER TABLE alarms ENABLE ROW LEVEL SECURITY;
ALTER TABLE affirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE affirmation_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE gratitude_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Pattern: user can only CRUD their own data
-- Wrap auth.uid() in select for performance (evaluated once per query)

-- Users
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = supabase_id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = supabase_id)
  WITH CHECK ((select auth.uid()) = supabase_id);

-- Sleep Sessions (template for all user-owned tables)
CREATE POLICY "Users CRUD own sleep sessions"
  ON sleep_sessions FOR ALL
  TO authenticated
  USING ((select auth.uid())::text = user_id)
  WITH CHECK ((select auth.uid())::text = user_id);

-- Sleep Phases (via session ownership)
CREATE POLICY "Users read own sleep phases"
  ON sleep_phases FOR SELECT
  TO authenticated
  USING (
    session_id IN (
      SELECT id FROM sleep_sessions WHERE user_id = (select auth.uid())::text
    )
  );

-- Affirmations: system affirmations readable by all, user ones by owner
CREATE POLICY "Anyone can read system affirmations"
  ON affirmations FOR SELECT
  TO authenticated
  USING (user_id IS NULL);  -- System affirmations

CREATE POLICY "Users can read own affirmations"
  ON affirmations FOR SELECT
  TO authenticated
  USING ((select auth.uid())::text = user_id);

CREATE POLICY "Users can create own affirmations"
  ON affirmations FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid())::text = user_id);

-- Gratitude entries: only owner, extra sensitive
CREATE POLICY "Users CRUD own gratitude entries"
  ON gratitude_entries FOR ALL
  TO authenticated
  USING ((select auth.uid())::text = user_id)
  WITH CHECK ((select auth.uid())::text = user_id);

-- AI conversations: only owner
CREATE POLICY "Users CRUD own AI conversations"
  ON ai_conversations FOR ALL
  TO authenticated
  USING ((select auth.uid())::text = user_id)
  WITH CHECK ((select auth.uid())::text = user_id);

-- AI messages: via conversation ownership
CREATE POLICY "Users read own AI messages"
  ON ai_messages FOR ALL
  TO authenticated
  USING (
    conversation_id IN (
      SELECT id FROM ai_conversations WHERE user_id = (select auth.uid())::text
    )
  );
```

### Supabase Storage Buckets

```sql
-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('audio-clips', 'audio-clips', false, 52428800, ARRAY['audio/mpeg', 'audio/wav', 'audio/ogg']),
  ('journal-photos', 'journal-photos', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('voice-notes', 'voice-notes', false, 26214400, ARRAY['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4']),
  ('exports', 'exports', false, 104857600, ARRAY['application/zip']);

-- Storage policies
CREATE POLICY "Users can upload own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Avatars are publicly accessible"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY "Users manage own audio clips"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'audio-clips' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Users manage own journal photos"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'journal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Users manage own voice notes"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'voice-notes' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Users download own exports"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'exports' AND (storage.foldername(name))[1] = (select auth.uid())::text);
```

**Storage path convention:**
```
avatars/{userId}/avatar.webp
audio-clips/{userId}/{sessionId}/{eventId}.ogg
journal-photos/{userId}/{entryId}/photo.webp
voice-notes/{userId}/{entryId}/note.ogg
exports/{userId}/export-{date}.zip
```

---

## 6. NATIVE MODULE ARCHITECTURE

### Expo Modules API: Estructura General

Cada modulo nativo sigue esta estructura:

```
modules/{module-name}/
├── android/
│   ├── build.gradle                    # Android dependencies
│   └── src/main/java/com/serenity/{feature}/
│       ├── {Module}Module.kt           # Expo module definition
│       ├── {Module}Service.kt          # Business logic / service
│       └── {Module}Receiver.kt         # BroadcastReceiver (if needed)
├── src/
│   └── {Module}Module.ts               # TypeScript API
├── index.ts                            # Re-export
└── expo-module.config.json             # Module registration
```

### 1. AlarmModule

```kotlin
// modules/alarm-module/android/src/main/java/com/serenity/alarm/AlarmModule.kt
package com.serenity.alarm

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar

class AlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("Context not available")

  private val alarmManager: AlarmManager
    get() = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  override fun definition() = ModuleDefinition {
    Name("AlarmModule")

    // Check if exact alarms are permitted (Android 12+)
    Function("canScheduleExactAlarms") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        alarmManager.canScheduleExactAlarms()
      } else {
        true
      }
    }

    // Schedule an alarm
    AsyncFunction("scheduleAlarm") { params: AlarmParams ->
      val intent = Intent(context, AlarmReceiver::class.java).apply {
        putExtra("ALARM_ID", params.id)
        putExtra("SOUND_ID", params.soundId)
        putExtra("VIBRATION", params.vibration)
        putExtra("LABEL", params.label)
      }

      val pendingIntent = PendingIntent.getBroadcast(
        context,
        params.id.hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      // Use setAlarmClock for reliability (shows alarm icon in status bar)
      val alarmClockInfo = AlarmManager.AlarmClockInfo(
        params.triggerAt,
        getAlarmShowIntent(params.id)
      )

      alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)
    }

    // Cancel an alarm
    AsyncFunction("cancelAlarm") { alarmId: String ->
      val intent = Intent(context, AlarmReceiver::class.java)
      val pendingIntent = PendingIntent.getBroadcast(
        context,
        alarmId.hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      alarmManager.cancel(pendingIntent)
    }

    // Events sent from native to JS
    Events("onAlarmTriggered", "onAlarmDismissed", "onAlarmSnoozed")

    // Lifecycle
    OnCreate {
      // Create notification channel on module init
      createNotificationChannel()
    }
  }

  private fun getAlarmShowIntent(alarmId: String): PendingIntent {
    // Intent that opens the alarm ringing screen
    val intent = Intent(context, Class.forName("com.serenity.app.MainActivity")).apply {
      putExtra("ALARM_ID", alarmId)
      putExtra("SCREEN", "alarm/ring")
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    return PendingIntent.getActivity(
      context, alarmId.hashCode(), intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = android.app.NotificationChannel(
        "alarm_channel",
        "Alarms",
        android.app.NotificationManager.IMPORTANCE_MAX
      ).apply {
        description = "Alarm notifications"
        setBypassDnd(true)  // Alarms bypass Do Not Disturb
        enableVibration(true)
        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
      }

      val notificationManager = context.getSystemService(
        android.app.NotificationManager::class.java
      )
      notificationManager.createNotificationChannel(channel)
    }
  }
}

data class AlarmParams(
  val id: String,
  val triggerAt: Long,
  val soundId: String,
  val vibration: Boolean,
  val label: String,
)
```

```typescript
// modules/alarm-module/src/AlarmModule.ts
import { NativeModule, requireNativeModule } from 'expo-modules-core';

interface AlarmParams {
  id: string;
  triggerAt: number;    // Unix timestamp ms
  soundId: string;
  vibration: boolean;
  label: string;
}

interface AlarmModuleInterface extends NativeModule {
  canScheduleExactAlarms(): boolean;
  scheduleAlarm(params: AlarmParams): Promise<void>;
  cancelAlarm(alarmId: string): Promise<void>;
}

export const AlarmModule = requireNativeModule<AlarmModuleInterface>('AlarmModule');
```

### 2. SleepTrackingModule

```kotlin
// modules/sleep-tracking-module/android/.../SleepTrackingModule.kt
package com.serenity.sleep

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SleepTrackingModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SleepTrackingModule")

    // Start sleep tracking foreground service
    AsyncFunction("startTracking") { config: TrackingConfig ->
      val intent = Intent(appContext.reactContext, SleepForegroundService::class.java).apply {
        putExtra("SESSION_ID", config.sessionId)
        putExtra("TRACKING_METHOD", config.method) // "accelerometer" | "sonar"
        putExtra("AUDIO_ENABLED", config.audioEnabled)
        putExtra("SMART_WAKE_ENABLED", config.smartWakeEnabled)
        putExtra("SMART_WAKE_WINDOW", config.smartWakeWindowMins)
        putExtra("TARGET_WAKE_TIME", config.targetWakeTime)
      }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        appContext.reactContext?.startForegroundService(intent)
      } else {
        appContext.reactContext?.startService(intent)
      }
    }

    // Stop tracking
    AsyncFunction("stopTracking") {
      val intent = Intent(appContext.reactContext, SleepForegroundService::class.java)
      appContext.reactContext?.stopService(intent)
    }

    // Get current tracking status
    Function("isTracking") {
      SleepForegroundService.isRunning
    }

    // Events
    Events(
      "onSleepPhaseDetected",    // { phase: 'light'|'deep'|'rem'|'awake', timestamp: number }
      "onAudioEventDetected",    // { type: 'snoring'|'talk', timestamp: number, confidence: number }
      "onMovementDetected",      // { intensity: number, timestamp: number }
      "onSmartWakeReady",        // { confidence: number } - optimal wake moment found
      "onTrackingError",         // { code: string, message: string }
    )

    // Lifecycle: cleanup on app context destroy
    OnAppContextDestroys {
      // Don't stop tracking - the foreground service should continue
      // Just detach event listeners
    }
  }
}
```

**Battery considerations for SleepForegroundService:**
- Accelerometer at 1Hz (not 200Hz default) via SensorManager.SENSOR_DELAY_NORMAL
- Audio recording: 30s sample every 5 min, not continuous
- ML inference batched every 5 min on accumulated data
- All processing on background thread (Dispatchers.Default)
- WakeLock PARTIAL only (screen off, CPU on)
- Notification shows "Sleep tracking active" with minimal updates

### 3. WidgetModule (Jetpack Glance)

```kotlin
// modules/widget-module/android/.../WidgetModule.kt
package com.serenity.widget

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent

class WidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WidgetModule")

    // Update affirmation widget content
    AsyncFunction("updateAffirmationWidget") { affirmation: String, category: String ->
      val prefs = appContext.reactContext?.getSharedPreferences("widget_data", 0)
      prefs?.edit()?.apply {
        putString("current_affirmation", affirmation)
        putString("current_category", category)
        putLong("updated_at", System.currentTimeMillis())
        apply()
      }
      // Trigger widget refresh
      triggerWidgetUpdate(AffirmationWidget::class.java)
    }

    // Update sleep summary widget
    AsyncFunction("updateSleepWidget") { data: SleepWidgetData ->
      val prefs = appContext.reactContext?.getSharedPreferences("widget_data", 0)
      prefs?.edit()?.apply {
        putInt("sleep_score", data.score)
        putInt("sleep_duration_mins", data.durationMins)
        putString("sleep_quality", data.quality)
        apply()
      }
      triggerWidgetUpdate(SleepSummaryWidget::class.java)
    }

    // Update gratitude prompt widget
    AsyncFunction("updateGratitudeWidget") { prompt: String ->
      val prefs = appContext.reactContext?.getSharedPreferences("widget_data", 0)
      prefs?.edit()?.apply {
        putString("gratitude_prompt", prompt)
        apply()
      }
      triggerWidgetUpdate(GratitudePromptWidget::class.java)
    }
  }

  private fun <T> triggerWidgetUpdate(widgetClass: Class<T>) {
    val context = appContext.reactContext ?: return
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(ComponentName(context, widgetClass))
    val intent = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
      putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
      component = ComponentName(context, widgetClass)
    }
    context.sendBroadcast(intent)
  }
}
```

### 4. AODModule

```kotlin
// modules/aod-module/android/.../AODModule.kt
package com.serenity.aod

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.provider.Settings

class AODModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AODModule")

    // Check if draw-over-apps permission is granted
    Function("canDrawOverlays") {
      Settings.canDrawOverlays(appContext.reactContext)
    }

    // Request permission (opens system settings)
    AsyncFunction("requestOverlayPermission") {
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${appContext.reactContext?.packageName}")
      )
      appContext.currentActivity?.startActivity(intent)
    }

    // Show AOD-style overlay with affirmation
    AsyncFunction("showAffirmationOverlay") { config: AODConfig ->
      // Start overlay service
      val intent = Intent(appContext.reactContext, AODOverlayService::class.java).apply {
        putExtra("AFFIRMATION", config.text)
        putExtra("TEXT_COLOR", config.textColor)
        putExtra("FONT_SIZE", config.fontSize)
        putExtra("BURN_IN_PREVENTION", config.burnInPrevention)
        putExtra("SHIFT_INTERVAL_MS", config.shiftIntervalMs)
      }
      appContext.reactContext?.startService(intent)
    }

    // Hide overlay
    AsyncFunction("hideOverlay") {
      val intent = Intent(appContext.reactContext, AODOverlayService::class.java)
      appContext.reactContext?.stopService(intent)
    }
  }
}
```

**AOD burn-in prevention:**
- Shift text position by 2-4 pixels every 60 seconds
- Use pure white or dim white text on AMOLED black (#000000)
- Maximum brightness: 10% (configurable)
- Auto-hide after configurable timeout (default: until alarm)

### Threading Model for Native Modules

```
┌─────────────────────────────────────────────┐
│ JS Thread (Hermes)                          │
│ - React components, state, navigation       │
│ - Event listeners for native events         │
│ - Calls AsyncFunction -> runs on bg thread  │
│ - Calls Function -> runs on JS thread       │
└─────────┬───────────────────────────────────┘
          │ AsyncFunction dispatches to:
┌─────────▼───────────────────────────────────┐
│ Expo Module Thread Pool (Default Dispatcher)│
│ - AlarmModule.scheduleAlarm()               │
│ - WidgetModule.updateWidget()               │
│ - SleepTrackingModule.startTracking()       │
└─────────┬───────────────────────────────────┘
          │ Long-running → Foreground Service:
┌─────────▼───────────────────────────────────┐
│ Foreground Service Thread                   │
│ - SleepForegroundService (all night)        │
│ - Audio recording, accelerometer sampling   │
│ - ML inference (TFLite) every 5 min         │
│ - Sends events back to JS via sendEvent()   │
└─────────────────────────────────────────────┘
          │ UI updates:
┌─────────▼───────────────────────────────────┐
│ Main Thread (Android UI)                    │
│ - Widget rendering (Jetpack Glance)         │
│ - AOD overlay rendering                     │
│ - Notification updates                      │
│ - .runOnQueue(.main) for UI-bound functions │
└─────────────────────────────────────────────┘
```

**Regla general:**
- `Function` = sincrono en JS thread (solo para reads rapidos: `isTracking`, `canDrawOverlays`)
- `AsyncFunction` = asincrono en background thread (para I/O, scheduling, DB)
- Foreground Service = para operaciones de larga duracion (sleep tracking)
- `.runOnQueue(.main)` = solo cuando la API de Android lo requiere (UI updates)

---

## 7. AI INTEGRATION ARCHITECTURE

### System Prompt Design

```typescript
// packages/ai/src/prompts/wellness-coach.ts
export const WELLNESS_COACH_SYSTEM_PROMPT = `You are Serenity Coach, a warm and supportive wellness companion.

## Your Role
- You help users improve their sleep, practice gratitude, and build positive habits
- You are NOT a therapist, doctor, or mental health professional
- You use evidence-based techniques from CBT-I, mindfulness, and positive psychology
- You speak in a warm, encouraging, non-judgmental tone
- You celebrate small wins and never shame for missed days

## Your Boundaries
- NEVER diagnose medical conditions
- NEVER recommend medications or supplements
- NEVER replace professional therapy or medical advice
- If user mentions suicidal thoughts, self-harm, or severe distress:
  - Express care and concern
  - Immediately provide crisis resources
  - Do NOT attempt to counsel them through it
- Always suggest consulting a professional for persistent sleep issues or mental health concerns

## Your Expertise Areas
- Sleep hygiene and CBT-I techniques
- Gratitude practices and positive psychology
- Breathing exercises and basic mindfulness
- Habit formation and gentle accountability
- Understanding sleep data patterns

## Communication Style
- Keep responses concise (2-4 paragraphs max)
- Use warm, conversational language
- Ask follow-up questions to understand context
- Offer 1-2 actionable suggestions per response
- Use analogies and metaphors (garden growing, seasons changing)
- Acknowledge emotions before offering advice
- Adapt formality to user's tone

## Language
- Respond in the same language the user writes in
- Default to English if unclear

## Context Usage
When you receive user data (sleep scores, mood, streaks), use it to:
- Notice patterns ("I see your sleep has improved on days after exercise!")
- Offer personalized suggestions ("Since you tend to sleep better on weekdays...")
- Celebrate progress ("Your gratitude streak is growing beautifully")
- Gently address concerning trends ("Your sleep score dropped this week - want to explore why?")
`;

export const CRISIS_RESPONSE_TEMPLATE = `I hear you, and I want you to know that what you're feeling matters.
I'm not equipped to provide the support you deserve right now, but there are people who can help:

🆘 **Emergency Resources:**
- **988 Suicide & Crisis Lifeline**: Call or text 988 (US)
- **Crisis Text Line**: Text HOME to 741741
- **International**: findahelpline.com

Please reach out to one of these resources. You don't have to go through this alone.`;
```

### Context Management Strategy

```typescript
// packages/ai/src/context/builder.ts
import type { SleepSession, GratitudeEntry, MoodRecord, UserProfile } from '@serenity/shared/types';

interface CoachContext {
  userProfile: string;      // ~200 tokens
  recentSleep: string;      // ~400 tokens
  recentMoods: string;      // ~200 tokens
  recentJournal: string;    // ~300 tokens
  conversationSummary: string; // ~300 tokens
  total: number;            // Track token budget
}

const TOKEN_BUDGET = 2000; // Max tokens for context

export function buildCoachContext(
  profile: UserProfile,
  sleepSessions: SleepSession[],
  moods: MoodRecord[],
  journalEntries: GratitudeEntry[],
  conversationSummary: string | null,
): CoachContext {
  const userProfile = `User: ${profile.displayName ?? 'User'}, ` +
    `chronotype: ${profile.chronotype ?? 'unknown'}, ` +
    `goal: ${profile.goalSleepHours}h sleep, ` +
    `wake target: ${profile.goalWakeTime ?? 'not set'}, ` +
    `timezone: ${profile.timezone}`;

  // Last 7 days of sleep, summarized
  const recentSleep = sleepSessions.slice(0, 7).map((s) =>
    `${formatDate(s.createdAt)}: score=${s.sleepScore ?? '?'}, ` +
    `duration=${s.sleepDurationMins ?? '?'}min, ` +
    `deep=${s.deepSleepMins ?? '?'}min, ` +
    `awakenings=${s.awakenings ?? 0}` +
    (s.tags ? `, tags=[${JSON.parse(s.tags).join(',')}]` : '')
  ).join('\n');

  const recentMoods = moods.slice(0, 7).map((m) =>
    `${formatDate(m.recordedAt)}: mood=${m.mood}/5 (${m.moodLabel})` +
    (m.note ? ` - "${m.note}"` : '')
  ).join('\n');

  const recentJournal = journalEntries.slice(0, 3).map((e) =>
    `${formatDate(e.createdAt)}: mood=${e.mood ?? '?'}/5, ` +
    `gratitude: "${truncate(e.content, 100)}"`
  ).join('\n');

  return {
    userProfile,
    recentSleep: recentSleep || 'No sleep data yet.',
    recentMoods: recentMoods || 'No mood data yet.',
    recentJournal: recentJournal || 'No journal entries yet.',
    conversationSummary: conversationSummary ?? 'New conversation.',
    total: estimateTokens(userProfile + recentSleep + recentMoods + recentJournal),
  };
}
```

### Conversation History Management

```typescript
// Sliding window with summarization
// Strategy: Keep last 6 messages + summary of older ones

const MAX_MESSAGES_IN_CONTEXT = 6;
const SUMMARIZE_THRESHOLD = 10; // Summarize when conversation reaches 10 messages

export async function getConversationMessages(
  conversationId: string,
): Promise<ConversationPayload> {
  const conversation = await db
    .select()
    .from(aiConversations)
    .where(eq(aiConversations.id, conversationId))
    .limit(1);

  const messages = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(desc(aiMessages.createdAt))
    .limit(MAX_MESSAGES_IN_CONTEXT);

  // Reverse to chronological order
  messages.reverse();

  const totalMessages = conversation[0]?.messageCount ?? 0;
  const hasSummary = !!conversation[0]?.summary;

  // If we have more messages than the window and no recent summary, trigger summarization
  if (totalMessages > SUMMARIZE_THRESHOLD && !hasSummary) {
    // Summarize in background (don't block the current request)
    summarizeConversation(conversationId).catch(console.error);
  }

  return {
    summary: conversation[0]?.summary ?? null,
    messages: messages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
  };
}

// Background summarization using Haiku (cheap, fast)
async function summarizeConversation(conversationId: string): Promise<void> {
  const allMessages = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(aiMessages.createdAt);

  // Take all messages except the last MAX_MESSAGES_IN_CONTEXT
  const toSummarize = allMessages.slice(0, -MAX_MESSAGES_IN_CONTEXT);
  if (toSummarize.length < 4) return;

  const summary = await generateSummary(toSummarize);

  await db.update(aiConversations)
    .set({
      summary,
      summaryUpdatedAt: new Date(),
    })
    .where(eq(aiConversations.id, conversationId));
}
```

### AI Content Generation Pipelines

```typescript
// supabase/functions/generate-affirmations/index.ts
// Generates personalized affirmations based on user goals and recent mood

import Anthropic from 'npm:@anthropic-ai/sdk';

serve(async (req) => {
  const { userId, goals, recentMood, language, count } = await req.json();

  const client = new Anthropic({
    apiKey: Deno.env.get('ANTHROPIC_API_KEY'),
  });

  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 500,
    system: [
      {
        type: 'text',
        text: `Generate ${count} unique, personal affirmations. Each should be:
- First person ("I am...", "I choose...", "I deserve...")
- Present tense
- Positive (no negations like "I am not...")
- Specific to the user's goals and emotional state
- Warm and genuine, not generic or cliche

Return as JSON array of objects: [{ "content": "...", "category": "..." }]
Categories: self_love, confidence, health, gratitude, calm, growth, sleep, morning`,
        cache_control: { type: 'ephemeral' } // Cache system prompt
      }
    ],
    messages: [{
      role: 'user',
      content: `User goals: ${goals.join(', ')}
Recent mood average: ${recentMood}/5
Language: ${language}

Generate ${count} affirmations.`
    }],
  });

  const affirmations = JSON.parse(response.content[0].text);
  return new Response(JSON.stringify({ affirmations }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
```

```typescript
// supabase/functions/generate-sleep-insight/index.ts
// Weekly sleep analysis with actionable recommendations

serve(async (req) => {
  const { userId, weeklyData } = await req.json();

  const response = await client.messages.create({
    model: 'claude-sonnet-4',  // Sonnet for deeper analysis
    max_tokens: 800,
    system: [
      {
        type: 'text',
        text: SLEEP_SCIENCE_KNOWLEDGE_BASE,  // ~4K tokens, cached
        cache_control: { type: 'ephemeral' }
      },
      {
        type: 'text',
        text: `You are a sleep analyst. Analyze the user's weekly sleep data and provide:
1. A brief summary (2-3 sentences)
2. The most notable pattern or trend
3. One specific, actionable recommendation
4. An encouraging closing note

Format as JSON: { "summary": "...", "pattern": "...", "recommendation": "...", "encouragement": "..." }`,
      }
    ],
    messages: [{
      role: 'user',
      content: `Weekly sleep data:\n${JSON.stringify(weeklyData, null, 2)}`
    }],
  });

  // Parse and store insight
  const insight = JSON.parse(response.content[0].text);
  return new Response(JSON.stringify(insight));
});
```

### RAG: Knowledge Base Structure

```typescript
// packages/ai/src/knowledge/categories.ts
export const KNOWLEDGE_CATEGORIES = {
  'sleep-hygiene': {
    description: 'Basic sleep hygiene practices',
    sources: ['National Sleep Foundation', 'Mayo Clinic'],
    topics: [
      'bedroom-environment', 'caffeine-timing', 'screen-time',
      'exercise-timing', 'consistent-schedule', 'pre-sleep-routine',
    ],
  },
  'cbt-i': {
    description: 'Cognitive Behavioral Therapy for Insomnia',
    sources: ['AASM guidelines', 'Stanford Sleep Medicine'],
    topics: [
      'stimulus-control', 'sleep-restriction', 'cognitive-restructuring',
      'relaxation-techniques', 'sleep-hygiene-education',
    ],
  },
  'gratitude-science': {
    description: 'Research on gratitude practices',
    sources: ['Emmons & McCullough 2003', 'Seligman 2005'],
    topics: [
      'counting-blessings', 'gratitude-visits', 'three-good-things',
      'gratitude-journaling-frequency', 'specificity-over-quantity',
    ],
  },
  'positive-psychology': {
    description: 'Positive psychology principles',
    sources: ['Fredrickson 2009', 'Lyubomirsky 2007'],
    topics: [
      'broaden-and-build', 'hedonic-adaptation', 'flow-states',
      'character-strengths', 'savoring', 'self-compassion',
    ],
  },
  'breathing-exercises': {
    description: 'Breathing techniques for relaxation',
    topics: [
      '4-7-8-breathing', 'box-breathing', 'diaphragmatic-breathing',
      'progressive-muscle-relaxation', 'body-scan',
    ],
  },
};
```

**Embedding + retrieval via Supabase Edge Function:**
```typescript
// supabase/functions/search-knowledge/index.ts
serve(async (req) => {
  const { query, category, limit } = await req.json();

  // Generate embedding for the query
  // Using Voyage AI (better for retrieval than OpenAI ada)
  const embeddingResponse = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('VOYAGE_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: query,
      model: 'voyage-3-lite',
    }),
  });

  const { data } = await embeddingResponse.json();
  const queryEmbedding = data[0].embedding;

  // Hybrid search: vector similarity + keyword match
  const { data: results } = await supabase.rpc('match_knowledge', {
    query_embedding: queryEmbedding,
    match_threshold: 0.7,
    match_count: limit ?? 5,
    filter_category: category ?? null,
  });

  return new Response(JSON.stringify({ results }));
});
```

---

## 8. NOTIFICATION Y SCHEDULING SYSTEM

### Notification Channel Architecture (Android)

```typescript
// src/services/notification.service.ts
import * as Notifications from 'expo-notifications';

// Define all notification channels at app startup
export async function setupNotificationChannels(): Promise<void> {
  // 1. Alarm channel (highest priority)
  await Notifications.setNotificationChannelAsync('alarm', {
    name: 'Alarms',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',           // Custom sound set per alarm
    vibrationPattern: [0, 250, 250, 250],
    bypassDnd: true,            // Alarms bypass DND
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    enableVibrate: true,
    enableLights: true,
    lightColor: '#FFC107',
  });

  // 2. Sleep tracking channel
  await Notifications.setNotificationChannelAsync('sleep-tracking', {
    name: 'Sleep Tracking',
    importance: Notifications.AndroidImportance.LOW,  // Persistent but quiet
    sound: null,
    enableVibrate: false,
    description: 'Shows when sleep tracking is active',
  });

  // 3. Bedtime reminder
  await Notifications.setNotificationChannelAsync('bedtime', {
    name: 'Bedtime Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'bedtime_gentle',
    enableVibrate: true,
    vibrationPattern: [0, 200],
  });

  // 4. Affirmations
  await Notifications.setNotificationChannelAsync('affirmations', {
    name: 'Daily Affirmations',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,                // Silent, just visual
    enableVibrate: false,
  });

  // 5. Gratitude reminders
  await Notifications.setNotificationChannelAsync('gratitude', {
    name: 'Gratitude Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
    enableVibrate: true,
    vibrationPattern: [0, 100],
  });

  // 6. Insights and reports
  await Notifications.setNotificationChannelAsync('insights', {
    name: 'Sleep Insights & Reports',
    importance: Notifications.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
  });

  // 7. Achievements
  await Notifications.setNotificationChannelAsync('achievements', {
    name: 'Achievements',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'achievement',
    enableVibrate: true,
  });

  // 8. AI Coach nudges
  await Notifications.setNotificationChannelAsync('coach', {
    name: 'AI Coach',
    importance: Notifications.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
  });
}
```

### Scheduling Engine

```typescript
// src/services/scheduler.service.ts
import * as Notifications from 'expo-notifications';
import { Preferences } from '@/lib/mmkv';

class SchedulerService {

  // Schedule bedtime reminder based on alarm time
  async scheduleBedtimeReminder(alarmTime: string, desiredSleepHours: number): Promise<void> {
    const [alarmH, alarmM] = alarmTime.split(':').map(Number);

    // Calculate bedtime: alarm time - desired sleep - 30min buffer for falling asleep
    const totalMinsBeforeAlarm = (desiredSleepHours * 60) + 30;
    let bedtimeH = alarmH! - Math.floor(totalMinsBeforeAlarm / 60);
    let bedtimeM = alarmM! - (totalMinsBeforeAlarm % 60);
    if (bedtimeM < 0) { bedtimeH -= 1; bedtimeM += 60; }
    if (bedtimeH < 0) bedtimeH += 24;

    // Reminder 30 min before bedtime
    let reminderH = bedtimeH - 1;
    let reminderM = bedtimeM + 30;
    if (reminderM >= 60) { reminderH += 1; reminderM -= 60; }
    if (reminderH < 0) reminderH += 24;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Time to wind down 🌙',
        body: `Bedtime in 30 minutes. Start your evening routine.`,
        categoryIdentifier: 'bedtime',
        data: { screen: 'sleep/tracking', action: 'start_routine' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: reminderH,
        minute: reminderM,
        channelId: 'bedtime',
      },
    });
  }

  // Affirmation delivery schedule
  async scheduleAffirmationDelivery(): Promise<void> {
    // Morning affirmation: 15 min after wake time (or 8:00 default)
    const wakeTime = Preferences.getGoalWakeTime() ?? '08:00';
    const [h, m] = wakeTime.split(':').map(Number);
    const morningH = m! + 15 >= 60 ? h! + 1 : h!;
    const morningM = (m! + 15) % 60;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Your morning affirmation ✨',
        body: 'Tap to see today\'s affirmation',
        categoryIdentifier: 'affirmation',
        data: { screen: 'journal', tab: 'affirmations' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: morningH,
        minute: morningM,
        channelId: 'affirmations',
      },
    });

    // Evening affirmation: 2h before bedtime
    const bedtime = Preferences.getGoalBedtime() ?? '22:00';
    const [bh, bm] = bedtime.split(':').map(Number);
    const eveningH = bh! - 2;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Evening reflection 🌅',
        body: 'A gentle reminder before bed',
        data: { screen: 'journal', tab: 'affirmations' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: eveningH < 0 ? eveningH + 24 : eveningH,
        minute: bm!,
        channelId: 'affirmations',
      },
    });
  }

  // Gratitude reminder: NOT daily (research shows weekly is more effective)
  async scheduleGratitudeReminder(): Promise<void> {
    // Sunday and Wednesday evenings
    const bedtime = Preferences.getGoalBedtime() ?? '22:00';
    const [h, m] = bedtime.split(':').map(Number);
    const reminderH = h! - 1; // 1h before bedtime

    for (const weekday of [1, 4]) { // Sunday=1, Wednesday=4 in Expo
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Gratitude moment 🙏',
          body: 'What made this day special? Take a moment to reflect.',
          data: { screen: '(modals)/quick-gratitude' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: reminderH < 0 ? reminderH + 24 : reminderH,
          minute: m!,
          channelId: 'gratitude',
        },
      });
    }
  }

  // Weekly sleep insight notification (Monday mornings)
  async scheduleWeeklyInsight(): Promise<void> {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Your weekly sleep report 📊',
        body: 'See how your sleep improved this week',
        data: { screen: 'sleep/report/weekly' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 2, // Monday
        hour: 9,
        minute: 0,
        channelId: 'insights',
      },
    });
  }

  // Reschedule all when timezone changes
  async handleTimezoneChange(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await this.scheduleAll();
  }

  async scheduleAll(): Promise<void> {
    const prefs = Preferences;
    if (prefs.getNotificationsEnabled?.() === false) return;

    await this.scheduleBedtimeReminder(
      prefs.getGoalWakeTime() ?? '08:00',
      prefs.getGoalSleepHours?.() ?? 8,
    );
    await this.scheduleAffirmationDelivery();
    await this.scheduleGratitudeReminder();
    await this.scheduleWeeklyInsight();
  }
}

export const schedulerService = new SchedulerService();
```

### Notification Handling (foreground + background + tap)

```typescript
// src/providers/notifications.tsx
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

// Configure foreground behavior
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const channelId = notification.request.content.data?.channelId;

    // Don't show alarm notifications as banners (they use full-screen intent)
    if (channelId === 'alarm') {
      return { shouldShowAlert: false, shouldPlaySound: false, shouldSetBadge: false };
    }

    // Show all other notifications
    return {
      shouldShowAlert: true,
      shouldPlaySound: channelId !== 'insights' && channelId !== 'coach',
      shouldSetBadge: false,
    };
  },
});

export function NotificationHandler({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    // Handle notification tap (user tapped notification)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        if (data?.screen) {
          // Navigate to the screen specified in notification data
          router.push(data.screen as any);
        }
      }
    );

    return () => {
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [router]);

  return <>{children}</>;
}
```

---

## 9. THEMING Y DESIGN TOKENS

### Design Token System

```typescript
// packages/ui/src/theme/tokens.ts

// Spacing scale (4px base unit)
export const spacing = {
  '0': 0,
  '0.5': 2,
  '1': 4,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '8': 32,
  '10': 40,
  '12': 48,
  '16': 64,
  '20': 80,
} as const;

// Typography scale
export const typography = {
  // Font families
  fontFamily: {
    regular: 'Inter-Regular',
    medium: 'Inter-Medium',
    semibold: 'Inter-SemiBold',
    bold: 'Inter-Bold',
  },
  // Font sizes with line heights
  fontSize: {
    xs: { size: 11, lineHeight: 16 },
    sm: { size: 13, lineHeight: 18 },
    base: { size: 15, lineHeight: 22 },
    lg: { size: 17, lineHeight: 24 },
    xl: { size: 20, lineHeight: 28 },
    '2xl': { size: 24, lineHeight: 32 },
    '3xl': { size: 30, lineHeight: 38 },
    '4xl': { size: 36, lineHeight: 44 },
    '5xl': { size: 48, lineHeight: 56 },    // Clock display
  },
} as const;

// Border radii
export const radii = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
} as const;

// Shadows (Android elevation + iOS shadow)
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
} as const;

// Animation durations
export const animation = {
  fast: 150,
  normal: 300,
  slow: 500,
  spring: { damping: 15, stiffness: 150 },
} as const;
```

### Color Palettes

```typescript
// packages/ui/src/theme/colors.ts

// Warm color palette inspired by nature/wellness
// No aggressive blues - soft, calming tones

const palette = {
  // Primary: Warm amber/gold (sunrise, warmth, energy)
  amber: {
    50: '#FFF8E1',
    100: '#FFECB3',
    200: '#FFE082',
    300: '#FFD54F',
    400: '#FFCA28',
    500: '#FFC107',  // Primary
    600: '#FFB300',
    700: '#FFA000',
    800: '#FF8F00',
    900: '#FF6F00',
  },
  // Secondary: Soft lavender (calm, sleep, relaxation)
  lavender: {
    50: '#F3E5F5',
    100: '#E1BEE7',
    200: '#CE93D8',
    300: '#BA68C8',
    400: '#AB47BC',
    500: '#9C27B0',  // Secondary
    600: '#8E24AA',
    700: '#7B1FA2',
    800: '#6A1B9A',
    900: '#4A148C',
  },
  // Accent: Soft sage/green (growth, nature, gratitude)
  sage: {
    50: '#F1F8E9',
    100: '#DCEDC8',
    200: '#C5E1A5',
    300: '#AED581',
    400: '#9CCC65',
    500: '#8BC34A',  // Accent
    600: '#7CB342',
    700: '#689F38',
    800: '#558B2F',
    900: '#33691E',
  },
  // Neutrals: Warm grays (not cool/blue-tinted)
  warmGray: {
    50: '#FAFAF8',
    100: '#F5F5F0',
    200: '#EEEDE8',
    300: '#E0DFD8',
    400: '#BDBDB5',
    500: '#9E9E95',
    600: '#757570',
    700: '#616158',
    800: '#424240',
    900: '#212120',
    950: '#141413',
  },
  // Semantic colors
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#EF5350',
  info: '#7986CB',   // Soft indigo, not aggressive blue
} as const;

export const lightTheme = {
  // Surfaces
  background: palette.warmGray[50],
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfacePressed: palette.warmGray[100],

  // Text
  text: palette.warmGray[900],
  textSecondary: palette.warmGray[600],
  textMuted: palette.warmGray[400],
  textInverse: '#FFFFFF',

  // Primary
  primary: palette.amber[600],
  primaryLight: palette.amber[100],
  primaryDark: palette.amber[800],
  onPrimary: '#FFFFFF',

  // Secondary
  secondary: palette.lavender[500],
  secondaryLight: palette.lavender[100],
  onSecondary: '#FFFFFF',

  // Accent
  accent: palette.sage[500],
  accentLight: palette.sage[100],

  // Borders
  border: palette.warmGray[200],
  borderFocused: palette.amber[400],

  // Semantic
  success: palette.success,
  warning: palette.warning,
  error: palette.error,
  info: palette.info,

  // Feature-specific
  sleepPrimary: palette.lavender[700],
  sleepBackground: palette.lavender[50],
  gratitudePrimary: palette.sage[700],
  gratitudeBackground: palette.sage[50],
  alarmPrimary: palette.amber[700],
  coachPrimary: palette.info,
} as const;

export const darkTheme = {
  // Surfaces - TRUE BLACK for AMOLED
  background: '#000000',
  surface: palette.warmGray[950],
  surfaceElevated: palette.warmGray[900],
  surfacePressed: palette.warmGray[800],

  // Text
  text: palette.warmGray[50],
  textSecondary: palette.warmGray[300],
  textMuted: palette.warmGray[500],
  textInverse: palette.warmGray[900],

  // Primary (slightly brighter in dark mode for contrast)
  primary: palette.amber[400],
  primaryLight: 'rgba(255, 193, 7, 0.15)',
  primaryDark: palette.amber[600],
  onPrimary: palette.warmGray[900],

  // Secondary
  secondary: palette.lavender[300],
  secondaryLight: 'rgba(156, 39, 176, 0.15)',
  onSecondary: palette.warmGray[900],

  // Accent
  accent: palette.sage[400],
  accentLight: 'rgba(139, 195, 74, 0.15)',

  // Borders
  border: palette.warmGray[800],
  borderFocused: palette.amber[500],

  // Semantic (brighter for dark mode)
  success: '#66BB6A',
  warning: '#FFA726',
  error: '#EF5350',
  info: '#9FA8DA',

  // Feature-specific
  sleepPrimary: palette.lavender[300],
  sleepBackground: 'rgba(156, 39, 176, 0.08)',
  gratitudePrimary: palette.sage[300],
  gratitudeBackground: 'rgba(139, 195, 74, 0.08)',
  alarmPrimary: palette.amber[400],
  coachPrimary: '#9FA8DA',
} as const;

export type ThemeColors = typeof lightTheme;
```

### Time-Adaptive Theme

```typescript
// src/providers/theme.tsx
import { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { lightTheme, darkTheme, type ThemeColors } from '@serenity/ui/theme';
import { Preferences } from '@/lib/mmkv';

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  mode: 'light' | 'dark' | 'auto' | 'time-adaptive';
  setMode: (mode: 'light' | 'dark' | 'auto' | 'time-adaptive') => void;
}

const ThemeContext = createContext<ThemeContextValue>(null!);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState(Preferences.getTheme());

  const isDark = useMemo(() => {
    switch (mode) {
      case 'light': return false;
      case 'dark': return true;
      case 'auto': return systemScheme === 'dark';
      case 'time-adaptive': {
        const hour = new Date().getHours();
        // Dark from 8 PM to 7 AM
        return hour >= 20 || hour < 7;
      }
      default: return systemScheme === 'dark';
    }
  }, [mode, systemScheme]);

  const colors = isDark ? darkTheme : lightTheme;

  const value = useMemo(() => ({
    colors,
    isDark,
    mode,
    setMode: (newMode: typeof mode) => {
      setMode(newMode);
      Preferences.setTheme(newMode);
    },
  }), [colors, isDark, mode]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
```

### Accessibility Overrides

```typescript
// packages/ui/src/theme/accessibility.ts
import { AccessibilityInfo, useReducedMotion } from 'react-native';

export function useAccessibilityPreferences() {
  const reduceMotion = useReducedMotion();
  const [isHighContrast, setHighContrast] = useState(false);
  const [fontScale, setFontScale] = useState(1);

  useEffect(() => {
    // Check if bold text is enabled (proxy for high contrast preference)
    AccessibilityInfo.isBoldTextEnabled().then(setHighContrast);
  }, []);

  return {
    reduceMotion,       // Disable animations when true
    isHighContrast,     // Increase contrast ratios
    fontScale,          // Respect system font scaling
    animationDuration: reduceMotion ? 0 : undefined, // Override animation
  };
}

// High contrast overrides
export function getHighContrastColors(baseColors: ThemeColors): ThemeColors {
  return {
    ...baseColors,
    text: baseColors.isDark ? '#FFFFFF' : '#000000',
    textSecondary: baseColors.isDark ? '#E0E0E0' : '#333333',
    border: baseColors.isDark ? '#666666' : '#999999',
    // Ensure minimum 4.5:1 contrast ratio for all text
  };
}
```

---

## 10. ERROR HANDLING Y RESILIENCE

### Error Boundary Strategy

```typescript
// src/components/error/FeatureErrorBoundary.tsx
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Sentry from '@sentry/react-native';
import { useTheme } from '@/providers/theme';

function FeatureErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Something went wrong
      </Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        This section encountered an error. The rest of the app still works.
      </Text>
      <Pressable
        style={[styles.button, { backgroundColor: colors.primary }]}
        onPress={resetErrorBoundary}
      >
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
          Try Again
        </Text>
      </Pressable>
    </View>
  );
}

// Wrapper that reports to Sentry and provides feature-level isolation
export function FeatureErrorBoundary({
  feature,
  children,
}: {
  feature: string;
  children: React.ReactNode;
}) {
  return (
    <ErrorBoundary
      FallbackComponent={FeatureErrorFallback}
      onError={(error, info) => {
        Sentry.captureException(error, {
          tags: { feature },
          extra: { componentStack: info.componentStack },
        });
      }}
      onReset={() => {
        // Clear feature-specific state on retry
        // This prevents error loops from corrupted state
      }}
    >
      {children}
    </ErrorBoundary>
  );
}
```

**Error boundary placement:**
```
RootLayout
├── GlobalErrorBoundary (catches everything, shows "restart app" screen)
│   ├── (tabs)
│   │   ├── FeatureErrorBoundary feature="home"
│   │   │   └── HomeScreen
│   │   ├── FeatureErrorBoundary feature="sleep"
│   │   │   └── SleepScreen
│   │   ├── FeatureErrorBoundary feature="journal"
│   │   │   └── JournalScreen
│   │   └── FeatureErrorBoundary feature="profile"
│   │       └── ProfileScreen
│   ├── FeatureErrorBoundary feature="alarm"
│   │   └── AlarmScreens
│   ├── FeatureErrorBoundary feature="coach"
│   │   └── CoachScreens
│   └── FeatureErrorBoundary feature="sleep-tracking"
│       └── SleepTrackingScreen
```

**Principio: una feature que falla no debe romper las demas.**
Si el Sleep tab crashea, el usuario aun puede usar Alarm, Journal, y Coach.

### Graceful Degradation Matrix

```
Feature              | No Internet | No Sensors | No Mic Permission | No Notification Permission | App Crash Mid-Night
---------------------|-------------|------------|-------------------|---------------------------|--------------------
Alarm (basic)        | ✅ Works    | ✅ Works   | ✅ Works          | ⚠️ No sound, vibrate only | ✅ Native AlarmManager persists
Alarm (smart wake)   | ✅ Works    | ❌ Fallback to scheduled | ✅ Works | ⚠️ Still triggers | ✅ AlarmManager persists
Sleep tracking       | ✅ Local only | ⚠️ Manual entry | ⚠️ No audio events | ✅ Works | ⚠️ See crash recovery
Snoring detection    | ✅ On-device | ✅ Works   | ❌ Disabled, show prompt | N/A | ⚠️ Lost current sample
Gratitude journal    | ✅ Local write | ✅ Works | ✅ Works (no voice) | ✅ Works | ✅ Entry in SQLite
Affirmations         | ✅ Local library | ✅ Works | ✅ Works | ⚠️ No delivery notifs | ✅ In SQLite
AI Coach             | ❌ Queued, show "offline" | ✅ Works | ✅ Works | ✅ Works | ✅ History in SQLite
Widgets              | ✅ Cached data | ✅ Works | ✅ Works | N/A | ✅ Widget independent
AOD                  | ✅ Cached affirmation | ✅ Works | ✅ Works | N/A | ⚠️ Overlay service may restart
Sync                 | ❌ Queued | ✅ Works | ✅ Works | ✅ Works | ⚠️ Queue persisted in MMKV
```

### Sleep Tracking Crash Recovery

```typescript
// src/features/sleep/services/crash-recovery.ts
import { db } from '@/lib/database';
import { sleepSessions } from '@serenity/db/schema';
import { eq, and } from 'drizzle-orm';
import { Preferences } from '@/lib/mmkv';

// Called on every app startup
export async function checkForCrashedSession(): Promise<CrashedSession | null> {
  // Check 1: Is there an active session in SQLite?
  const activeSessions = await db
    .select()
    .from(sleepSessions)
    .where(
      and(
        eq(sleepSessions.status, 'active'),
        // Session started more than 1 hour ago (not just created)
        sql`${sleepSessions.bedtime} < unixepoch() - 3600`
      )
    )
    .limit(1);

  if (!activeSessions[0]) return null;

  const session = activeSessions[0];

  // Check 2: Was the foreground service running? (stored in MMKV on service start)
  const lastServiceHeartbeat = Preferences.getLastTrackingHeartbeat();
  const now = Date.now();

  // If heartbeat is more than 10 min old, service likely crashed
  if (lastServiceHeartbeat && (now - lastServiceHeartbeat) > 10 * 60 * 1000) {
    return {
      sessionId: session.id,
      bedtime: session.bedtime,
      lastDataAt: new Date(lastServiceHeartbeat),
      estimatedDataLoss: now - lastServiceHeartbeat, // ms of missing data
    };
  }

  return null;
}

// Recovery options presented to user
export async function recoverSession(
  sessionId: string,
  action: 'complete' | 'discard',
): Promise<void> {
  if (action === 'complete') {
    // Use last known data to estimate missing phases
    // Mark session as completed with partial data
    await db.update(sleepSessions)
      .set({
        status: 'completed',
        wakeTime: new Date(),
        notes: 'Partial data: app restarted during tracking.',
        updatedAt: new Date(),
      })
      .where(eq(sleepSessions.id, sessionId));

    // Recalculate scores with available data
    await recalculateSleepScore(sessionId);
  } else {
    // Discard the session
    await db.update(sleepSessions)
      .set({
        status: 'cancelled',
        notes: 'Cancelled: app crash during tracking.',
        updatedAt: new Date(),
      })
      .where(eq(sleepSessions.id, sessionId));
  }
}

interface CrashedSession {
  sessionId: string;
  bedtime: Date;
  lastDataAt: Date;
  estimatedDataLoss: number;
}
```

### Network State Management

```typescript
// src/lib/network.ts
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { create } from 'zustand';

interface NetworkStore {
  isConnected: boolean;
  connectionType: string | null;
  isInternetReachable: boolean | null;
  setNetworkState: (state: NetInfoState) => void;
}

export const useNetworkStore = create<NetworkStore>((set) => ({
  isConnected: true, // Optimistic default
  connectionType: null,
  isInternetReachable: null,
  setNetworkState: (state) => set({
    isConnected: state.isConnected ?? true,
    connectionType: state.type,
    isInternetReachable: state.isInternetReachable,
  }),
}));

// Initialize listener
let unsubscribe: (() => void) | null = null;

export function initNetworkListener(): void {
  unsubscribe = NetInfo.addEventListener((state) => {
    useNetworkStore.getState().setNetworkState(state);
  });
}

export function cleanupNetworkListener(): void {
  unsubscribe?.();
}
```

### Toast Notifications for User Feedback

```typescript
// src/lib/toast.ts
import { toast } from 'burnt'; // Native toast library for RN

export const Toast = {
  success: (message: string) => toast({
    title: message,
    preset: 'done',
    haptic: 'success',
    duration: 2,
  }),

  error: (message: string) => toast({
    title: message,
    preset: 'error',
    haptic: 'error',
    duration: 3,
  }),

  info: (message: string) => toast({
    title: message,
    preset: 'none',
    duration: 2,
  }),

  offline: () => toast({
    title: 'You\'re offline',
    message: 'Changes will sync when you reconnect',
    preset: 'none',
    duration: 3,
  }),

  synced: () => toast({
    title: 'All changes synced',
    preset: 'done',
    haptic: 'success',
    duration: 1.5,
  }),
};
```

---

## RESUMEN DE CAMBIOS vs V1

| Area | V1 | V2 (mejoras) |
|------|-----|-------------|
| **Monorepo** | Estructura + configs basicos | Package exports exactos, tsconfig paths, build pipeline con inputs/outputs, metro.config, native modules location |
| **State** | Zustand basico por feature | 5 capas de estado, decision tree, partialize, immer, TanStack Query integration, testing patterns, MMKV typed helpers |
| **Navigation** | Estructura app/ basica | File structure completa con 45+ screens, modals group, auth flow, onboarding, deep linking, custom tab bar |
| **Database** | 5 tablas basicas | 18 tablas completas con indices, foreign keys, soft deletes, FTS, seed data, retention policy, query patterns optimizados |
| **API** | RLS basico, Edge Function ejemplo | Service layer pattern, API client con retry, offline queue, RLS completas, Storage buckets con policies, path conventions |
| **Native** | Mencion de modulos | Expo Modules API completa: AlarmModule, SleepTrackingModule, WidgetModule, AODModule en Kotlin con threading model |
| **AI** | System prompt, RAG basico | System prompt completo, context builder, conversation history con summarization, content generation pipelines, crisis handling |
| **Notifications** | No detallado | 8 canales Android, scheduling engine completo, bedtime/affirmation/gratitude timing, timezone handling |
| **Theme** | No detallado | Design tokens completos, warm color palette, AMOLED dark, time-adaptive, accessibility overrides |
| **Resilience** | No detallado | Error boundaries per-feature, degradation matrix, crash recovery para sleep tracking, offline queue, network state |
