# Investigacion Exhaustiva: Design System para Wellness App Cross-Platform

> Fecha: 2026-03-22
> Objetivo: Definir stack de UI/UX production-ready para Android + iOS + HarmonyOS

---

## 1. ANALISIS DE FRAMEWORKS CROSS-PLATFORM

### React Native + Expo (RECOMENDADO)

**Version actual:** React Native 0.84 + Expo SDK 55 (Feb 2026)

**Arquitectura actual:**
- **Hermes V1** como engine por defecto (antes experimental en 0.82)
- **New Architecture completa** desde 0.82: Fabric + TurboModules + JSI
- Legacy Architecture eliminada - reduce tamano de instalacion
- **React 19.2** integrado (via RN 0.83)
- Soporte **Android 16** (API 36) desde 0.81
- Soporte **Meta Quest VR** desde 0.84

**Huawei / HMS / AppGallery:**
- Las apps React Native funcionan en Huawei **SIN modificacion** para funcionalidad basica
- Funcionalidades que dependen de GMS (push notifications, mapas, location) requieren HMS SDK alternativo
- Huawei tiene 2 tipos de dispositivos: GMS+HMS y solo-HMS
- Expo config plugins pueden auto-configurar HMS Location (`@armanatz/expo-hms-location`)
- HMS-Core mantiene `hms-react-native-plugin` con SDKs de push, analytics, IAP
- Distribucion via AppGallery: proceso similar a Play Store, se sube APK/AAB

**HarmonyOS NEXT:**
- **Software Mansion + Huawei** trabajan juntos en React Native OpenHarmony (RNOH)
- Version actual basada en RN 0.72.5, con roadmap hacia API 19
- Comandos experimentales: `run:harmony` y `build:harmony`
- La **React Foundation** (Linux Foundation, Feb 2026) tiene a Huawei como miembro platinum fundador
- OpenHarmony: 10M+ desarrolladores, 350K+ apps, decenas de millones de dispositivos
- **Estado: experimental pero con fuerte respaldo institucional**

**Rendimiento en dispositivos de gama baja:**
- Hermes V1: cold start 30-50% mas rapido, bundles 30-50% mas pequenos
- Ejemplo real: cold TTI de 3.6s a 2.1s en Moto G-series con Hermes + inlineRequires
- Memoria: 20-30% menos consumo vs sin Hermes
- Meta objetivo: <2s cold start en gama media

### Flutter como alternativa

**Estado actual:**
- Impeller rendering engine (v3.16): 60/120 FPS en dispositivos de gama baja
- Rendering pixel-perfect sin dependencia de componentes nativos
- Memoria: ~120MB vs ~145MB de React Native (Flutter embebe motor completo)

**Flutter en HarmonyOS:**
- Flutter HarmonyOS Edition 0.1.0 Beta (basado en Flutter 3.27.4)
- NO es soporte oficial de Google - es adaptacion de comunidad/Huawei
- Harmony ya NO es compatible con Android kernel - requiere adaptacion especifica

**Flutter vs React Native 2026:**
- Performance ya NO es factor decisivo - ambos son estables
- React Native: mejor ecosistema web, reutilizacion de skills de React
- Flutter: rendering mas consistente cross-platform, mejor para animaciones complejas

### Kotlin Multiplatform (KMP)

**Estado:** Adopcion de 7% a 23% en 18 meses. Production-ready.

**RN UI + KMP business logic: viable?**
- SI, pero anade complejidad de build significativa
- Airbnb adopto KMP en 2025: 95% code sharing para logica de booking
- Netflix, Google Workspace, Cash App usan KMP en produccion
- **Recomendacion: NO para nuestro caso** - React Native con TypeScript es suficiente para logica de negocio de una wellness app. KMP se justifica en apps con logica de negocio extremadamente compleja.

### VEREDICTO: React Native + Expo SDK 55

**Razones:**
1. New Architecture completa y estable
2. Hermes V1 con performance excelente
3. Mayor ecosistema de librerias para wellness (haptics, health, audio)
4. Soporte HarmonyOS en desarrollo con respaldo institucional
5. Expo simplifica builds, OTA updates, push notifications
6. Equipo puede reutilizar conocimiento TypeScript/React

---

## 2. DESIGN SYSTEM ADAPTATIVO PARA TODOS LOS TAMANOS

### Material Design 3 (Material You) en iOS

**React Native Paper v5** implementa Material Design 3 cross-platform:
- Dynamic color system con 5 colores clave: primary, secondary, tertiary + neutral variants
- Funciona en iOS y Android identicamente
- 50+ componentes production-ready
- Touch targets de 48x48dp por defecto
- Soporte light/dark theme built-in

**Consideracion iOS:** Material Design en iOS se siente "no nativo". Solucion:
- Usar **React Navigation Native Bottom Tabs** que usa primitivos nativos por plataforma
- iOS 26+: efecto "liquid glass" automatico con tabs nativos
- Adaptar spacing y tipografia por plataforma

### Safe Areas y Cutouts

**Libreria:** `react-native-safe-area-context` v5.6.1
- Dynamic Island: inset top automatico (44px standard, 58px expanded)
- Android: DisplayCutout API desde Android 8.1+
- Punch-hole cameras: handled automaticamente
- **SafeAreaView de React Native esta DEPRECATED** - usar solo `react-native-safe-area-context`

**Best practices:**
```
// Usar useSafeAreaInsets() hook para control granular
// Math.max() fallbacks para padding minimo
// Testear en: iPhone con Dynamic Island, Android con notch, tablets, foldables
```

### Layouts Adaptativos por Tamano

| Categoria | Tamano | Breakpoint | Layout |
|-----------|--------|------------|--------|
| Pequeno | 5.5" | <360dp | 1 columna, fonts reducidos |
| Standard | 6.1-6.5" | 360-412dp | 1 columna, layout principal |
| Grande | 6.7-6.9" | 412-480dp | 1 columna con mas contenido visible |
| Foldable (cerrado) | 6.2" | ~360dp | Igual que standard |
| Foldable (abierto) | 7.6-8" | 600-840dp | 2 columnas, master-detail |
| Tablet | 10-13" | >840dp | 2-3 columnas, sidebar |

**Foldables:**
- `useWindowDimensions()` detecta cambios en tiempo real al plegar/desplegar
- Evitar posicionamiento absoluto - usar Flexbox fluido
- Anclar botones de accion lejos del hinge
- Transiciones suaves entre estados plegado/desplegado

### Edge-to-Edge Display

- `react-native-edge-to-edge` - libreria dedicada
- Obligatorio en Android 16+ (apps targeting API 36)
- Gradle property: `edgeToEdgeEnabled` para Android <16
- Predictive back gesture habilitado por defecto en Android 16

### Navigation Patterns

**Bottom Tabs (RECOMENDADO para wellness app):**
- React Navigation 8.0: Native Bottom Tabs por defecto
- iOS: SwiftUI TabView nativo
- Android: BottomNavigationView nativo
- 4-5 tabs maximo: Home, Sleep, Breathe, Mood, Profile

**Drawer:** Solo para settings y opciones secundarias

---

## 3. UI COMPONENT LIBRARIES PARA REACT NATIVE

### Comparativa Detallada 2026

| Libreria | Stars | Downloads/sem | Performance | A11y | Theming | Estado |
|----------|-------|--------------|-------------|------|---------|--------|
| **NativeWind v4** | 7.5K | 517K | Compiler-optimized | Buena | Tailwind CSS | Activo, crecimiento explosivo |
| **Tamagui** | 13.5K | 90K | Compiler-optimized | Buena | Avanzado + compiler | Activo, alta innovacion |
| **Unistyles 3.0** | 2.7K | 68K | C++ via JSI | Buena | Runtime sin re-renders | Activo, crecimiento rapido |
| **React Native Paper** | - | 337M+ | Runtime-styled | Maxima | Material Design 3 | Muy estable, Callstack |
| **Gluestack UI v3** | - | - | NativeWind engine | Alta (@react-native-aria) | Tailwind + NativeWind | Activo, sucesor NativeBase |
| **Shopify Restyle** | - | - | Runtime lightweight | Moderada | TypeScript-enforced tokens | Estable, enterprise |
| **Dripsy** | - | - | Runtime (Moti) | Manual | sx prop, Theme UI | Mantenido |
| **RN Elements** | - | 46K | Runtime | Manual | ThemeProvider | Declinando |
| **UI Kitten** | - | - | Runtime | Buena, RTL | Eva Design System | Legacy |
| **NativeBase** | - | - | Runtime (lento) | Buena | Extensivo | DEPRECATED -> Gluestack |

### RECOMENDACION: NativeWind v4 + Gluestack UI v3

**Por que NativeWind v4:**
- Tailwind CSS mental model - familiar para devs web
- Compile-time optimization - zero runtime cost
- Shared styles web/native
- Comunidad masiva y crecimiento explosivo
- Responsive design con clases (`sm:`, `md:`, `lg:`)
- Dark mode con `dark:` prefix
- Compatible con Expo SDK 55

**Por que combinarlo con Gluestack UI v3:**
- 30+ componentes pre-built accesibles
- Construido sobre NativeWind como styling engine
- `@react-native-aria` para focus trapping, screen readers
- Copy-paste components sin lock-in propietario
- Sucesor oficial de NativeBase

**Alternativa si queremos Material Design:** React Native Paper v5
- Mejor opcion si queremos look Material Design 3 estricto
- 48x48dp touch targets built-in
- Accessibility out of the box
- Pero: se siente "Android" en iOS

---

## 4. ANIMACIONES Y MICRO-INTERACCIONES

### Stack Recomendado

| Libreria | Uso | Version | Estado |
|----------|-----|---------|--------|
| **react-native-reanimated 4** | Animaciones UI, transiciones, layout | 4.x | Estable, CSS animations |
| **Moti** | API declarativa sobre Reanimated | - | Estable, simplifica Reanimated |
| **react-native-skia** | Graficos custom, gradients, blur, charts | - | Produccion (Shopify) |
| **Rive** | Animaciones interactivas con state machines | - | Recomendado sobre Lottie |
| **Lottie** | Animaciones de playback estatico | - | Maduro pero limitado |

### Reanimated 4
- CSS-compatible animations y transitions
- Shared element transitions
- Layout animations
- Performance: 60 FPS en 3000 elementos (vs 38 FPS en 1500 en 2023)

### React Native Skia
- Gradients animados (Linear, Radial, TwoPointConical)
- Blur effects con BlurMask (perfecto para backgrounds de meditacion)
- Integracion profunda con Reanimated
- WebGPU para 3D rendering
- Tutorial "Headspace Player" oficial
- **Ideal para:** sleep graphs, breathing visualizations, mood charts

### Rive vs Lottie

| Aspecto | Rive | Lottie |
|---------|------|--------|
| FPS (Android) | ~60 FPS | ~17 FPS |
| Interactividad | State machines nativas | dotLottie state machines (2025) |
| File size | 50-80% mas pequeno | JSON mas pesado |
| Rendering | Metal (iOS) + GPU custom (Android) | Varies |
| Uso ideal | UI icons, micro-interactions, breathing | Playback animations |

**Recomendacion para wellness app:**
- **Rive** para: breathing circle animation, meditation timer, mood selector, interactive onboarding
- **Skia** para: sleep quality graphs, gradient backgrounds, blur overlays
- **Reanimated** para: page transitions, list animations, bottom sheet, tab transitions
- **Moti** para: skeleton loading, entrance animations, simple state changes

---

## 5. TIPOGRAFIA, ICONOS Y DISENO VISUAL

### Tipografia

**Fonts recomendados para wellness:**

| Font | Tipo | Uso | Referencia |
|------|------|-----|------------|
| **Inter** | Sans-serif, legible | Body text, UI elements | Standard de la industria |
| **DM Sans** | Grotesque, suave | Headlines | Similar a Headspace |
| **Nunito** | Rounded sans-serif | Headlines calidos | Wellness, friendly |
| **Source Serif 4** | Serif, elegante | Afirmaciones, citas | Meditacion, reflexion |
| **Plus Jakarta Sans** | Geometric sans | UI, semi-formal | Apps premium modernas |

**Implementacion en Expo:**
- `@expo-google-fonts/inter` y similares
- Variable fonts: soporte parcial cross-platform, usar static fonts para compatibilidad total
- Formatos: OTF y TTF oficialmente soportados
- `expo-font` para carga asincrona

**Escala tipografica:**
```
Display: 32-40px (titulos de seccion)
Headline: 24-28px (subtitulos)
Title: 20px (cards, headers)
Body: 16px (texto principal - MINIMO para accessibility)
Label: 14px (metadata, timestamps)
Caption: 12px (solo para info terciaria)
```

### Iconos

**Recomendacion: Lucide Icons**
- 1,450+ iconos
- React Native SVG components nativos
- Tree-shaking: solo importas lo que usas
- Estetica moderna y limpia
- TypeScript definitions

**Alternativa: Phosphor Icons**
- 6 variantes de peso (thin, light, regular, bold, fill, duotone)
- Excelente para establecer jerarquia visual
- Muy popular en apps de diseno moderno

### Sistema de Colores

**Paleta para Wellness App (inspirada en circadian rhythm):**

```
// LIGHT MODE
background:     #FDFBF7  // warm off-white
surface:        #F5F0E8  // warm cream
primary:        #6B5CE7  // calm purple (sleep/meditation)
secondary:      #4ECDC4  // teal (breathing/wellness)
tertiary:       #FF8C42  // warm orange (energy/morning)
text-primary:   #1A1A2E  // near-black with blue undertone
text-secondary: #6B7280  // muted gray

// DARK MODE (AMOLED-optimized)
background:     #0D0D12  // near-black (NOT pure #000)
surface:        #1A1A24  // dark surface
surface-elevated: #252532 // cards, bottom sheets
primary:        #8B7CF7  // lighter purple for dark mode
secondary:      #6EEEE4  // lighter teal
tertiary:       #FFB074  // softer orange
text-primary:   #E8E6F0  // off-white
text-secondary: #9CA3AF  // muted
```

**Principios:**
- Saturacion 20 puntos MENOR en dark mode vs light mode
- Never pure #000000 background - usar near-black (#0D0D12)
- AMOLED: pixeles true-black se apagan = ahorro de bateria
- Colores de acento desaturados en dark mode para evitar vibracion optica
- Contraste WCAG AA minimo (4.5:1 texto normal, 3:1 texto grande)

**Theming dinamico por hora del dia:**
```
Manana (6-12h):    tertiary accent (naranja calido), fondo claro
Tarde (12-18h):    secondary accent (teal), fondo claro
Noche (18-22h):    primary accent (purple), transicion a dark
Dormir (22-6h):    dark mode forzado, colores ultra-calidos, zero blue light
```

### Haptic Feedback

**expo-haptics:**
- `selectionAsync()` - selection changes (tab switches, picker)
- `impactAsync(style)` - Light/Medium/Heavy impacts
- `notificationAsync(type)` - Success/Warning/Error

**react-native-haptic-feedback (mas completo):**
- Core Haptics en iOS (Taptic Engine)
- Composition API en Android
- Custom patterns para breathing exercises
- AHAP files support

**Patrones para wellness:**
- Breathing in/out: haptic suave que acompana la animacion
- Meditation complete: success notification
- Alarm snooze: medium impact
- Mood logging: light selection

### Sound Design

- Sonidos sutiles y cortos para UI feedback
- Tonos calidos (sine waves, no square waves)
- Opcional y desactivable por defecto
- Expo Audio para playback

---

## 6. ACCESIBILIDAD (A11Y)

### React Native Accessibility APIs

**Props fundamentales:**
- `accessibilityLabel` - describe el elemento para screen readers
- `accessibilityHint` - explica que pasa al interactuar
- `accessibilityRole` - tipo de elemento (button, header, image, etc.)
- `accessibilityState` - estado (selected, disabled, checked, etc.)
- `accessibilityValue` - valor actual (min, max, now, text)
- `accessibilityLiveRegion` - Android: announce dynamic changes
- `accessible={true}` - agrupa hijos como un elemento

**Screen Readers:**
- iOS VoiceOver + Android TalkBack
- Testear con screen readers REALES, no solo props
- Focus order debe seguir layout visual
- Anunciar cambios dinamicos con `AccessibilityInfo.announceForAccessibility()`

### Dynamic Text Sizing

```javascript
// Respetar font scale del sistema
import { PixelRatio } from 'react-native';
const fontScale = PixelRatio.getFontScale();
// Usar allowFontScaling={true} (default)
// Establecer maxFontSizeMultiplier para evitar layout breakage
```

### Contrast y Color

- WCAG AA: 4.5:1 ratio para texto normal, 3:1 para texto grande (>18px)
- WCAG AAA: 7:1 ratio (ideal para wellness/health apps)
- Testear con tools como Stark o Contrast Checker
- No transmitir informacion SOLO por color (agregar iconos/texto)

### Motion Reduction

```javascript
// Respetar preferencia del sistema
import { AccessibilityInfo } from 'react-native';
const isReduceMotionEnabled = await AccessibilityInfo.isReduceMotionEnabled();
// Si true: deshabilitar animaciones complejas, usar transiciones simples
```

### RTL Support

- `I18nManager.forceRTL(true)` para Arabic, Hebrew
- Flexbox automaticamente invierte en RTL
- Testear iconos direccionales (flechas, etc.)
- NativeWind: `rtl:` prefix para estilos RTL-especificos

### Referencia: Headspace

Headspace trabaja con **Perkins Access** (Perkins School for the Blind) para:
- Conformidad con WCAG 2.5 Level AA
- User reviews y expert reviews regulares
- Accessibility Conformance Reports/VPATs

---

## 7. FEATURES ESPECIFICOS POR PLATAFORMA

### Android

| Feature | Solucion | Estado |
|---------|----------|--------|
| Material You dynamic colors | React Native Paper v5 | Estable |
| Home screen widgets | `react-native-android-widget` | Estable |
| Notification channels | Expo Notifications | Estable |
| Exact alarms | `expo-notifications` + native module | Requiere permiso |
| Foreground services | `react-native-foreground-service` | Para sleep tracking |
| Edge-to-edge | `react-native-edge-to-edge` | Obligatorio en Android 16+ |
| Predictive back | Default en Android 16, BackHandler funciona | Automatico en RN 0.81+ |
| PiP (Picture-in-Picture) | Native module | Custom implementation |

### iOS

| Feature | Solucion | Estado |
|---------|----------|--------|
| Dynamic Island | **Voltra** (Callstack) | Produccion |
| Live Activities | **Voltra** - React components, sin Swift | Produccion |
| StandBy mode | WidgetKit via Voltra | Produccion |
| Lock screen widgets | Voltra / `react-native-widget-extension` | Produccion |
| Focus modes | Native module | Custom |
| Siri Shortcuts | `expo-apple-authentication` + Intents | Parcial |
| Core Haptics | `react-native-haptic-feedback` | Produccion |

**Voltra (game changer):**
- npm package de Callstack
- Live Activities, Dynamic Island, Widgets **en React** - sin Swift
- Hot reload durante desarrollo
- Push updates via ActivityKit push tokens
- Config plugin automatico para Expo

### Huawei / HarmonyOS

| Feature | Solucion | Estado |
|---------|----------|--------|
| Push notifications | HMS Push Kit | Produccion |
| Analytics | HMS Analytics Kit | Produccion |
| IAP (In-App Purchase) | HMS IAP | Produccion |
| Health data | Huawei Health Kit | Produccion |
| Location | `@armanatz/expo-hms-location` | Expo compatible |
| HarmonyOS NEXT | RNOH (Software Mansion) | Experimental |
| AppGallery | APK/AAB upload | Produccion |

**HarmonyOS NEXT (critico):**
- Harmony NEXT ya NO ejecuta APKs de Android
- Requiere build especifico con RNOH
- React Foundation (Linux Foundation) con Huawei como platinum member
- Software Mansion activamente desarrollando soporte
- **Estrategia: lanzar Android/iOS primero, HarmonyOS en fase 2**

### Soporte Foldables

- `useWindowDimensions()` para detectar cambios dinamicos
- Breakpoints en Unistyles/NativeWind para layout responsivo
- Evitar posicionamiento absoluto
- Testear en Samsung Galaxy Z Fold (7.6" abierto, ~6.2" cerrado)
- Cover display = layout compacto, Main display = layout expandido

---

## 8. OPTIMIZACION DE RENDIMIENTO

### Hermes V1 (Default en RN 0.84)

- Pre-compiled bytecode: skip JS parsing en runtime
- Cold start: 30-50% mas rapido
- Bundle: 30-50% mas pequeno
- Memoria: 20-30% menos consumo
- Garbage collection mejorado

### New Architecture (Fabric + TurboModules + JSI)

- Comunicacion directa JS <-> Native via JSI (no bridge)
- Fabric: rendering assincrono, mejor concurrencia
- TurboModules: lazy loading de modulos nativos
- **Ya es la UNICA arquitectura en RN 0.82+**

### Listas: FlashList v2

- **5-10x mas rapido** que FlatList
- Cell recycling strategy vs virtualization
- v2: reescrito from scratch para New Architecture
- v2: no requiere estimacion de tamano de items
- Usar en 95% de los casos

### Imagenes: expo-image

- Mas rapido que `<Image>` de React Native
- Memory + disk caching nativo
- Lazy loading built-in
- Placeholders durante carga
- Soporte WebP/AVIF
- **Nota:** posible framedrop en FlashList en iOS SDK 53 - usar `recyclingKey` prop

### Optimizaciones Criticas

```
1. Target: <2s cold start en gama media
2. 60 FPS constante en animaciones
3. FlashList para TODAS las listas
4. expo-image para TODAS las imagenes
5. Reanimated worklets en UI thread (no JS thread)
6. Avoid: inline functions en render, nested FlatLists
7. Metro bundler: tree shaking habilitado
8. Hermes: inlineRequires habilitado
```

### Memory Management para Sleep Tracking

- Foreground service con wake lock parcial
- Limpiar listeners al desmontar componentes
- Usar `useCallback` y `useMemo` estrategicamente
- Monitorear con Flipper/React DevTools
- Android: considerar NODE_OPTIONS="--max-old-space-size=4096"

---

## 9. INTERNACIONALIZACION (i18n)

### Stack Recomendado

```
expo-localization    -> detectar idioma del dispositivo
react-i18next        -> framework de traduccion
i18next              -> core de traduccion
@react-native-async-storage -> persistir idioma seleccionado
```

### Implementacion

1. Detectar idioma del sistema con `getLocales()`
2. Cargar idioma guardado de AsyncStorage (si existe)
3. Fallback a idioma detectado, luego a espanol por defecto
4. Soporte RTL con `I18nManager.forceRTL()`

### Idiomas Prioritarios

| Prioridad | Idioma | Codigo | RTL | Notas |
|-----------|--------|--------|-----|-------|
| 1 | Espanol | es | No | Mercado principal |
| 2 | Ingles | en | No | Mercado global |
| 3 | Portugues | pt-BR | No | Brasil |
| 4 | Frances | fr | No | Europa + Africa |
| 5 | Aleman | de | No | Europa |
| 6 | Chino | zh-CN | No | HarmonyOS market |
| 7 | Arabe | ar | SI | Mercado creciente |
| 8 | Hindi | hi | No | India |

### Consideraciones Especiales

- **Date/time:** Critico para alarmas - usar `Intl.DateTimeFormat` o `date-fns` con locales
- **Pluralizacion:** Compleja en arabe (6 formas), ruso (3 formas) - i18next maneja esto
- **Numeros:** Formato con `Intl.NumberFormat` (1,000 vs 1.000)
- **Contenido dinamico:** Afirmaciones generadas por AI en idioma del usuario

---

## 10. PATRONES DE PRODUCCION PROFESIONAL

### Splash Screen

- `expo-splash-screen`: mantener visible hasta que app este ready
- Animated splash: transicion suave de splash a primera pantalla
- Tip: precarga de fonts, assets e initial data durante splash

### App Icons

- iOS: 1024x1024 sin transparencia, esquinas redondeadas automaticas
- Android: Adaptive icons (foreground + background layers)
- Huawei AppGallery: mismos requisitos que Play Store

### Onboarding Flow

```
Screen 1: Marketing hook (problema que resolvemos)
Screen 2: Screenshot/visual de la solucion
Screen 3: Feature highlight (sleep, breathe, mood)
Screen 4: Personalizacion rapida (hora de dormir, objetivos)
Screen 5: Paywall / signup
```
- Guardar estado en AsyncStorage para no mostrar de nuevo
- Animaciones con Rive para engagement

### Loading States

| Estado | Patron | Implementacion |
|--------|--------|----------------|
| Initial load | Skeleton screens | Moti `<Skeleton>` |
| Data refresh | Pull-to-refresh | Native RefreshControl |
| Action pending | Button loading | Spinner dentro del boton |
| Image loading | Blur placeholder | expo-image blurhash |
| Error | Ilustracion + retry | Custom error component |
| Empty state | Ilustracion + CTA | "Start your first session" |

### Bottom Sheets

- **`@gorhom/bottom-sheet`** v5 - standard de la industria
- Performant, basado en Reanimated + Gesture Handler
- Compatible con Expo Router
- Typescript support completo
- Accesible con screen readers

### Gestos

- Swipe para dismiss/navigate
- Long press para opciones contextuales
- Pull-to-refresh en listas
- Pinch-to-zoom en graficos de sueno

### Data Visualization

**React Native Gifted Charts (RECOMENDADO):**
- Bar, Line, Area, Pie, Donut charts
- Animaciones y live data updates
- 2D y 3D
- Activamente mantenido (abril 2025)

**Victory Native:**
- 11K+ stars, API identica web/RN
- Composable chart components
- Amplia customizacion

**React Native Skia para custom charts:**
- Gradientes, blur, efectos custom
- Mejor performance para visualizaciones complejas
- Ideal para: sleep quality ring, breathing circle, mood heatmap

---

## STACK FINAL RECOMENDADO

### Core
| Capa | Tecnologia | Version |
|------|-----------|---------|
| Framework | React Native | 0.84 |
| Platform | Expo SDK | 55 |
| Engine | Hermes V1 | Default |
| Architecture | New Architecture (Fabric + TurboModules) | Default |
| Language | TypeScript (strict) | 5.x |
| Navigation | Expo Router + React Navigation 8.0 | Latest |

### Styling & UI
| Capa | Tecnologia | Justificacion |
|------|-----------|---------------|
| Styling | NativeWind v4 | Tailwind CSS, compile-time, zero runtime |
| Components | Gluestack UI v3 | Accesible, NativeWind-based, copy-paste |
| Design tokens | Custom theme | Wellness palette + dark mode |
| Icons | Lucide React Native | 1450+ icons, tree-shakeable, modern |
| Fonts | Inter (body) + DM Sans (headlines) | Legible, clean, wellness aesthetic |

### Animation & Graphics
| Capa | Tecnologia | Uso |
|------|-----------|-----|
| UI animations | react-native-reanimated 4 | Transitions, layout, gestures |
| Declarative | Moti | Simple state animations, skeleton |
| Custom graphics | react-native-skia | Charts, gradients, blur, breathing |
| Interactive | Rive | Onboarding, breathing exercise, mood |
| Playback | Lottie (solo donde necesario) | Pre-made After Effects animations |

### Platform Features
| Feature | Tecnologia |
|---------|-----------|
| iOS Live Activities | Voltra |
| iOS Widgets | Voltra |
| Android Widgets | react-native-android-widget |
| Bottom Sheet | @gorhom/bottom-sheet v5 |
| Safe Areas | react-native-safe-area-context v5 |
| Edge-to-edge | react-native-edge-to-edge |
| Haptics | expo-haptics + react-native-haptic-feedback |
| Charts | react-native-gifted-charts + Skia custom |
| Lists | FlashList v2 |
| Images | expo-image |
| i18n | expo-localization + react-i18next |

### Distribution
| Store | Estrategia |
|-------|-----------|
| App Store (iOS) | Expo EAS Build + Submit |
| Google Play | Expo EAS Build + Submit |
| Huawei AppGallery | APK/AAB + HMS SDK |
| HarmonyOS NEXT | Fase 2 via RNOH |

---

## FUENTES

### Framework Analysis
- [Software Mansion x Huawei: React Native on HarmonyOS NEXT](https://blog.swmansion.com/huawei-x-software-mansion-bringing-react-native-support-to-harmonyos-next-82e02bd75549)
- [React Native HarmonyOS Issue #45093](https://github.com/facebook/react-native/issues/45093)
- [@react-native-oh/react-native-harmony npm](https://www.npmjs.com/package/@react-native-oh/react-native-harmony)
- [React Native 0.81 - Android 16 support](https://reactnative.dev/blog/2025/08/12/react-native-0.81)
- [Flutter vs React Native 2026 Benchmarks](https://adevs.com/blog/react-native-vs-flutter/)
- [KMP vs Flutter vs React Native 2026](https://www.javacodegeeks.com/2026/02/kotlin-multiplatform-vs-flutter-vs-react-native-the-2026-cross-platform-reality.html)

### UI Libraries
- [LogRocket: 10 Best React Native UI Libraries 2026](https://blog.logrocket.com/best-react-native-ui-component-libraries/)
- [NativeWind vs Unistyles vs Tamagui npm trends](https://npmtrends.com/nativewind-vs-react-native-unistyles-vs-tailwind-rn-vs-tamagui-vs-twrnc)
- [Unistyles 3.0 on Expo Blog](https://expo.dev/blog/unistyles-3-0-beyond-react-native-stylesheet)
- [Unistyles vs Tamagui - LogRocket](https://blog.logrocket.com/unistyles-vs-tamagui-cross-platform-react-native-styles/)
- [NativeBase to Gluestack Migration](https://nativebase.io/blogs/road-ahead-with-gluestack-ui)
- [React Native Paper](https://reactnativepaper.com/)
- [State of React Native 2024 Styling](https://results.stateofreactnative.com/en-US/styling/)

### Animations
- [State of React Native 2024: Animations](https://results.stateofreactnative.com/en-US/animations/)
- [Skia: Game Changer for React Native 2026](https://medium.com/@expertappdevs/skia-game-changer-for-react-native-in-2026-f23cb9b85841)
- [Rive vs Lottie 2026 Comparison](https://unicornicons.com/learn/rive-vs-lottie)
- [Callstack: Lottie vs Rive Optimization](https://www.callstack.com/blog/lottie-vs-rive-optimizing-mobile-app-animation)
- [React Native Skia Tutorials](https://shopify.github.io/react-native-skia/docs/tutorials/)

### Platform Features
- [Voltra - Live Activities & Widgets](https://github.com/callstackincubator/voltra)
- [Voltra Documentation](https://www.use-voltra.dev/)
- [react-native-edge-to-edge](https://github.com/zoontek/react-native-edge-to-edge)
- [react-native-safe-area-context](https://github.com/AppAndFlow/react-native-safe-area-context)
- [Expo Haptics Documentation](https://docs.expo.dev/versions/latest/sdk/haptics/)
- [react-native-haptic-feedback](https://github.com/mkuczera/react-native-haptic-feedback)

### Performance
- [Hermes in 2025](https://medium.com/@devonmobile/hermes-in-2025-the-invisible-engine-powering-a-faster-react-native-955711815acd)
- [FlashList v2 - Shopify Engineering](https://shopify.engineering/flashlist-v2)
- [Expo Blog: Best List Component](https://expo.dev/blog/what-is-the-best-react-native-list-component)

### Accessibility
- [React Native Accessibility Docs](https://reactnative.dev/docs/accessibility)
- [React Native Accessibility Best Practices 2025](https://www.accessibilitychecker.org/blog/react-native-accessibility/)
- [Headspace Accessibility Statement](https://www.headspace.com/accessibility-statement)

### Design & UX
- [Dark Mode Best Practices](https://atmos.style/blog/dark-mode-ui-best-practices)
- [AMOLED Dark Mode Design Guide](https://www.ramotion.com/blog/dark-mode-in-app-design/)
- [Lucide React Native](https://lucide.dev/guide/packages/lucide-react-native)
- [React Navigation Native Bottom Tabs](https://reactnavigation.org/blog/2025/01/29/using-react-navigation-with-native-bottom-tabs/)

### i18n
- [Expo Localization Guide](https://docs.expo.dev/guides/localization/)
- [Expo i18n 2026 Guide](https://intlayer.org/doc/environment/react-native-and-expo)

### Charts
- [React Native Gifted Charts](https://www.npmjs.com/package/react-native-gifted-charts)
- [Victory Native](https://nearform.com/open-source/victory-native/)
- [Top 9 React Native Chart Libraries 2025](https://blog.openreplay.com/react-native-chart-libraries-2025/)
