# Bug Detection Report — Amanecer Project (Step 4)

Generated: 2026-04-27
Scope: apps/mobile/, packages/ (excl. node_modules, .expo, test files)

---

## 1. TODO/FIXME/HACK/XXX/TEMP/BROKEN/BUG Comments

**No findings.** Zero TODO/FIXME/HACK/XXX/TEMP/BROKEN/BUG comments found in production code.

---

## 2. console.log / console.warn / console.error / debugger Statements

| Severity | File | Line | Detail |
|----------|------|------|--------|
| MEDIUM | apps/mobile/shared/services/analyticsService.ts | 60 | `console.log` in `trackEvent()` — guarded by `__DEV__` + eslint-disable, but violates project convention "no console.log in committed code" |
| MEDIUM | apps/mobile/shared/services/analyticsService.ts | 69 | `console.log` in `identify()` — same, __DEV__ guarded but convention violation |
| MEDIUM | apps/mobile/shared/services/analyticsService.ts | 78 | `console.log` in `reset()` — same |
| MEDIUM | apps/mobile/shared/services/errorTrackingService.ts | 33 | `console.error` in `captureException()` — __DEV__ guarded with eslint-disable, technically an error-tracking service so acceptable, but still a convention deviation |
| MEDIUM | apps/mobile/shared/services/errorTrackingService.ts | 62 | `console.log` in `captureMessage()` — __DEV__ guarded with eslint-disable |

**No `debugger` statements found.**

Summary: 5 console statements, all __DEV__-guarded with eslint-disable comments. They serve as dev-mode stand-ins for PostHog/Sentry but violate the "no console.log in committed code" convention literally.

---

## 3. Empty Catch Blocks (Swallowed Errors)

### 3a. Empty catch with only a comment (no error handling at all)

| Severity | File | Line | Detail |
|----------|------|------|--------|
| HIGH | apps/mobile/shared/providers/NotificationProvider.tsx | 35 | `catch { // Notifications not available in this environment }` — top-level module init, completely swallows setup failure |
| MEDIUM | apps/mobile/shared/providers/NotificationProvider.tsx | 78 | `catch { // Silent failure — don't crash the app }` — notification foreground listener error swallowed |
| MEDIUM | apps/mobile/shared/providers/NotificationProvider.tsx | 117 | `catch { // Silent failure — navigation error shouldn't crash }` — notification response navigation error swallowed |
| MEDIUM | apps/mobile/shared/providers/NotificationProvider.tsx | 121 | `catch { // Notifications not configured — skip silently in development }` — entire listener setup failure swallowed |
| HIGH | apps/mobile/shared/services/notificationService.ts | 115 | `catch { return false; }` — permission check failure silently returns false |
| HIGH | apps/mobile/shared/services/notificationService.ts | 161 | `catch { // Silent failure }` — schedule notification failure with no logging |
| HIGH | apps/mobile/shared/services/notificationService.ts | 196 | `catch { // Silent failure }` — cancel notification failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 231 | `catch { // Silent failure }` — cancel single notification failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 266 | `catch { // Silent failure }` — update notification failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 292 | `catch { // Silent failure }` — notification channel setup failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 358 | `catch { // Silent failure }` — get pending notifications failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 428 | `catch { // Silent failure }` — send test notification failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 517 | `catch { // Silent failure }` — get next morning notification failure |
| MEDIUM | apps/mobile/shared/services/notificationService.ts | 553 | `catch { // Silent failure — navigation error shouldn't crash }` — deep link navigation failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 572 | `catch { // Silent failure }` — remove pending notifications failure |
| HIGH | apps/mobile/shared/services/notificationService.ts | 582 | `catch { // Silent failure }` — cancel all notifications failure |
| MEDIUM | apps/mobile/features/sleep/services/calendarService.ts | 84 | `catch { // Calendar sync is non-critical -- silently fail }` — calendar create event failure |
| MEDIUM | apps/mobile/features/sleep/services/calendarService.ts | 106 | `catch { ... }` — calendar cleanup failure |
| MEDIUM | apps/mobile/features/gratitude/services/gratitudeService.ts | 91 | `catch { // Fallback to non-personalized selection on any error }` — personalized prompt query failure, returns undefined |
| MEDIUM | apps/mobile/features/habits/services/habitService.ts | 198 | `catch { return []; }` — JSON parse failure, silently returns empty |
| MEDIUM | apps/mobile/shared/services/storage.ts | 20 | `catch { return null; }` — SecureStore read failure |
| MEDIUM | apps/mobile/shared/services/storage.ts | 27 | `catch { // Fallback: store in MMKV }` — SecureStore write failure, falls back to MMKV (acceptable, but error should be logged) |
| MEDIUM | apps/mobile/shared/services/storage.ts | 35 | `catch { mmkv.remove(...) }` — SecureStore delete failure |
| LOW | apps/mobile/shared/hooks/useScreenProtection.ts | 27 | `catch { // expo-screen-capture not installed }` — optional dependency, correct to silently continue |
| LOW | apps/mobile/features/gratitude/hooks/useVoiceRecording.ts | 60 | `catch { // Ignore cleanup errors }` — recording cleanup, acceptable |
| LOW | apps/mobile/features/gratitude/hooks/useVoiceRecording.ts | 69 | `catch { // Ignore cleanup errors }` — sound cleanup, acceptable |
| LOW | apps/mobile/features/profile/services/exportService.ts | 122 | `catch { /* ignore cleanup errors */ }` — file cleanup, acceptable |
| MEDIUM | apps/mobile/shared/hooks/useReducedMotion.ts | 14 | `.catch(() => { // Default to false })` — Accessibility API failure, empty catch callback |
| MEDIUM | apps/mobile/features/ai-coach/services/personalizationService.ts | 89 | `catch { return []; }` — personalized data query failure, returns empty (fallback is OK but should log) |

### 3b. Catch blocks that handle errors but with hardcoded strings (also listed in Section 6)

| Severity | File | Line | Detail |
|----------|------|------|--------|
| HIGH | apps/mobile/features/sleep/components/SleepPatterns.tsx | 112 | `catch { setPatterns([]); }` — pattern detection failure, silently clears data with no user feedback |

---

## 4. Type Assertions (as any, : any, Non-null Assertions !.)

### 4a. `as any` / `: any`

| Severity | File | Line | Detail |
|----------|------|------|--------|
| MEDIUM | apps/mobile/app/(modals)/alarm-dismiss.tsx | 206 | Comment mentions "any unimplemented type" (not a code `any`, just a comment) — FALSE POSITIVE |

**No `as any` or `: any` type annotations found in production code.** This convention is strictly followed.

### 4b. `as never` casts (Expo Router workaround)

| Severity | File | Line | Detail |
|----------|------|------|--------|
| LOW | apps/mobile/app/(onboarding)/consent.tsx | 28 | `router.replace("..." as never)` — standard Expo Router typed-routes workaround |
| LOW | apps/mobile/app/(onboarding)/permissions.tsx | 57, 61 | `router.push("..." as never)` — same pattern |
| LOW | apps/mobile/app/(tabs)/habits.tsx | 115, 141, 188 | `router.push("..." as never)` — same pattern |
| LOW | apps/mobile/app/(modals)/alarm-dismiss.tsx | 150 | `router.replace("..." as never)` — same pattern |
| LOW | apps/mobile/shared/providers/NotificationProvider.tsx | 75, 106, 115 | `as never` — Expo Router navigation workaround, documented with inline comments |
| LOW | apps/mobile/app/(tabs)/index.tsx | 170, 272 | `router.push("..." as never)` — same pattern |

`as never` is a widely-accepted Expo Router workaround for typed routes. LOW severity but should be tracked for when Expo provides a better API.

### 4c. Non-null assertions `!.` in production code (excl. tests)

| Severity | File | Line | Detail |
|----------|------|------|--------|
| HIGH | apps/mobile/features/ai-coach/stores/coachStore.ts | 86 | `mapped[0]!.id` — non-null assertion on array access that could be empty if mapped is empty, causing runtime crash |
| MEDIUM | apps/mobile/shared/i18n/locales/en/*.ts | various | Non-null assertions like `!` in locale data files (en/habits.ts:14-15, en/gratitude.ts:60, etc.) — these are in i18n value strings containing `!` punctuation, NOT type assertions. FALSE POSITIVE. |

---

## 5. Unused Imports

No automated detection possible without a TypeScript compiler run. Project uses `oxlint` which would catch these. No obvious unused imports spotted in manual review of key files.

---

## 6. Hardcoded Strings That Should Be i18n Keys

The project convention is "UI text in Spanish" and uses i18next for localization. The following hardcoded Spanish/English UI strings bypass the i18n system:

### Components with hardcoded strings (HIGH — visible to users)

| Severity | File | Line | String |
|----------|------|------|--------|
| HIGH | apps/mobile/shared/components/AppLock.tsx | 38 | `"Desbloquea Amanecer"` — biometric prompt message |
| HIGH | apps/mobile/shared/components/AppLock.tsx | 39 | `"Usar PIN"` — fallback label |
| HIGH | apps/mobile/shared/components/AppLock.tsx | 58 | `"Amanecer"` — app name title |
| HIGH | apps/mobile/shared/components/AppLock.tsx | 60 | `"Intenta de nuevo"` / `"Toca para desbloquear"` — lock screen text |
| HIGH | apps/mobile/shared/components/AppLock.tsx | 66 | `"Desbloquear con biometrico"` — accessibility label |
| MEDIUM | apps/mobile/shared/components/FeatureErrorBoundary.tsx | 20-28 | Inline `STRINGS` object with es/en hardcoded — works but duplicates i18n infrastructure |
| HIGH | apps/mobile/features/sleep/components/SleepPatterns.tsx | 30-41 | `TAG_DISPLAY_NAMES` — 10 hardcoded Spanish tag names |
| HIGH | apps/mobile/features/sleep/components/SleepPatterns.tsx | 57 | `"Beneficioso"` / `"Perjudicial"` — impact labels |
| HIGH | apps/mobile/features/sleep/components/SleepPatterns.tsx | 77 | `"pts en sleep score"` / `"noches"` — inline Spanish template string |
| HIGH | apps/mobile/features/sleep/components/SleepPatterns.tsx | 138 | `"Patrones de sueno"` — section title |
| HIGH | apps/mobile/features/sleep/components/SleepPatterns.tsx | 140 | `"Basado en tus registros de sueno"` — subtitle |
| HIGH | apps/mobile/features/gratitude/components/VoicePlayer.tsx | 83 | `"Error al reproducir"` — error message |
| HIGH | apps/mobile/features/gratitude/components/VoicePlayer.tsx | 103 | `"Detener nota de voz"` / `"Reproducir nota de voz"` — accessibility labels |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 110 | `"Permiso de micrófono denegado"` — permission denied text |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 122, 137 | `"Grabar nota de voz"` — button label |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 171 | `"Grabando..."` / `"Pausado"` — recording state labels |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 185 | `"Pausar grabación"` / `"Reanudar grabación"` — accessibility labels |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 203 | `"Detener grabación"` — accessibility label |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 234 | `"Detener reproducción"` / `"Reproducir nota de voz"` — accessibility labels |
| HIGH | apps/mobile/features/gratitude/components/VoiceRecorder.tsx | 280 | `"Eliminar nota de voz"` — accessibility label |
| MEDIUM | apps/mobile/shared/components/Celebration.tsx | 201 | `` `${milestone} days!` `` — fallback milestone label (should use i18n) |

### Stores & Services with hardcoded Spanish error strings (MEDIUM)

| Severity | File | Line | String |
|----------|------|------|--------|
| MEDIUM | apps/mobile/features/ai-coach/stores/coachStore.ts | 102 | `"Error al cargar conversaciones"` — error fallback |
| MEDIUM | apps/mobile/features/ai-coach/stores/coachStore.ts | 122 | `"Error al cargar mensajes"` — error fallback |
| MEDIUM | apps/mobile/features/ai-coach/stores/coachStore.ts | 143 | `"Error al crear conversacion"` — error fallback |
| MEDIUM | apps/mobile/features/ai-coach/stores/coachStore.ts | 189 | `"Error al enviar mensaje"` — error fallback |
| MEDIUM | apps/mobile/features/ai-coach/stores/coachStore.ts | 43 | `WELCOME_CONTENT` — hardcoded Spanish welcome message |
| MEDIUM | apps/mobile/features/profile/services/statsService.ts | 105 | `"Error al cargar estadisticas"` — error message |

### AI Coach services with large hardcoded Spanish string blocks (MEDIUM)

These are coach response templates and personalization messages. While they are content rather than UI, they cannot be translated without i18n:

| Severity | File | Lines | Count |
|----------|------|-------|-------|
| MEDIUM | apps/mobile/features/ai-coach/services/coachService.ts | 79-147 | ~15 hardcoded Spanish response strings |
| MEDIUM | apps/mobile/features/ai-coach/services/personalizationService.ts | 546-586 | ~10 hardcoded Spanish personalization strings |
| MEDIUM | apps/mobile/features/ai-coach/services/aiGenerationService.ts | 230-490 | Many hardcoded Spanish sleep insight template strings |

### App screens with potential hardcoded strings

| Severity | File | Line | String |
|----------|------|------|--------|
| LOW | apps/mobile/app/settings/licenses.tsx | 30 | `"Volver"` — single hardcoded string (rest of page uses the licenses data object) |
| LOW | apps/mobile/shared/providers/DatabaseProvider.tsx | 414 | `"Copiado"` / `"Copiar error"` — copy button labels |

---

## Summary Statistics

| Category | CRITICAL | HIGH | MEDIUM | LOW | Total |
|----------|----------|------|--------|-----|-------|
| TODO/FIXME/HACK comments | 0 | 0 | 0 | 0 | 0 |
| console.log/warn/debugger | 0 | 0 | 5 | 0 | 5 |
| Empty catch blocks (swallowed errors) | 0 | 12 | 13 | 3 | 28 |
| Type assertions (as any / : any) | 0 | 0 | 0 | 0 | 0 |
| Non-null assertions `!.` | 0 | 1 | 0 | 0 | 1 |
| `as never` (Expo Router workaround) | 0 | 0 | 0 | 8 | 8 |
| Hardcoded i18n strings (components) | 0 | 15 | 5 | 2 | 22 |
| Hardcoded i18n strings (stores/services) | 0 | 0 | 7 | 0 | 7 |
| **Total** | **0** | **28** | **30** | **13** | **71** |

---

## Top Priority Fixes

1. **CRITICAL-adjacent: coachStore.ts:86** — `mapped[0]!.id` non-null assertion on potentially empty array. If user has no conversations, this will crash at runtime. Add a guard: `if (mapped.length === 0) { set({ isLoading: false }); return; }`

2. **notificationService.ts** — 12 empty catch blocks with only "Silent failure" comments. Notifications are a core feature. At minimum, these should log errors in `__DEV__` mode or call `errorTrackingService.captureException()` so failures are visible during development and in production telemetry.

3. **VoiceRecorder/VoicePlayer components** — 12+ hardcoded Spanish strings should use i18n `useTranslation()` hook. These components are the worst offenders for bypassing the i18n system.

4. **SleepPatterns component** — Hardcoded Spanish throughout (tag names, labels, section titles). Should use i18n keys.

5. **analyticsService.ts / errorTrackingService.ts** — `console.log`/`console.error` calls. Per convention, these should use a proper dev-mode logger abstraction rather than raw console calls, even if __DEV__-guarded.