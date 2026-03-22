# Infraestructura de Produccion: Wellness App
## Seguridad, CI/CD, Despliegue y Compliance

> Documento de arquitectura enterprise-grade.
> Complementa wellness-app-architecture.md
> Ultima actualizacion: 2026-03-22

---

## INDICE

1. [Security Architecture](#1-security-architecture)
2. [CI/CD Pipeline](#2-cicd-pipeline)
3. [Monitoring and Incident Response](#3-monitoring-and-incident-response)
4. [Store Compliance](#4-store-compliance)
5. [Monetization Infrastructure](#5-monetization-infrastructure)
6. [Backend Production Hardening](#6-backend-production-hardening)
7. [Disaster Recovery and Data Portability](#7-disaster-recovery-and-data-portability)

---

## 1. SECURITY ARCHITECTURE

### 1.1 Authentication Stack

**Proveedor principal: Supabase Auth**

```
┌─────────────────────────────────────────────┐
│              Authentication Flow             │
├─────────────────────────────────────────────┤
│                                             │
│  User ──► OAuth / Magic Link / Email+Pass   │
│       │                                     │
│       ├──► Supabase Auth (JWT issuer)       │
│       │         │                           │
│       │    Access Token (5min-1hr)          │
│       │    Refresh Token (rotation)         │
│       │         │                           │
│       ├──► expo-secure-store (local)        │
│       │                                     │
│       └──► Biometric gate (optional)        │
│            expo-local-authentication        │
└─────────────────────────────────────────────┘
```

**Proveedores OAuth configurados:**

| Provider | Requisito | Notas |
|----------|-----------|-------|
| Apple Sign-In | OBLIGATORIO si hay social login en iOS (Guideline 4.8) | Usar `expo-apple-authentication`, config `ios.usesAppleSignIn: true` |
| Google One Tap | Recomendado para Android | Configurar via Supabase Dashboard > Auth > Providers |
| Facebook Login | Opcional | Menor conversion que Google/Apple en 2025 |
| Huawei ID | Necesario para AppGallery | HMS Account Kit, SDK aparte |

**Implementacion Apple Sign-In:**

```typescript
// Required: expo-apple-authentication
import * as AppleAuthentication from 'expo-apple-authentication';
import { supabase } from '@/lib/supabase';

async function signInWithApple() {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });

  // IMPORTANTE: Apple solo envia nombre/email
  // en el PRIMER login. Almacenar inmediatamente.
  if (credential.identityToken) {
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    });
  }
}
```

**Anonymous Auth (privacy-first):**

Supabase soporta auth anonima nativamente:

```typescript
// Create anonymous session
const { data, error } = await supabase.auth.signInAnonymously();

// JWT includes is_anonymous claim
// Use in RLS policies to restrict anonymous users

// Convert to permanent account later:
const { data, error } = await supabase.auth.updateUser({
  email: 'user@example.com',
});

// Or link OAuth:
const { data, error } = await supabase.auth.linkIdentity({
  provider: 'google',
});
```

Configuracion de seguridad para anonimos:
- Habilitar CAPTCHA invisible (Cloudflare Turnstile recomendado)
- Rate limit: 30 signups/hora por IP (default Supabase)
- Limpiar cuentas anonimas inactivas >30 dias via cron SQL
- RLS policies deben verificar `(auth.jwt()->>'is_anonymous')::boolean`

**Biometric Authentication:**

```typescript
import * as LocalAuthentication from 'expo-local-authentication';

async function authenticateWithBiometrics(): Promise<boolean> {
  // 1. Check hardware capability
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) return false;

  // 2. Check enrollment
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  if (!isEnrolled) return false;

  // 3. Get supported types for UI hints
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  // 1=FINGERPRINT, 2=FACIAL_RECOGNITION, 3=IRIS

  // 4. Authenticate
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Verify your identity',
    fallbackLabel: 'Use passcode',
    disableDeviceFallback: false,
    // Android: 'strong' requires fingerprint/3D face
    biometricsSecurityLevel: 'strong',
  });

  return result.success;
}
```

Flujo recomendado:
1. Usuario hace login normal (OAuth/email)
2. App pregunta si quiere activar biometrico
3. Si acepta, almacenar refresh token en SecureStore con `requireAuthentication: true`
4. Proximo acceso: biometrico desbloquea token -> auto-refresh session

**Session Management:**

Supabase usa dual-token system:
- **Access token**: JWT corto (default 1hr, configurable)
- **Refresh token**: String unico, rotacion automatica
- Refresh token solo se puede usar 1 vez (ventana de reuso: 10s para SSR)
- Reuso fuera de ventana = sesion revocada (proteccion contra robo)

Configuracion recomendada (Supabase Dashboard > Auth):
```
JWT Expiry: 3600 (1 hora) - no bajar de 300s
Refresh Token Rotation: ENABLED (default)
Refresh Token Reuse Interval: 10s (default)
```

Multi-dispositivo:
- Por defecto: sesiones ilimitadas por usuario
- Para wellness app: mantener default (usuario en telefono + tablet)
- Considerar single-session mode solo si datos ultra-sensibles
- Session cleanup: automatico 24h post-expiracion

### 1.2 Data Protection

**Almacenamiento seguro local:**

```typescript
import * as SecureStore from 'expo-secure-store';

// Tokens de autenticacion
await SecureStore.setItemAsync('supabase_refresh_token', token, {
  requireAuthentication: true,  // Biometric required to read
  keychainAccessible: SecureStore.WHEN_UNLOCKED,
});

// LIMITACION: ~2KB en iOS historicamente
// Para datos grandes, usar encryption key en SecureStore
// y cifrar datos en SQLite
```

Plataforma | Backend | Proteccion
-----------|---------|----------
Android | SharedPreferences + Android Keystore | Cifrado AES-256, datos borrados al desinstalar
iOS | Keychain (kSecClassGenericPassword) | Persiste tras desinstalar si mismo bundle ID

**IMPORTANTE iOS**: Los datos en Keychain persisten tras desinstalar la app. Implementar limpieza en primer launch:

```typescript
// app/_layout.tsx - first launch check
const isFirstLaunch = await SecureStore.getItemAsync('app_initialized');
if (!isFirstLaunch) {
  // Clear potentially stale keychain data from previous install
  await SecureStore.deleteItemAsync('supabase_refresh_token');
  await SecureStore.deleteItemAsync('encryption_key');
  await SecureStore.setItemAsync('app_initialized', 'true');
}
```

**Field-level Encryption (Zero-knowledge para journal entries):**

Arquitectura de cifrado client-side:

```
┌──────────────────────────────────────────────┐
│         Zero-Knowledge Encryption            │
├──────────────────────────────────────────────┤
│                                              │
│  User Password/Biometric                     │
│       │                                      │
│       ▼                                      │
│  PBKDF2 (100k iterations, SHA-256)           │
│       │                                      │
│       ▼                                      │
│  Derived Encryption Key (DEK)                │
│       │                                      │
│       ├──► Stored in SecureStore (local)     │
│       │    (NOT sent to server)              │
│       │                                      │
│       ▼                                      │
│  AES-256-GCM encrypt journal text            │
│       │                                      │
│       ▼                                      │
│  Encrypted blob ──► Supabase DB              │
│  (server never sees plaintext)               │
└──────────────────────────────────────────────┘
```

Implementacion con expo-crypto + react-native-quick-crypto:

```typescript
import QuickCrypto from 'react-native-quick-crypto';

// Key derivation from user secret
function deriveKey(password: string, salt: Uint8Array): Buffer {
  return QuickCrypto.pbkdf2Sync(
    password,
    salt,
    100_000,     // iterations
    32,          // key length (256 bits)
    'sha256'
  );
}

// Encrypt sensitive field before storing
function encryptField(plaintext: string, key: Buffer): string {
  const iv = QuickCrypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = QuickCrypto.createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  const authTag = cipher.getAuthTag();

  // Pack: IV + authTag + ciphertext
  return Buffer.concat([iv, authTag, Buffer.from(encrypted, 'base64')])
    .toString('base64');
}

// Decrypt on client
function decryptField(packed: string, key: Buffer): string {
  const data = Buffer.from(packed, 'base64');
  const iv = data.subarray(0, 12);
  const authTag = data.subarray(12, 28);
  const ciphertext = data.subarray(28);

  const decipher = QuickCrypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(ciphertext, undefined, 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
```

Campos a cifrar client-side:
- `journal_entries.content` (texto del diario de gratitud)
- `sleep_records.notes` (notas personales de sueno)
- `affirmations.custom_text` (afirmaciones personalizadas del usuario)

Campos que NO se cifran (necesarios para queries):
- `sleep_records.date`, `duration`, `quality_score`
- `journal_entries.created_at`, `mood_score`
- Cualquier campo usado en filtros o agregaciones

**Data at Rest:**
- Supabase: cifrado de disco por defecto (AES-256)
- SQLite local: usar expo-sqlite con encryption via SQLCipher (si se necesita DB offline cifrada)
- SecureStore: cifrado nativo del OS (Keystore/Keychain)

**Data in Transit:**
- TLS 1.3 forzado por Supabase
- Certificate pinning: usar `react-native-ssl-pinning` o configurar via network security config
- Pinning recomendado solo para produccion (complica debugging)

```xml
<!-- android/app/src/main/res/xml/network_security_config.xml -->
<network-security-config>
  <domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="true">your-project.supabase.co</domain>
    <pin-set expiration="2027-01-01">
      <pin digest="SHA-256">base64EncodedPin=</pin>
      <pin digest="SHA-256">backupPin=</pin>
    </pin-set>
  </domain-config>
</network-security-config>
```

**Supabase Vault (server-side secrets):**

Para secrets que la app necesita server-side (API keys, etc.):

```sql
-- Store a secret
SELECT vault.create_secret(
  'sk_live_xxx',           -- secret value
  'stripe_secret_key',     -- unique name
  'Stripe production key'  -- description
);

-- Access in Edge Functions via decrypted view
-- NEVER expose vault.decrypted_secrets to client
SELECT decrypted_secret
FROM vault.decrypted_secrets
WHERE name = 'stripe_secret_key';
```

Vault usa AEAD (Authenticated Encryption with Associated Data). La clave de cifrado NUNCA se almacena en la base de datos junto con los datos cifrados.

### 1.3 Health Data Compliance

**GDPR (usuarios en EU):**

Requisito | Implementacion
----------|---------------
Consentimiento explicito | Pantalla de onboarding con checkboxes granulares (salud, analytics, marketing)
Derecho a portabilidad | Export en JSON/CSV via Edge Function
Derecho a eliminacion | Flujo completo de account deletion (ver seccion 7)
Registro de procesamiento | Tabla `consent_records` con timestamp + version de privacy policy
DPO | No obligatorio si <250 empleados y datos no son core business, pero recomendable tener un responsable
Base legal | "Consentimiento" para datos de salud (Art. 9 GDPR - categorias especiales)
Cifrado/pseudonimizacion | Cifrado client-side + field-level encryption
Notificacion de brecha | 72 horas a autoridad + notificar afectados si riesgo alto
Acuerdos con terceros | DPA (Data Processing Agreement) con Supabase, Sentry, PostHog, RevenueCat

```sql
-- consent_records table
CREATE TABLE consent_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL, -- 'health_data', 'analytics', 'marketing'
  granted BOOLEAN NOT NULL,
  privacy_policy_version TEXT NOT NULL,
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET,
  revoked_at TIMESTAMPTZ
);

-- RLS: users can only see their own consents
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_consents" ON consent_records
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id);
```

**HIPAA:**

Una wellness app generalmente NO necesita HIPAA compliance a menos que:
- Se integre con proveedores de salud (hospitales, clinicas)
- Almacene PHI (Protected Health Information) diagnostica
- Un covered entity (seguro, hospital) sea cliente

Si la app solo rastrea sueno, gratitud y afirmaciones -> NO HIPAA.
Si agrega features como "compartir datos con tu doctor" -> evaluar HIPAA.

**Apple HealthKit Compliance:**

Requisitos estrictos de Apple:
1. Datos de HealthKit NO pueden usarse para marketing/publicidad
2. NO data mining basado en uso
3. NO compartir con terceros para esos fines
4. Declarar exactamente que datos se leen/escriben
5. NO almacenar datos de salud en iCloud
6. Proveer politicas de retencion/eliminacion claras

```typescript
// HealthKit entitlement required in app.json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSHealthShareUsageDescription": "Read sleep data to improve your alarm timing",
        "NSHealthUpdateUsageDescription": "Save sleep analysis from alarm tracking"
      },
      "entitlements": {
        "com.apple.developer.healthkit": true,
        "com.apple.developer.healthkit.background-delivery": true
      }
    }
  }
}
```

**Google Health Connect:**

Requisitos para Play Store:
1. Privacy policy debe describir especificamente que datos de Health Connect se leen/escriben
2. Declarar en Data Safety section
3. Permisos Health Connect requieren revision de Google
4. Solo acceder a datos necesarios (principio de minimo privilegio)

**Audio Recording Legal (grabacion de sueno):**

Jurisdiccion | Requisito
-------------|----------
EU (GDPR) | Consentimiento explicito, informar duracion almacenamiento, derecho a borrar
USA | Vaira por estado. California (two-party consent), NY (one-party). Para grabacion propia: generalmente legal
Global | Mostrar indicador claro de grabacion activa, permitir desactivar, auto-borrar despues de analisis

Recomendacion: procesar audio ON-DEVICE siempre que sea posible. Si se sube al servidor, cifrar client-side y borrar tras analisis.

**COPPA (menores de 13):**

Si la app puede tener usuarios <13:
- Necesita consentimiento parental verificable
- Minimizar recoleccion de datos
- No publicidad basada en comportamiento

Recomendacion: declarar edad minima 13+ en stores. Agregar age gate en onboarding.

### 1.4 API Security

**Row Level Security (RLS) - Patrones para wellness data:**

```sql
-- Patron base: usuario solo ve sus datos
CREATE POLICY "users_own_sleep_data" ON sleep_records
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Anonymous users: read-only, limited
CREATE POLICY "anon_read_public_affirmations" ON affirmations
  FOR SELECT TO authenticated
  USING (
    is_public = true
    OR (SELECT auth.uid()) = user_id
  );

-- Restriccion adicional para anonimos
CREATE POLICY "anon_no_write" ON journal_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND NOT (SELECT (auth.jwt()->>'is_anonymous')::boolean)
  );

-- PERFORMANCE: siempre usar (SELECT auth.uid())
-- en vez de auth.uid() directo (caching 94-99% mejora)

-- Indexes for RLS performance
CREATE INDEX idx_sleep_records_user_id ON sleep_records(user_id);
CREATE INDEX idx_journal_entries_user_id ON journal_entries(user_id);
CREATE INDEX idx_affirmations_user_id ON affirmations(user_id);
```

**Rate Limiting:**

Nivel | Herramienta | Configuracion
------|-------------|---------------
Edge Functions | Supabase built-in | Rate limit headers, custom logic con KV store
Supabase Auth | Built-in | 30 signups/hr por IP, configurable
API Gateway | Supabase Realtime | Connection limits por tier
Application | Custom middleware | Leaky bucket por user_id para operaciones costosas

**Input Validation (Zod):**

```typescript
import { z } from 'zod';

// Schemas para todas las API inputs
export const SleepRecordSchema = z.object({
  date: z.string().date(),
  bedtime: z.string().datetime(),
  wake_time: z.string().datetime(),
  quality_score: z.number().int().min(1).max(10),
  notes: z.string().max(2000).optional(),
  // Prevent XSS in user-generated content
  custom_alarm_label: z.string()
    .max(100)
    .regex(/^[\w\s\-.,!?]+$/, 'Invalid characters'),
});

export const AffirmationSchema = z.object({
  text: z.string()
    .min(3)
    .max(500)
    .transform((val) => val.trim()),
  category: z.enum([
    'gratitude', 'confidence', 'health',
    'relationships', 'custom'
  ]),
  is_public: z.boolean().default(false),
});

// Validate at Edge Function entry point
export async function handleCreateSleepRecord(req: Request) {
  const body = await req.json();
  const parsed = SleepRecordSchema.safeParse(body);

  if (!parsed.success) {
    return new Response(JSON.stringify({
      error: 'Validation failed',
      details: parsed.error.flatten(),
    }), { status: 400 });
  }

  // Use parsed.data (typed and sanitized)
}
```

**API Versioning:**

Estrategia: URL path versioning para Edge Functions.

```
/v1/sleep-records  -> current
/v2/sleep-records  -> next version (when breaking changes needed)
```

- Mantener v1 funcional minimo 6 meses tras lanzar v2
- Deprecation header: `Sunset: Sat, 01 Jan 2028 00:00:00 GMT`
- Client-side: version check en app startup, forzar update si version API no soportada

---

## 2. CI/CD PIPELINE

### 2.1 GitHub Actions Workflow Completo

```yaml
# .github/workflows/pr-check.yml
name: PR Checks

on:
  pull_request:
    branches: [main, develop]

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    name: Lint + TypeCheck + Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v4
        with:
          version: 9

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'

      - run: pnpm install --frozen-lockfile

      # Turborepo cached pipeline
      - run: pnpm turbo lint typecheck test --cache-dir=.turbo

      # Build validation (ensures app compiles)
      - run: pnpm turbo build --filter=@app/mobile

  build-validation:
    name: EAS Build Validation
    runs-on: ubuntu-latest
    needs: quality
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      # Fingerprint check - only build if native changed
      - run: npx expo-doctor
      - run: eas build:inspect --platform all --output /dev/null
```

```yaml
# .github/workflows/main-build.yml
name: Main Branch Build

on:
  push:
    branches: [main]

jobs:
  test-full:
    name: Full Test Suite
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo test:coverage --cache-dir=.turbo

      # Upload coverage
      - uses: codecov/codecov-action@v4
        with:
          token: ${{ secrets.CODECOV_TOKEN }}
          files: ./apps/mobile/coverage/lcov.info

  eas-preview:
    name: EAS Preview Build
    needs: test-full
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      - run: eas build --profile preview --platform all --non-interactive
```

```yaml
# .github/workflows/release.yml
name: Production Release

on:
  push:
    tags: ['v*']

jobs:
  production-build:
    name: Production Build + Submit
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      # Build for both platforms
      - name: Build iOS
        run: eas build --profile production --platform ios --non-interactive --auto-submit

      - name: Build Android
        run: eas build --profile production --platform android --non-interactive --auto-submit

      # Sentry release
      - name: Create Sentry Release
        uses: getsentry/action-release@v3
        env:
          SENTRY_AUTH_TOKEN: ${{ secrets.SENTRY_AUTH_TOKEN }}
          SENTRY_ORG: ${{ secrets.SENTRY_ORG }}
          SENTRY_PROJECT: wellness-app
        with:
          environment: production
          version: ${{ github.ref_name }}

  ota-staging:
    name: OTA Update (Staged Rollout)
    needs: production-build
    if: ${{ !contains(github.ref_name, 'native') }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      - run: eas update --channel production --message "${{ github.ref_name }}"
```

### 2.2 EAS Build Profiles

```jsonc
// eas.json
{
  "cli": {
    "version": ">= 15.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "base": {
      "node": "22.0.0",
      "env": {
        "APP_VARIANT": "production"
      },
      "cache": {
        "paths": [
          "node_modules/.cache/turbo"
        ]
      }
    },
    "development": {
      "extends": "base",
      "developmentClient": true,
      "distribution": "internal",
      "env": {
        "APP_VARIANT": "development"
      },
      "ios": {
        "simulator": false,
        "resourceClass": "m-medium"
      },
      "android": {
        "buildType": "apk",
        "gradleCommand": ":app:assembleDebug"
      }
    },
    "development-simulator": {
      "extends": "development",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "extends": "base",
      "distribution": "internal",
      "env": {
        "APP_VARIANT": "preview"
      },
      "channel": "preview",
      "android": {
        "buildType": "apk"
      },
      "ios": {
        "resourceClass": "m-medium"
      }
    },
    "production": {
      "extends": "base",
      "autoIncrement": true,
      "channel": "production",
      "env": {
        "APP_VARIANT": "production"
      },
      "android": {
        "buildType": "app-bundle"
      },
      "ios": {
        "resourceClass": "m-medium"
      }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "internal",
        "releaseStatus": "draft"
      },
      "ios": {
        "appleId": "your@email.com",
        "ascAppId": "123456789",
        "appleTeamId": "TEAM_ID"
      }
    }
  }
}
```

**Secrets management:**

```
# EAS Secrets (managed via CLI)
eas secret:create --name SENTRY_AUTH_TOKEN --value xxx --scope project
eas secret:create --name SUPABASE_URL --value xxx --scope project
eas secret:create --name SUPABASE_ANON_KEY --value xxx --scope project
eas secret:create --name REVENUECAT_API_KEY_IOS --value xxx --scope project
eas secret:create --name REVENUECAT_API_KEY_ANDROID --value xxx --scope project

# GitHub Secrets (for Actions)
# EXPO_TOKEN - EAS authentication
# CODECOV_TOKEN - coverage reporting
# SENTRY_AUTH_TOKEN - source maps + releases
# GOOGLE_SERVICE_ACCOUNT_KEY - Play Store submission (base64)
```

### 2.3 Code Quality Pipeline

**Decision: Biome en lugar de ESLint + Prettier**

Razon: Biome es ~100x mas rapido, una sola herramienta, config unificada.

```jsonc
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/2.0/schema.json",
  "organizeImports": {
    "enabled": true
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "correctness": {
        "noUnusedVariables": "error",
        "noUnusedImports": "error",
        "useExhaustiveDependencies": "warn"
      },
      "suspicious": {
        "noExplicitAny": "error"
      },
      "style": {
        "useConst": "error",
        "noNonNullAssertion": "warn"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "trailingCommas": "all",
      "semicolons": "always"
    }
  }
}
```

**Husky + lint-staged:**

```jsonc
// package.json (root)
{
  "scripts": {
    "prepare": "husky"
  },
  "lint-staged": {
    "*.{ts,tsx,js,jsx}": [
      "biome check --write --no-errors-on-unmatched"
    ],
    "*.{json,md}": [
      "biome format --write --no-errors-on-unmatched"
    ]
  }
}
```

```bash
# .husky/pre-commit
pnpm lint-staged

# .husky/commit-msg
pnpm commitlint --edit $1
```

**Commitlint config:**

```javascript
// commitlint.config.js
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', [
      'feat', 'fix', 'docs', 'style', 'refactor',
      'perf', 'test', 'build', 'ci', 'chore', 'revert',
    ]],
    'scope-enum': [1, 'always', [
      'alarm', 'affirmations', 'journal', 'sleep',
      'auth', 'ui', 'api', 'ci', 'deps',
    ]],
    'subject-max-length': [2, 'always', 72],
  },
};
```

**TypeScript strict config:**

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": true,
    "forceConsistentCasingInFileNames": true,
    "verbatimModuleSyntax": true,
    "moduleResolution": "bundler",
    "module": "ESNext",
    "target": "ESNext",
    "jsx": "react-jsx",
    "skipLibCheck": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### 2.4 Testing in CI

**Jest config optimizado:**

```javascript
// jest.config.js
/** @type {import('jest').Config} */
export default {
  preset: 'jest-expo',
  setupFilesAfterSetup: ['./jest.setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{ts,tsx}',
    '!src/**/index.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 80,
      statements: 80,
    },
  },
  // Parallel execution
  maxWorkers: '50%',
};
```

**Maestro E2E en CI (via Maestro Cloud):**

```yaml
# .github/workflows/e2e.yml
name: E2E Tests

on:
  push:
    branches: [main]

jobs:
  maestro-e2e:
    name: Maestro E2E
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      # Build APK for testing
      - run: eas build --profile preview --platform android --non-interactive --wait

      # Run Maestro tests via Maestro Cloud
      - uses: mobile-dev-inc/action-maestro-cloud@v1
        with:
          api-key: ${{ secrets.MAESTRO_CLOUD_API_KEY }}
          app-file: ./build-output.apk
          workspace: .maestro/
```

```yaml
# .maestro/onboarding-flow.yaml
appId: com.wellness.app
---
- launchApp
- assertVisible: "Welcome"
- tapOn: "Continue with Google"
# ... test complete onboarding flow

- tapOn: "Set your first alarm"
- inputText:
    id: "alarm-time"
    text: "07:00"
- tapOn: "Save"
- assertVisible: "Alarm set for 7:00 AM"
```

**Visual Regression (opcional, fase 2):**

Herramienta recomendada: `react-native-owl` o Chromatic (si se usa Storybook).
Alternativa lightweight: screenshots en Maestro + comparacion manual en PR.

### 2.5 Deployment Strategy

**OTA Updates (EAS Update):**

```
┌─────────────────────────────────────────────┐
│           Update Strategy                    │
├─────────────────────────────────────────────┤
│                                             │
│  JS-only change ──► EAS Update (OTA)        │
│  Native change  ──► EAS Build + Store       │
│                                             │
│  Channels:                                  │
│    production ──► 100% users                │
│    preview    ──► internal testers          │
│    staging    ──► QA team                   │
│                                             │
│  Runtime Version Policy:                    │
│    "runtimeVersion": {                      │
│      "policy": "fingerprint"               │
│    }                                        │
│    (auto-detect native changes)             │
└─────────────────────────────────────────────┘
```

Rollout strategy:
1. Deploy OTA a canal `staging` -> test interno 24h
2. Promote a `production` -> monitoring 1h
3. Si errores en Sentry spike -> republish version anterior

Rollback:
```bash
# Republish previous stable update
eas update --channel production --message "rollback: revert v2.1.1"
# This publishes a new update pointing to the previous bundle
```

**Staged rollouts (Store):**

```jsonc
// eas.json submit profile
{
  "submit": {
    "production": {
      "android": {
        "track": "production",
        "rollout": 0.1  // Start at 10%
      }
    }
  }
}
```

Google Play: 1% -> 5% -> 10% -> 50% -> 100% (manual promotion)
App Store: phased release (automatic over 7 days, pausable)

**Feature Flags (PostHog):**

```typescript
import PostHog from 'posthog-react-native';

// Initialize
const posthog = new PostHog('phc_xxxx', {
  host: 'https://eu.posthog.com', // EU hosting for GDPR
  enableSessionReplay: false, // Disable for wellness privacy
});

// Check flag
const showNewPaywall = posthog.isFeatureEnabled('new-paywall-design');
const paywallVariant = posthog.getFeatureFlagPayload('paywall-ab-test');

// Gradual rollout pattern
if (posthog.isFeatureEnabled('sleep-sounds-v2')) {
  // Show new sleep sounds UI
} else {
  // Show current UI
}
```

**Huawei AppGallery submission:**

No hay automatizacion oficial via EAS. Proceso:
1. Build APK/AAB con EAS Build (profile `production`)
2. Manual upload a AppGallery Connect
3. O usar fastlane con plugin `huawei_appgallery_connect`

```ruby
# Fastlane plugin (si se automatiza)
lane :huawei do
  huawei_appgallery_connect(
    client_id: ENV['HUAWEI_CLIENT_ID'],
    client_secret: ENV['HUAWEI_CLIENT_SECRET'],
    app_id: ENV['HUAWEI_APP_ID'],
    apk_path: './build/app.apk',
    submit_for_review: true,
  )
end
```

**F-Droid:**

Para publicar versiones FOSS:
1. Repositorio debe ser open-source o tener builds reproducibles
2. Usar metadata format de F-Droid
3. No incluir trackers propietarios (Sentry, PostHog) en build F-Droid
4. Build flavor separado sin servicios propietarios

Recomendacion: considerar F-Droid solo si hay version community/free.

---

## 3. MONITORING AND INCIDENT RESPONSE

### 3.1 Error Tracking (Sentry)

**Configuracion completa:**

```typescript
// sentry.config.ts
import * as Sentry from '@sentry/react-native';
import { mobileReplayIntegration } from '@sentry/react-native';

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,

  // Performance
  tracesSampleRate: __DEV__ ? 1.0 : 0.2,
  profilesSampleRate: 0.1,

  // Session Replay - PRIVACY CRITICAL for wellness app
  replaysOnErrorSampleRate: 0.1,
  replaysSessionSampleRate: 0, // OFF by default - wellness data is sensitive
  integrations: [
    mobileReplayIntegration({
      maskAllText: true,      // MUST mask - journal entries, affirmations
      maskAllImages: true,    // Mask user photos
      maskAllVectors: false,
    }),
  ],

  // Release tracking
  release: `com.wellness.app@${process.env.APP_VERSION}`,
  dist: process.env.BUILD_NUMBER,
  environment: process.env.APP_VARIANT,

  // PII scrubbing
  sendDefaultPii: false, // Do NOT send PII for wellness app
  beforeSend(event) {
    // Strip any health data from error reports
    if (event.extra) {
      delete event.extra.sleepData;
      delete event.extra.journalContent;
      delete event.extra.affirmationText;
    }
    return event;
  },

  // Logs
  enableLogs: true,
});

export default Sentry.wrap(App);
```

**Source maps upload en EAS Build:**

```bash
# Automatic: set SENTRY_AUTH_TOKEN in EAS Secrets
eas secret:create --name SENTRY_AUTH_TOKEN --value sntrys_xxx

# Sentry wizard configures everything automatically:
# - Metro plugin for source maps
# - Gradle plugin for Android
# - Xcode build phase for iOS
```

Para EAS Update (OTA), source maps se suben manualmente:
```bash
npx sentry-expo-upload-sourcemaps dist
```

**Custom Error Boundary:**

```typescript
import * as Sentry from '@sentry/react-native';

// Sentry.wrap() already provides error boundary
// For custom UI on crash:
class WellnessErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    Sentry.captureException(error, {
      extra: { componentStack: errorInfo.componentStack },
      tags: { boundary: 'wellness-main' },
    });
  }

  render() {
    if (this.state.hasError) {
      return <CrashFallbackScreen onRetry={() => this.setState({ hasError: false })} />;
    }
    return this.props.children;
  }
}
```

### 3.2 Analytics (PostHog)

**Event tracking strategy para wellness app:**

```typescript
// analytics/events.ts
export const EVENTS = {
  // Onboarding funnel
  ONBOARDING_STARTED: 'onboarding_started',
  ONBOARDING_STEP: 'onboarding_step',  // properties: { step: number, name: string }
  ONBOARDING_COMPLETED: 'onboarding_completed',

  // Core features
  ALARM_SET: 'alarm_set',              // { time, days, sound }
  ALARM_TRIGGERED: 'alarm_triggered',
  ALARM_DISMISSED: 'alarm_dismissed',  // { method: 'button'|'shake'|'puzzle' }
  ALARM_SNOOZED: 'alarm_snoozed',

  AFFIRMATION_VIEWED: 'affirmation_viewed',  // { category }
  AFFIRMATION_SAVED: 'affirmation_saved',
  AFFIRMATION_CUSTOM_CREATED: 'affirmation_custom_created',

  JOURNAL_ENTRY_STARTED: 'journal_entry_started',
  JOURNAL_ENTRY_SAVED: 'journal_entry_saved',  // { word_count, mood_score }
  // NEVER log journal CONTENT to analytics

  SLEEP_RECORDING_STARTED: 'sleep_recording_started',
  SLEEP_RECORDING_COMPLETED: 'sleep_recording_completed',  // { duration_hours }

  // Monetization funnel
  PAYWALL_VIEWED: 'paywall_viewed',    // { source, variant }
  PAYWALL_DISMISSED: 'paywall_dismissed',
  SUBSCRIPTION_STARTED: 'subscription_started',  // { plan, trial }
  SUBSCRIPTION_RENEWED: 'subscription_renewed',
  SUBSCRIPTION_CANCELLED: 'subscription_cancelled',
} as const;
```

**Funnels clave:**

1. Onboarding -> First Alarm -> First Journal -> Day 7 Retention
2. Paywall View -> Trial Start -> Trial End -> Paid Conversion
3. Feature Discovery: Alarm -> Affirmations -> Journal -> Sleep Recording

**Privacy-compliant setup:**

```typescript
import PostHog from 'posthog-react-native';

const posthog = new PostHog('phc_xxxx', {
  host: 'https://eu.i.posthog.com',  // EU datacenter (GDPR)

  // Privacy settings
  optOut: false, // Respect user consent
  sendFeatureFlagEvent: true,
  preloadFeatureFlags: true,

  // NO autocapture of screen content
  autocapture: {
    captureScreens: true,   // Screen names only, not content
    captureTouches: false,   // Do NOT capture touches for wellness
    captureLifecycleEvents: true,
  },
});

// Consent gate
async function initAnalytics(userConsented: boolean) {
  if (!userConsented) {
    posthog.optOut();
    return;
  }
  posthog.optIn();
}
```

### 3.3 Performance Monitoring

Metrica | Herramienta | Threshold
--------|-------------|----------
App startup (cold) | Sentry Performance | < 2s
App startup (warm) | Sentry Performance | < 500ms
Frame rate (animations) | React Native Performance Monitor | > 55 FPS
JS thread | Sentry Performance | < 16ms per frame
Time to Interactive | Sentry Performance | < 3s
API latency (p95) | Sentry + Supabase Dashboard | < 500ms
Alarm trigger accuracy | Custom telemetry | +/- 5 seconds
Battery per hour (recording) | Custom measurement | < 5%

**Monitoring de base de datos:**

```sql
-- Slow query log (enable in Supabase Dashboard)
-- Database > Configuration > postgres.conf
-- log_min_duration_statement = 1000  (log queries > 1s)

-- Key indexes to monitor
SELECT
  schemaname,
  relname,
  seq_scan,
  idx_scan,
  n_tup_ins,
  n_tup_upd
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY seq_scan DESC;
```

### 3.4 Alerting

**Fase 1 (lanzamiento):**

Canal | Herramienta | Triggers
------|-------------|--------
Email | Sentry Alerts | Error spike >10x normal, new error type
Slack/Discord | Sentry + Supabase | Critical errors, DB connection issues
Dashboard | Supabase Observability | API latency, connection count

**Fase 2 (crecimiento):**

Agregar Better Uptime o Checkly para:
- Supabase API health check cada 5 min
- Edge Function availability
- CDN response time

**Fase 3 (escala):**

PagerDuty/Opsgenie cuando haya equipo on-call:
- P1: App down, auth broken, data loss
- P2: Feature degraded, high error rate
- P3: Performance degradation, non-critical bugs

---

## 4. STORE COMPLIANCE

### 4.1 Google Play Store

**Target API Level:**

A partir de agosto 2026 (proyeccion):
- Nuevas apps: API 35 (Android 15) minimo
- Updates: API 34+ minimo
- Extension disponible hasta noviembre

**Foreground Service Declarations (Android 14+):**

```xml
<!-- AndroidManifest.xml -->
<manifest>
  <!-- Required permissions -->
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
  <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

  <application>
    <!-- Alarm sound playback service -->
    <service
      android:name=".AlarmPlaybackService"
      android:foregroundServiceType="mediaPlayback"
      android:exported="false" />

    <!-- Sleep recording service -->
    <service
      android:name=".SleepRecordingService"
      android:foregroundServiceType="microphone"
      android:exported="false" />
  </application>
</manifest>
```

**Permission Justifications (Play Console):**

Permiso | Justificacion para Review
--------|---------------------------
`RECORD_AUDIO` | "Sleep recording: analyze snoring and sleep talking patterns to improve sleep quality reports for the user"
`USE_EXACT_ALARM` | "Core alarm clock functionality: user sets precise wake-up times that must trigger at exact moments"
`FOREGROUND_SERVICE_MICROPHONE` | "Background sleep recording while user sleeps with screen off, user explicitly starts recording"
`POST_NOTIFICATIONS` | "Alarm notifications, sleep reminders, and motivational affirmation delivery"

**Data Safety Section:**

Categoria | Datos | Proposito | Compartido
----------|-------|-----------|----------
Health & fitness | Sleep data, exercise | App functionality | No
Personal info | Name, email | Account management | No
App activity | In-app actions | Analytics | PostHog (EU)
Audio | Sleep recordings | App functionality | No (processed on-device)
Device info | Crash logs | Error tracking | Sentry

**In-app Review:**

```typescript
import * as StoreReview from 'expo-store-review';

// Trigger after positive moments:
// - 7th day streak
// - After viewing sleep improvement chart
// - After saving 10th journal entry
async function maybeRequestReview() {
  const canReview = await StoreReview.isAvailableAsync();
  if (canReview) {
    await StoreReview.requestReview();
  }
}

// Limit: iOS shows max 3x per 365 days
// Android: respects Play Store quotas
```

### 4.2 Apple App Store

**Health App Extra Scrutiny:**

Apps que mencionan "health", "sleep", "wellness" reciben revision mas rigurosa:
1. NO hacer claims medicos ("cura insomnio", "diagnostica apnea")
2. SI decir: "helps track sleep patterns", "supports healthy habits"
3. Incluir disclaimer: "Not a medical device. Consult your doctor."
4. Si HealthKit esta habilitado: expect review de 3-7 dias (vs 1-2 normal)

**Background Audio Recording justification:**

En el submission, declarar:
- UIBackgroundModes: `audio` (para alarma + grabacion de sueno)
- Explicar: "Audio recording is user-initiated for sleep analysis. App records ambient sound while user sleeps to detect snoring patterns. Recording stops automatically at alarm time."
- NO usar background audio para tracking silencioso

**Subscription Requirements (StoreKit 2):**

Antes de pedir suscripcion, mostrar claramente:
1. Que incluye la suscripcion
2. Periodo de prueba y duracion
3. Precio y frecuencia de renovacion
4. Como cancelar
5. Que pasa al terminar trial (que features se pierden)

**App Tracking Transparency:**

```typescript
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';

// Required BEFORE any tracking (PostHog, etc.)
async function requestTracking() {
  const { status } = await requestTrackingPermissionsAsync();

  if (status === 'granted') {
    posthog.optIn();
  } else {
    // Must still work without tracking
    posthog.optOut();
    // Use privacy-friendly analytics only
  }
}
```

PostHog en modo EU con cookieless tracking puede funcionar sin ATT, pero es mas seguro pedir permiso igualmente.

**Privacy Nutrition Labels:**

Declarar en App Store Connect:
- Data Used to Track You: NONE (si PostHog EU + no third-party ads)
- Data Linked to You: Name, Email, Health & Fitness, Sleep data
- Data Not Linked to You: Crash data, Performance data, Usage data (si anonimizado)

**Minimum iOS Version: 16.0**

Razones:
- Expo SDK 52+ soporta iOS 16+
- HealthKit moderno (HKWorkoutActivity, etc.)
- SwiftUI charts (si se usa via native modules)
- 95%+ de iPhones activos en iOS 16+

### 4.3 Huawei AppGallery

**HMS Core vs GMS:**

Feature | GMS (Google) | HMS (Huawei)
--------|-------------|-------------
Push | FCM | Push Kit
IAP | Play Billing | IAP Kit
Auth | Google Sign-In | Account Kit
Health | Health Connect | Health Kit
Analytics | Firebase | Analytics Kit

**Estrategia: HMS wrapper**

Usar abstracciones para que la app funcione con ambos:

```typescript
// services/push.ts
import { Platform } from 'react-native';

export async function registerForPush(): Promise<string> {
  if (Platform.OS === 'android') {
    const isHMS = await checkHMSAvailability();
    if (isHMS) {
      return await registerHMSPush();
    }
  }
  return await registerFCMPush();
}
```

**Submission:**

1. Crear cuenta Huawei Developer (25 USD one-time)
2. Subir APK/AAB manualmente o via API
3. Review: 3-5 dias laborales
4. Diferencia clave: Huawei permite hotfixes sin re-review (similar a OTA)
5. Necesita certificado de firma Huawei aparte

---

## 5. MONETIZATION INFRASTRUCTURE

### 5.1 RevenueCat Setup

**Arquitectura:**

```
┌─────────────────────────────────────────────┐
│           Subscription Architecture          │
├─────────────────────────────────────────────┤
│                                             │
│  iOS ──► StoreKit 2 ──┐                    │
│                        ├──► RevenueCat ──┐  │
│  Android ──► Play ─────┘    Dashboard    │  │
│              Billing                     │  │
│                        ┌──► Webhooks ────┘  │
│  Huawei ──► IAP Kit ──┘    to Supabase     │
│                                             │
│  Web ──► Stripe ──► RevenueCat Web Billing  │
│                                             │
│  Cross-platform entitlement sync via        │
│  RevenueCat appUserID                       │
└─────────────────────────────────────────────┘
```

**Instalacion:**

```bash
pnpm add react-native-purchases
# iOS: deployment target 13.4+
# Android: API 23+, launchMode=standard|singleTop
```

```xml
<!-- AndroidManifest.xml -->
<uses-permission android:name="com.android.vending.BILLING" />

<!-- CRITICAL: set launchMode to prevent purchase cancellation -->
<activity
  android:name=".MainActivity"
  android:launchMode="singleTop">
</activity>
```

**Inicializacion:**

```typescript
import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { Platform } from 'react-native';

async function initRevenueCat(userId?: string) {
  Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.ERROR);

  const apiKey = Platform.select({
    ios: process.env.EXPO_PUBLIC_RC_IOS_KEY,
    android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY,
  });

  await Purchases.configure({
    apiKey: apiKey!,
    appUserID: userId ?? null, // null = anonymous, link later
  });
}

// After Supabase auth, identify user:
async function identifyUser(supabaseUserId: string) {
  await Purchases.logIn(supabaseUserId);
}
```

**Offerings & Entitlements:**

```
RevenueCat Dashboard Config:
├── Entitlements
│   └── "premium"
│       ├── Monthly ($4.99/mo)
│       ├── Annual ($29.99/yr) -- 50% discount
│       └── Lifetime ($79.99)
│
├── Offerings
│   ├── "default" (standard paywall)
│   │   └── Packages: monthly, annual
│   ├── "discount" (retention paywall)
│   │   └── Packages: annual at 60% off
│   └── "ab_test_v2" (A/B test variant)
│       └── Packages: monthly, annual, lifetime
│
└── Experiments
    └── "paywall_redesign"
        ├── Control: "default" offering
        └── Variant: "ab_test_v2" offering
```

**Webhook integration con Supabase:**

```typescript
// supabase/functions/revenuecat-webhook/index.ts
import { createClient } from '@supabase/supabase-js';

Deno.serve(async (req) => {
  // Verify webhook signature
  const authHeader = req.headers.get('Authorization');
  if (authHeader !== `Bearer ${Deno.env.get('RC_WEBHOOK_SECRET')}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const event = await req.json();
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { app_user_id, type } = event;

  switch (type) {
    case 'INITIAL_PURCHASE':
    case 'RENEWAL':
      await supabase
        .from('user_subscriptions')
        .upsert({
          user_id: app_user_id,
          is_premium: true,
          plan: event.product_id,
          expires_at: event.expiration_at_ms
            ? new Date(event.expiration_at_ms).toISOString()
            : null,
          updated_at: new Date().toISOString(),
        });
      break;

    case 'CANCELLATION':
    case 'EXPIRATION':
      await supabase
        .from('user_subscriptions')
        .update({
          is_premium: false,
          cancelled_at: new Date().toISOString(),
        })
        .eq('user_id', app_user_id);
      break;
  }

  return new Response('OK', { status: 200 });
});
```

RevenueCat retry logic: 5 intentos a 5, 10, 20, 40, 80 min.

**Checking entitlements client-side:**

```typescript
import Purchases from 'react-native-purchases';

async function isPremium(): Promise<boolean> {
  const customerInfo = await Purchases.getCustomerInfo();
  return customerInfo.entitlements.active['premium'] !== undefined;
}

// Listen for changes (cross-device sync)
Purchases.addCustomerInfoUpdateListener((info) => {
  const isPremium = info.entitlements.active['premium'] !== undefined;
  // Update local state/store
});
```

### 5.2 Paywall Strategy

**RevenueCat Paywalls (remote config):**

- Templates pre-hechos, configurables desde dashboard
- A/B test con Experiments (hasta 4 variantes)
- Sin deploy para cambiar paywall
- Soporte iOS 15+, Android 7.0+

```typescript
import RevenueCatUI from 'react-native-purchases-ui';

// Present paywall
function PaywallScreen() {
  return (
    <RevenueCatUI.Paywall
      offering="default"
      onPurchaseCompleted={() => navigation.goBack()}
      onRestoreCompleted={() => navigation.goBack()}
    />
  );
}
```

**Cuando mostrar paywall:**

Trigger | Momento | Conversion esperada
--------|---------|--------------------
Post-value | Despues de 3 dias usando alarma gratis | Alta (ya vio valor)
Feature gate | Al intentar grabar sueno (premium) | Media
Limit reached | 5 journal entries gratis alcanzadas | Media-Alta
Streak milestone | 7 dias consecutivos | Alta (comprometido)
NUNCA | En onboarding, antes de usar la app | Muy baja

**Trial strategy recomendada:**

- 7-day free trial para plan anual
- Sin trial para mensual (precio bajo)
- Mostrar countdown "3 days left in trial" para urgencia
- Grace period: 16 dias (default Apple), 7 dias (Google)

**Pricing:**

Mercado | Monthly | Annual | Ahorro mostrado
--------|---------|--------|----------------
USA/EU | $4.99 | $29.99 | "Save 50%"
LATAM | $2.99 | $17.99 | "Save 50%"
India/SEA | $1.99 | $9.99 | "Save 58%"

Usar RevenueCat price testing por mercado.

### 5.3 Web Subscriptions (Stripe)

Para usuarios que quieren evitar el 30% de las stores:

- RevenueCat Web Billing (usa Stripe internamente)
- Mismo appUserID -> entitlements sincronizados
- Ofrecer 10-20% descuento en web vs store
- CUIDADO: Apple prohibe dirigir usuarios a web para pagar dentro de la app (excepto USA post-ruling)

---

## 6. BACKEND PRODUCTION HARDENING

### 6.1 Supabase Production Checklist

**Connection Pooling:**

```
Supabase Connection Architecture:
├── Supavisor (default pooler)
│   ├── Transaction mode (default)
│   ├── Session mode (persistent connections)
│   └── Recommended for: mobile apps, edge functions
│
├── PgBouncer (dedicated pooler, paid plans)
│   ├── Transaction mode ONLY
│   ├── Co-located with DB
│   └── Best latency, more compute
│
└── Direct connection
    ├── For migrations, admin tasks
    └── NOT for app connections
```

Config recomendada para mobile app:
- Usar Supavisor en transaction mode (default)
- Pool size: 15 (starter), 30 (pro), ajustar segun metricas
- Disable prepared statements (incompatible con transaction mode)
- Desde la app: usar supabase-js que maneja conexiones automaticamente

**Database Indexes:**

```sql
-- User data access patterns
CREATE INDEX idx_sleep_records_user_date
  ON sleep_records(user_id, date DESC);

CREATE INDEX idx_journal_entries_user_date
  ON journal_entries(user_id, created_at DESC);

CREATE INDEX idx_affirmations_category
  ON affirmations(category)
  WHERE is_public = true;

CREATE INDEX idx_affirmations_user
  ON affirmations(user_id)
  WHERE is_public = false;

-- Subscription lookup
CREATE INDEX idx_subscriptions_user
  ON user_subscriptions(user_id);

-- Alarm scheduling
CREATE INDEX idx_alarms_user_active
  ON alarms(user_id)
  WHERE is_active = true;

-- Consent records for GDPR
CREATE INDEX idx_consents_user
  ON consent_records(user_id, consent_type);
```

**Backup Strategy:**

Plan | Backup | Retencion | PITR
-----|--------|-----------|-----
Free | Daily automatic | N/A | No
Pro | Daily automatic | 7 dias | Add-on ($)
Team | Daily automatic | 14 dias | Add-on ($)
Enterprise | Daily automatic | 30 dias | Incluido

Recomendacion: Plan Pro + PITR add-on.
PITR RPO: 2 minutos (WAL files cada 2 min o por tamano).
Cuando PITR activo, daily backups se desactivan (PITR es mas granular).

**CRITICO**: Al borrar proyecto, backups se borran permanentemente. Export manual periodico como seguro adicional.

```bash
# Manual backup via CLI (complementary)
supabase db dump --linked > backup-$(date +%Y%m%d).sql
```

**Edge Functions Best Practices:**

```typescript
// supabase/functions/_shared/supabase-client.ts
import { createClient } from '@supabase/supabase-js';

// Reuse client across invocations (reduces cold start)
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

export { supabaseAdmin };

// Cold start optimization:
// 1. Minimize imports - only import what you need
// 2. Lazy-load heavy dependencies
// 3. Keep function code < 10MB
// 4. Use shared modules for common logic
// 5. Avoid global await (blocks cold start)
```

JWT verification en Edge Functions:
```typescript
// ALWAYS verify JWT unless function is truly public
Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response('Missing auth', { status: 401 });
  }

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(
    authHeader.replace('Bearer ', '')
  );

  if (error || !user) {
    return new Response('Invalid token', { status: 401 });
  }

  // user is verified, proceed
});
```

### 6.2 Storage (Audio + Media)

**Buckets:**

```sql
-- Sleep recordings (private, user-scoped)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'sleep-recordings',
  'sleep-recordings',
  false,
  52428800,  -- 50MB max per file
  ARRAY['audio/wav', 'audio/mp4', 'audio/aac']
);

-- Media content (public, CDN-cached)
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true);
-- For: meditation sounds, lullabies, affirmation backgrounds
```

**Storage RLS:**

```sql
-- Users can only access their own recordings
CREATE POLICY "users_own_recordings" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'sleep-recordings'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'sleep-recordings'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- Public media readable by all
CREATE POLICY "public_media" ON storage.objects
  FOR SELECT TO authenticated, anon
  USING (bucket_id = 'media');
```

**File naming convention:**

```
sleep-recordings/{user_id}/{date}/{timestamp}.aac
media/sounds/{category}/{filename}.mp3
media/images/affirmations/{category}/{filename}.webp
```

**CDN & Media Delivery:**

- Supabase Storage incluye CDN (285+ ciudades)
- Para media pesado (meditaciones, sonidos): considerar Cloudflare R2
- R2 ventajas: 0 egress fees, S3-compatible, Workers para transformaciones
- Supabase Storage ventaja: integrado con RLS, un solo proveedor

Recomendacion fase 1: Supabase Storage para todo.
Fase 2 (si costos de bandwidth suben): migrar media publico a R2.

**Image optimization:**

Supabase Storage soporta transformaciones on-the-fly:
```typescript
const { data } = supabase.storage
  .from('media')
  .getPublicUrl('images/affirmation-bg.jpg', {
    transform: {
      width: 400,
      height: 400,
      quality: 80,
      format: 'webp',
    },
  });
```

### 6.3 Database Scaling

**Partitioning (cuando sea necesario):**

```sql
-- Only implement when sleep_records > 10M rows
-- or queries slow down measurably

CREATE TABLE sleep_records (
  id BIGINT GENERATED ALWAYS AS IDENTITY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  date DATE NOT NULL,
  bedtime TIMESTAMPTZ NOT NULL,
  wake_time TIMESTAMPTZ NOT NULL,
  quality_score INTEGER,
  notes_encrypted TEXT,
  PRIMARY KEY (date, id)  -- partition key must be in PK
) PARTITION BY RANGE (date);

-- Create partitions by quarter
CREATE TABLE sleep_records_2026_q1
  PARTITION OF sleep_records
  FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');

CREATE TABLE sleep_records_2026_q2
  PARTITION OF sleep_records
  FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
```

**NO particionar prematuramente**. Regla: esperar a tener problemas reales de rendimiento.

**Archival strategy:**

```sql
-- Move old recordings metadata to archive after 1 year
-- (Audio files: delete from storage after user-configured retention)

CREATE TABLE sleep_records_archive (LIKE sleep_records INCLUDING ALL);

-- Quarterly job via pg_cron
SELECT cron.schedule(
  'archive-old-sleep-records',
  '0 3 1 */3 *',  -- quarterly at 3am
  $$
    WITH moved AS (
      DELETE FROM sleep_records
      WHERE date < NOW() - INTERVAL '1 year'
      RETURNING *
    )
    INSERT INTO sleep_records_archive SELECT * FROM moved;
  $$
);
```

**Read Replicas:**

Cuando agregarlas:
- > 1000 concurrent connections
- Queries de analytics impactando performance
- Dashboard admin separado del app

Supabase Pro: disponible como add-on.
Para wellness app de un solo dev: no necesario hasta >100K MAU.

---

## 7. DISASTER RECOVERY AND DATA PORTABILITY

### 7.1 Backup Strategy Completa

```
┌─────────────────────────────────────────────┐
│            Backup Architecture               │
├─────────────────────────────────────────────┤
│                                             │
│  Layer 1: Supabase Automatic                │
│  ├── Daily snapshots (7-30 day retention)   │
│  └── PITR (2-min RPO) [Pro+]               │
│                                             │
│  Layer 2: Manual CLI Export                  │
│  ├── Weekly: supabase db dump               │
│  ├── Store in: Cloudflare R2 / S3           │
│  └── Encrypt before upload                  │
│                                             │
│  Layer 3: Pre-Migration                     │
│  ├── Always dump before schema changes      │
│  └── Test migrations on branch DB first     │
│                                             │
│  Layer 4: Client-side (offline)             │
│  ├── SQLite local DB = user's data cache    │
│  └── Can reconstruct from local if needed   │
└─────────────────────────────────────────────┘
```

### 7.2 User Data Export (GDPR)

```typescript
// supabase/functions/export-user-data/index.ts
Deno.serve(async (req) => {
  const { data: { user } } = await supabase.auth.getUser(
    req.headers.get('Authorization')!.replace('Bearer ', '')
  );

  if (!user) return new Response('Unauthorized', { status: 401 });

  // Gather all user data
  const [
    { data: profile },
    { data: sleepRecords },
    { data: journalEntries },
    { data: affirmations },
    { data: alarms },
    { data: consents },
    { data: subscription },
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', user.id).single(),
    supabase.from('sleep_records').select('*').eq('user_id', user.id),
    supabase.from('journal_entries').select('*').eq('user_id', user.id),
    supabase.from('affirmations').select('*').eq('user_id', user.id),
    supabase.from('alarms').select('*').eq('user_id', user.id),
    supabase.from('consent_records').select('*').eq('user_id', user.id),
    supabase.from('user_subscriptions').select('*').eq('user_id', user.id).single(),
  ]);

  const exportData = {
    exported_at: new Date().toISOString(),
    format_version: '1.0',
    user: {
      id: user.id,
      email: user.email,
      created_at: user.created_at,
    },
    profile,
    sleep_records: sleepRecords,
    journal_entries: journalEntries, // NOTE: encrypted fields remain encrypted
    affirmations,
    alarms,
    consent_history: consents,
    subscription,
  };

  return new Response(JSON.stringify(exportData, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="wellness-data-export.json"',
    },
  });
});
```

### 7.3 Account Deletion (Full Purge)

```typescript
// supabase/functions/delete-account/index.ts
Deno.serve(async (req) => {
  const { data: { user } } = await supabase.auth.getUser(
    req.headers.get('Authorization')!.replace('Bearer ', '')
  );

  if (!user) return new Response('Unauthorized', { status: 401 });

  // 1. Cancel subscription (RevenueCat)
  // Note: can't cancel store subscription programmatically
  // Just remove server entitlement

  // 2. Delete storage files
  const { data: files } = await supabase.storage
    .from('sleep-recordings')
    .list(user.id);

  if (files?.length) {
    await supabase.storage
      .from('sleep-recordings')
      .remove(files.map(f => `${user.id}/${f.name}`));
  }

  // 3. Delete all user data (CASCADE handles most)
  // Tables with ON DELETE CASCADE from auth.users:
  // - profiles, sleep_records, journal_entries,
  //   affirmations, alarms, consent_records, user_subscriptions

  // 4. Delete auth user (triggers CASCADE)
  await supabase.auth.admin.deleteUser(user.id);

  // 5. Log deletion for compliance
  await supabase.from('deletion_audit_log').insert({
    deleted_user_id: user.id,
    deleted_at: new Date().toISOString(),
    // Store NO personal data, just the fact of deletion
  });

  return new Response(JSON.stringify({ success: true }));
});
```

Flujo en la app:
1. Usuario solicita eliminacion
2. Mostrar advertencia clara con lista de datos que se borraran
3. Confirmar con email/password o biometrico
4. Periodo de gracia: 30 dias (puede cancelar)
5. Ejecucion: borrado total e irreversible

### 7.4 Vendor Lock-in Mitigation

**Supabase exit strategy:**

Componente | Portabilidad | Alternativa
-----------|-------------|------------
PostgreSQL | Alta - es Postgres standard | Any Postgres provider (Neon, RDS, DigitalOcean)
Auth | Media - JWT standard, users exportable | Auth0, Clerk, custom
Storage | Alta - S3-compatible API | Any S3 provider, Cloudflare R2
Edge Functions | Baja - Deno runtime specific | Cloudflare Workers, Vercel Edge
Realtime | Media - WebSocket standard | Ably, Pusher, custom
Vault | Baja - Supabase specific | HashiCorp Vault, AWS KMS

Mitigaciones:
- Usar Supabase client minimamente; abstraer detras de repository pattern
- SQL migrations en archivos versionados (no depender de Dashboard)
- Edge Functions: logica de negocio en shared modules (portable)
- Auth: almacenar user data en tabla propia, no depender solo de `auth.users`

### 7.5 Offline Resilience

```
┌─────────────────────────────────────────────┐
│          Offline-First Architecture          │
├─────────────────────────────────────────────┤
│                                             │
│  SQLite (local) = source of truth           │
│       │                                     │
│       ├── Alarms: 100% offline              │
│       ├── Affirmations: cached locally      │
│       ├── Journal: write locally, sync later│
│       ├── Sleep tracking: fully offline     │
│       └── Settings: local-first             │
│                                             │
│  Supabase (remote) = backup + sync          │
│       │                                     │
│       ├── Sync queue with retry             │
│       ├── Conflict resolution: LWW          │
│       │   (Last Writer Wins by timestamp)   │
│       └── Delta sync (only changes)         │
│                                             │
│  Core features MUST work without internet:  │
│  ✓ Set/trigger alarms                       │
│  ✓ View/create affirmations                 │
│  ✓ Write journal entries                    │
│  ✓ Record sleep audio                       │
│  ✓ View sleep history                       │
│                                             │
│  Features that need network:                │
│  ✗ Initial auth (after: offline OK)         │
│  ✗ AI coach responses                       │
│  ✗ Sync to new device                       │
│  ✗ Subscription validation (cached 24h)     │
└─────────────────────────────────────────────┘
```

---

## RESUMEN DE DECISIONES CLAVE

| Decision | Eleccion | Razon |
|----------|----------|-------|
| Auth | Supabase Auth + Apple/Google OAuth | Integrado, gratuito, soporta anonimo |
| Biometrics | expo-local-authentication | Cross-platform, strong security level |
| Secure Storage | expo-secure-store | Keystore/Keychain nativo |
| Field Encryption | Client-side AES-256-GCM | Zero-knowledge para diario |
| Linter | Biome (no ESLint+Prettier) | 100x mas rapido, una herramienta |
| CI/CD | GitHub Actions + EAS Build/Submit | Standard, bien integrado con Expo |
| E2E Tests | Maestro + Maestro Cloud | Mejor DX para mobile, cloud CI |
| Error Tracking | Sentry | Standard industria, Expo integration |
| Analytics | PostHog (EU hosting) | Privacy-first, feature flags incluidos |
| Subscriptions | RevenueCat | Cross-platform, paywalls remotos, A/B |
| OTA Updates | EAS Update | Integrado con EAS Build |
| DB Encryption | Supabase Vault (not pgsodium) | pgsodium deprecated, Vault es reemplazo |
| Backups | PITR (Pro plan) + manual export | 2-min RPO, complemento manual |
| CDN | Supabase Storage (fase 1) -> R2 (fase 2) | Simple primero, escalar despues |
| Partitioning | PostgreSQL range (solo si necesario) | No prematuramente |

---

## CRONOGRAMA DE IMPLEMENTACION

### Fase 1 - MVP (semanas 1-8)
- [ ] Supabase Auth (email + Google + Apple)
- [ ] RLS policies completas
- [ ] CI/CD basico (PR checks + preview builds)
- [ ] Sentry setup
- [ ] Biome + Husky + commitlint
- [ ] Offline-first SQLite
- [ ] Basic sync

### Fase 2 - Beta (semanas 9-14)
- [ ] Biometric auth
- [ ] Field-level encryption (journal)
- [ ] RevenueCat + paywall
- [ ] PostHog analytics
- [ ] Maestro E2E tests
- [ ] EAS Update (OTA)
- [ ] Store submissions (iOS + Android)

### Fase 3 - Production (semanas 15-20)
- [ ] Anonymous auth
- [ ] GDPR compliance (export + delete)
- [ ] Consent management
- [ ] Session replay (Sentry, masked)
- [ ] Alerting pipeline
- [ ] Staged rollouts
- [ ] Feature flags
- [ ] Huawei AppGallery

### Fase 4 - Scale (post-launch)
- [ ] Read replicas (si >100K MAU)
- [ ] Partitioning (si >10M sleep records)
- [ ] Cloudflare R2 (si bandwidth costs high)
- [ ] PagerDuty (si hay equipo on-call)
- [ ] A/B test paywalls
- [ ] Price testing por mercado
