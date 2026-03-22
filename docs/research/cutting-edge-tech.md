# Investigacion Tecnologica Profunda: Wellness App (2025-2026)
## Smart Alarm + Affirmations + Gratitude

Fecha: 2026-03-22
Investigacion exhaustiva de tecnologias de vanguardia para construir una app movil de bienestar.

---

# 1. ON-DEVICE AI / EDGE AI

## 1.1 MediaPipe (Google AI Edge)

**Estado actual**: Framework maduro con 15+ soluciones listas para produccion.

### Tareas de Vision (todas on-device):
| Tarea | Plataformas | Customizable |
|-------|-------------|-------------|
| Face Detection | Android, iOS, Web, Python | No |
| Face Landmark Detection | Android, iOS, Web, Python | No |
| Pose Landmark Detection | Android, iOS, Web, Python | No |
| Hand Landmark Detection | Android, iOS, Web, Python | No |
| Gesture Recognition | Android, iOS, Web, Python | Si (Model Maker) |
| Object Detection | Android, iOS, Web, Python | Si (Model Maker) |
| Image Classification | Android, iOS, Web, Python | Si (Model Maker) |
| Image Segmentation | Android, Web, Python | No |
| Image Embedding | Android, iOS, Web, Python | No |

### Tareas de Texto (on-device):
| Tarea | Plataformas |
|-------|-------------|
| Text Classification | Android, iOS, Web, Python |
| Text Embedding | Android, iOS, Web, Python |
| Language Detection | Android, Web, Python |

### Tareas de Audio (on-device):
| Tarea | Plataformas |
|-------|-------------|
| Audio Classification | Android, Web, Python |

### Generative AI (on-device):
- **LLM Inference API**: Ejecuta LLMs localmente en Android, iOS, Web, Python

**Relevancia para la app**:
- **Audio Classification**: Clasificar sonidos (ronquidos, hablar dormido, ruido ambiente) - DIRECTAMENTE APLICABLE
- **Face Detection/Landmarks**: Para CAPTCHA de sonrisa al despertar
- **Text Classification**: Analisis de sentimiento en entradas de gratitud
- **LLM Inference**: Generar afirmaciones personalizadas on-device

---

## 1.2 ONNX Runtime Mobile

**Version**: 1.18.0

| Caracteristica | Detalle |
|----------------|---------|
| Plataformas | Android (Java/C/C++), iOS (C/C++/ObjC) |
| Aceleracion Android | NNAPI, XNNPACK |
| Aceleracion iOS | CoreML, XNNPACK |
| Quantizacion | 32-bit -> 8-bit (reduccion ~4x en tamanio) |
| Custom build ResNet50 | AAR: 7.5MB vs 24.4MB pre-built |
| libonnxruntime.so arm64 | 3.9MB (custom) vs 16.2MB (pre-built) |

**Relevancia**: Ideal para ejecutar modelos custom de deteccion de ronquidos o clasificacion de fases de sueno. El tamanio reducido con custom builds es excelente para mobile.

---

## 1.3 LiteRT (ex TensorFlow Lite)

**Estado**: Renombrado de TensorFlow Lite a LiteRT. API moderna = `CompiledModel`.

| Caracteristica | Detalle |
|----------------|---------|
| Aceleracion GPU | "ML Drift" - GPU acceleration library |
| NPU | Google Tensor, Qualcomm, MediaTek |
| Seleccion automatica | CPU, GPU, NPU - elige el optimo |
| Async execution | Reduce latencia hasta 2x |
| Zero-copy buffer | Interop sin copias de memoria |
| Plataformas | Android, iOS, Web, IoT, Desktop |

**Relevancia**: El soporte de NPU es clave para Xiaomi 15T Pro (Dimensity 9400 tiene NPU). La seleccion automatica de backend simplifica el desarrollo.

---

## 1.4 Gemini Nano (Google AI Edge SDK)

**Capacidades on-device confirmadas**:
- Summarization (resumir texto)
- Proofreading (correccion)
- Rewriting (reescritura)
- Image description
- Speech recognition
- **Prompt API** (flexible, low-level)

**Acceso**: Via ML Kit GenAI APIs

**Requisitos**:
- Ejecuta en AICore system service de Android
- Modelo se actualiza automaticamente
- Mantiene datos en el dispositivo (privacidad)

**Soporte Xiaomi**: NO CONFIRMADO explicitamente. Gemini Nano esta disponible primero en Pixel y Samsung Galaxy. El Xiaomi 15T Pro con Dimensity 9400 PODRIA soportarlo si MediaTek integra AICore, pero no hay confirmacion oficial.

**Relevancia**: El Prompt API seria perfecto para generar afirmaciones personalizadas sin internet. La speech recognition on-device para el CAPTCHA de afirmaciones. PERO la disponibilidad en Xiaomi es incierta.

---

## 1.5 Whisper on-device (whisper.cpp)

**Tamanios de modelo y RAM**:
| Modelo | Disco | RAM | Viable en movil? |
|--------|-------|-----|-------------------|
| Tiny | 75 MiB | ~273 MB | SI - ideal |
| Base | 142 MiB | ~388 MB | SI - bueno |
| Small | 466 MiB | ~852 MB | SI - limite |
| Medium | 1.5 GiB | ~2.1 GB | POSIBLE (12GB RAM) |
| Large | 2.9 GiB | ~3.9 GB | NO recomendado |

**Caracteristicas clave**:
- Implementacion en C/C++ puro sin dependencias
- Zero memory allocations at runtime
- Ejemplo nativo Android disponible (`/examples/whisper.android`)
- Capacidad de transcripcion faster-than-realtime (en hardware potente)

**Relevancia para la app**:
- **CAPTCHA de afirmaciones**: El usuario dice una afirmacion y Whisper la transcribe localmente para verificar
- **Modelo Tiny (75MB)** es suficiente para reconocer frases cortas de afirmaciones
- **Privacidad total**: Todo ocurre en el dispositivo
- **Latencia**: Tiny model en Snapdragon/Dimensity moderno deberia lograr near-real-time

---

## 1.6 Llama 3.2 on Mobile

**Modelos disponibles**:

### Llama 3.2 1B (1.23B parametros)
| Metrica | Valor |
|---------|-------|
| Decode speed (OnePlus 12) | 50.2 tokens/sec |
| Time-to-first-token | 0.3 segundos |
| Model size (quantized) | 1,083 MB (54% reduccion) |
| RAM usage | 1,921 MB |
| Context length | 8k tokens (quantized) |
| Math (GSM8K) | 44.4% |
| Instruction Following | 59.5% |
| Multilingual | Espanol soportado oficialmente |

### Llama 3.2 3B (3.21B parametros)
| Metrica | Valor |
|---------|-------|
| Decode speed (OnePlus 12) | 19.7 tokens/sec |
| Time-to-first-token | 0.7 segundos |
| Model size (quantized) | 2,435 MB (60% reduccion) |
| RAM usage | 3,726 MB |
| Math (GSM8K) | 77.7% |
| Instruction Following | 77.4% |

**Relevancia**:
- **1B model es EXCELENTE para la app**: 50 tokens/sec, 0.3s TTFT, solo 1.9GB RAM
- Genera afirmaciones, analiza entradas de gratitud, coaching personalizado
- **Espanol soportado nativamente**
- Funciona COMPLETAMENTE offline
- El Xiaomi 15T Pro con 12GB RAM puede correr el modelo 1B sin problemas
- El modelo 3B tambien viable pero consume 3.7GB RAM (31% de los 12GB disponibles)

---

## 1.7 On-Device TTS (Text-to-Speech)

**Opciones disponibles**:

### Android System TTS
- Gratuito, integrado en Android
- Google TTS engine preinstalado en la mayoria de dispositivos
- Calidad decente pero no premium
- Multiples voces e idiomas
- API: `android.speech.tts.TextToSpeech`

### Expo Speech (`expo-speech`)
- Wrapper de React Native sobre el TTS del sistema
- Facil de usar: `Speech.speak("text")`
- Controla velocidad, pitch, idioma
- Limitado a voces del sistema

### Coqui TTS (Open Source)
- Modelos de alta calidad ejecutables on-device
- XTTS v2: voice cloning con solo 6 segundos de audio
- Tamanio: ~400MB-1.5GB dependiendo del modelo
- NOTA: Coqui cerro su empresa pero el codigo sigue open-source

### Piper TTS
- Modelos ultra-ligeros para on-device
- Tamanio: 15-75MB por voz
- Latencia: <100ms en dispositivos modernos
- Soporte ONNX Runtime
- Multiples voces en espanol

**Recomendacion**: Piper TTS para afirmaciones offline (ligero, rapido) + ElevenLabs API para voz premium cuando haya internet.

---

## 1.8 Samsung Galaxy AI / Google Gemini on-device

- Samsung Galaxy AI: Exclusivo para dispositivos Samsung (S24+, Z Fold/Flip 6+)
- Google Gemini: Disponible como app, pero las APIs on-device (Gemini Nano) requieren integracion via AICore
- **NO hay APIs publicas universales** que funcionen en todos los Android
- Para Xiaomi: Depender de APIs estandar (MediaPipe, ONNX, whisper.cpp) es mas seguro

---

## 1.9 Deteccion de Sueno con Microfono + ML On-Device

### Es factible? SI, con limitaciones.

**Que se puede detectar**:
1. **Ronquidos**: Audio Classification con MediaPipe o modelo custom ONNX/LiteRT
2. **Hablar dormido**: Deteccion de voz + transcripcion con Whisper
3. **Patrones de respiracion**: Posible con analisis espectral de audio (frecuencias bajas)
4. **Fases de sueno**: INDIRECTO - combinando movimiento (acelerometro) + audio (patrones de respiracion)

**Modelos open-source para deteccion de sonidos**:
- **YAMNet** (Google): Audio event detection, clasificacion de 521 clases incluyendo "Snoring", "Speech", "Breathing". Modelo LiteRT disponible (~3.7MB)
- **PANNs** (Pretrained Audio Neural Networks): Modelos mas grandes pero mas precisos
- **AudioSet ontology**: Base de datos de Google con clases de audio relevantes

**Limitacion critica**: Android restringe la grabacion de audio en background. Se requiere un **Foreground Service** con notificacion permanente para mantener la grabacion toda la noche.

---

# 2. SENSOR APIs Y CAPACIDADES

## 2.1 Health Connect API (Android)

**Version**: Jetpack SDK 1.1.0 (estable)

### Datos soportados:
| Tipo de dato | Lectura | Escritura |
|-------------|---------|-----------|
| Heart Rate | Si | Si |
| Steps | Si | Si |
| Sleep Sessions | Si | Si |
| Sleep Stages | Si | Si |
| SpO2 | Si | Si |
| Skin Temperature | Si | Si |
| Exercise | Si | Si |
| Exercise Routes (GPS) | Si | Si |
| Training Plans | Si | Si |
| Mindfulness (stress) | Si | Si |
| Medical Records (FHIR) | Si | Si |

### Modelo de permisos:
- Permisos granulares por tipo de dato
- El usuario controla que app accede a que
- Atribucion de datos (que app escribio cada dato)
- Android 9+ (API 28) minimo

### Relevancia:
- **Escribir datos de sueno**: Nuestra app puede escribir sleep sessions y stages a Health Connect
- **Leer datos de wearables**: Si el usuario tiene Mi Band/Galaxy Watch, sus datos de sueno estan en Health Connect
- **Datos de mindfulness**: Nuevo tipo para stress/ansiedad, perfecto para la app
- **Interoperabilidad**: Google Fit migra a Health Connect (2026)

---

## 2.2 Android Sensor API

### Sensores disponibles en la mayoria de phones modernos:

| Sensor | Tipo | Uso para sleep tracking |
|--------|------|------------------------|
| TYPE_ACCELEROMETER | Hardware | Detectar movimiento/quietud |
| TYPE_GYROSCOPE | Hardware | Movimiento detallado |
| TYPE_LIGHT | Hardware | Luz ambiental (horario de sueno) |
| TYPE_PROXIMITY | Hardware | Telefono boca abajo / en mesita |
| TYPE_MAGNETIC_FIELD | Hardware | Orientacion del dispositivo |
| TYPE_PRESSURE | Hardware | Presion barometrica |
| TYPE_LINEAR_ACCELERATION | Soft/Hard | Movimiento sin gravedad |

### Sampling rates:
| Constante | Delay (us) | Uso |
|-----------|-----------|-----|
| SENSOR_DELAY_FASTEST | 0 | Maximo |
| SENSOR_DELAY_GAME | 20,000 | Juegos |
| SENSOR_DELAY_UI | 60,000 | UI |
| SENSOR_DELAY_NORMAL | 200,000 | Default |

### Precision del acelerometro:
- Rango tipico: +-16g
- Resolucion tipica: 0.001g
- Suficiente para detectar movimiento en la cama

### RESTRICCIONES CRITICAS:
- **Android 9+**: Background apps NO reciben sensor events de sensores continuos
- **Solucion**: Foreground Service obligatorio para tracking nocturno
- **Android 12+**: Motion/position sensors limitados a 200 Hz
- **Permiso HIGH_SAMPLING_RATE_SENSORS** necesario para tasas mayores

---

## 2.3 Tecnica Sonar/Ultrasound

### Como funciona Sleep as Android:
1. El telefono emite un tono ultrasonico (18-20 kHz) via el speaker
2. El microfono graba el eco reflejado
3. Cambios en la fase/frecuencia del eco indican movimiento (efecto Doppler)
4. Algoritmo analiza los patrones de movimiento para determinar fases de sueno

### Implementacion tecnica con Android APIs:
- **AudioTrack**: Genera tono sinusoidal a ~19kHz (inaudible para la mayoria)
- **AudioRecord**: Captura el audio incluyendo ecos
- **FFT (Fast Fourier Transform)**: Analiza cambios de frecuencia en el eco
- **Calculo de movimiento**: Delta de fase entre frames consecutivos

### Viabilidad:
- **Hardware**: TODOS los smartphones modernos tienen speakers y mics que cubren hasta 20kHz+
- **Software**: APIs estandar de Android (AudioTrack + AudioRecord) son suficientes
- **Precision**: Comparable o superior al acelerometro para detectar movimiento a distancia
- **Ventaja**: No requiere que el telefono este en la cama (puede estar en la mesita de noche)
- **Desventaja**: Consume mas bateria que solo acelerometro; requiere speaker encendido toda la noche

### Libreria de audio para React Native:
- **react-native-audio-api** (Software Mansion): v0.11.7
  - C++/TypeScript, alto rendimiento
  - Compatible con Web Audio API spec
  - Soporta grabacion, playback, procesamiento en tiempo real
  - Custom audio worklets en el audio thread
  - Filtros IIR, convolver, wave shaper
  - Entrada de microfono con audio graph
  - Formatos: m4a, mp4, aac, ogg, opus
  - **NOTA**: No confirma explicitamente Expo compatibility, puede requerir native modules

---

## 2.4 Bluetooth LE para Wearables

### SDKs disponibles:
- **Health Connect API**: Interfaz unificada - si el wearable sincroniza con Health Connect, la app puede leer los datos sin SDK especifico
- **Mi Band**: SDK oficial limitado. Mejor via Health Connect (Zepp Health sincroniza ahi)
- **Galaxy Watch**: Samsung Health sincroniza con Health Connect
- **Garmin**: Garmin Connect IQ SDK + Health Connect sync
- **react-native-ble-plx**: Libreria React Native para BLE directo (~5k stars)

### Recomendacion: Usar Health Connect como capa de abstraccion en lugar de conectar BLE directamente a cada wearable.

---

## 2.5 UWB (Ultra-Wideband)

- Presente en: iPhone 11+, Samsung S21+, Pixel 6 Pro+, Xiaomi MIX 4
- **Xiaomi 15T Pro**: NO confirmado que tenga UWB
- Uso para deteccion de respiracion: EXPERIMENTAL, no hay APIs publicas para esto
- **Conclusion**: No viable para esta app actualmente

---

# 3. ECOSISTEMA REACT NATIVE MODERNO (2025-2026)

## 3.1 Expo SDK 55 (Ultimo)

| Caracteristica | Detalle |
|----------------|---------|
| Version | SDK 55.0.0 |
| React Native | 0.83 |
| React | 19.2.0 |
| Android minimo | 7+ (API 24) |
| compileSdkVersion | 36 |
| targetSdkVersion | 36 |
| iOS minimo | 15.1+ |
| Node.js minimo | 20.19.x |

### Paquetes built-in relevantes:
- expo-camera, expo-contacts, expo-sensors, expo-notifications
- expo-av (audio/video), expo-speech (TTS), expo-location
- expo-task-manager, expo-background-fetch
- expo-file-system, expo-sqlite

---

## 3.2 React Native New Architecture

**Disponible por defecto desde**: React Native 0.76 (Octubre 2024)
**Version actual**: React Native 0.84 (2026)

### Componentes clave:

#### TurboModules
- Escritos en C++, cross-platform
- **Acceso sincrono** JS <-> nativo via JSI (no mas bridge asincrono)
- Type-safe con Codegen
- Lazy loading por defecto (reduce startup time)

#### Fabric (Nuevo Renderer)
- C++ compartido entre plataformas
- Arbol inmutable thread-safe
- **Multi-threaded rendering**
- Lectura sincrona de layout
- View Flattening automatico

#### Bridgeless Mode
- JSI reemplaza el bridge completamente
- Startup mas rapido
- Mejor error reporting
- Menos crashes de undefined behavior

#### Concurrent Features (React 18)
- **Suspense**: Loading states declarativos
- **Transitions**: Updates urgentes vs no-urgentes
- **Automatic Batching**: Menos renders intermedios
- **useLayoutEffect**: Layout sincrono en el mismo frame

### Impacto en rendimiento:
- Startup: Eliminado overhead de inicializacion del bridge
- Rendering: Batching automatico reduce renders
- Memoria: Lazy loading reduce footprint inicial
- Responsividad: Transitions permiten interrumpir renders
- **850+ librerias** ya compatibles

---

## 3.3 expo-notifications

### Capacidades de scheduling:
- Time intervals (one-time o repeating)
- Fechas especificas
- Patrones: daily, weekly, monthly, yearly (Android)
- Calendar-based triggers (iOS)
- **Android 12+**: Requiere permiso `SCHEDULE_EXACT_ALARM`

### Notification channels (Android 8+):
- `setNotificationChannelAsync()` - crear/actualizar
- Control de: importance, sounds, vibration, lights, badges
- Despues de creado, solo name/description editables

### Custom sounds:
- Config via plugin en app.json: `"sounds": ["path/to/sound.wav"]`
- Android 8+: sound en channel Y en notification

### Full-screen intents:
- **NO documentado nativamente** en expo-notifications
- Requiere implementacion via native modules custom

### Priority levels:
- Android: `AndroidNotificationPriority` (low -> maximum)
- iOS: `InterruptionLevel`: passive, active, timeSensitive, critical

### Limitaciones Android:
- SDK 53+: Push notifications no disponibles en Expo Go Android
- Android 13: Crear channel antes de pedir token
- Splash screen falla ~70% al abrir desde push notification en dev builds

---

## 3.4 expo-task-manager

### Capacidades:
- Soporte para tareas en background
- Integracion con: Location, Background Fetch, Notifications
- Plataformas: Android, iOS, tvOS

### Limitaciones CRITICAS:
- **Expo Go**: TaskManager NO disponible en Android, NO soporta background execution en iOS
- **Requiere development build**
- Tasks deben definirse en **scope global** del JS bundle
- NO dentro de React lifecycle methods
- Duracion maxima de tareas: **NO especificada** en docs
- iOS requiere `UIBackgroundModes` keys en Info.plist

### Implicacion para sleep tracking:
TaskManager por si solo NO es suficiente para grabar audio toda la noche. Se necesita un **native module con Foreground Service** en Android.

---

## 3.5 react-native-mmkv v4

| Caracteristica | Detalle |
|----------------|---------|
| Performance | **~30x mas rapido que AsyncStorage** (1000 reads, iPhone 11 Pro) |
| Operaciones | Sincronas (no async/await necesario) |
| Encriptacion | AES-128 y AES-256 |
| Tipos | Strings, booleans, numbers, ArrayBuffers |
| Hooks | useMMKVString, useMMKVNumber, useMMKVBoolean |
| Plataformas | iOS, Android, Web |
| Requisito | React Native 0.74+, New Architecture, TurboModules |
| Base | Nitro Modules (C++ + JSI) |
| Expo | `npx expo install react-native-mmkv react-native-nitro-modules` + prebuild |
| Instancias | Multiples independientes (user data vs app data) |

---

## 3.6 React Native Skia (@shopify/react-native-skia)

| Caracteristica | Detalle |
|----------------|---------|
| Version | v2.5.3 (Marzo 2026) |
| Motor | Google Skia (mismo de Chrome, Android, Flutter) |
| Backends | Ganesh (default), Graphite (experimental, Android API 26+) |
| Rendimiento | Alto rendimiento, GPU-accelerated |
| Capacidades | Drawing 2D custom, charts, animaciones, gradients, blur, shaders |

**Relevancia**: Perfecto para graficos de sueno, visualizaciones de datos de bienestar, animaciones fluidas en la UI de la app.

---

## 3.7 React Native Vision Camera

| Caracteristica | Detalle |
|----------------|---------|
| Version | v4.7.3 (Nov 2025), V5 en desarrollo |
| FPS | 30-240 |
| Resolucion | Hasta 4K/8K |
| Frame Processors | JS worklets para procesamiento en tiempo real |
| ML | Face recognition, object detection via frame processors |
| Pipeline | C++/GPU accelerated (OpenGL) |
| Plugins | 196 community frame processor plugins |
| HDR / Night mode | Si |

**Relevancia**:
- CAPTCHA de sonrisa: Frame processor con MediaPipe Face Detection
- Deteccion de expresiones faciales en tiempo real
- Requiere expo config plugin / development build

---

## 3.8 Styling Solutions (2025-2026)

### NativeWind v4
- Tailwind CSS para React Native
- Compatible con Expo SDK 53+
- Compila en tiempo de build (no runtime overhead)
- Gran comunidad, bien documentado

### Tamagui
- UI kit + styling completo
- Optimizacion en compile-time
- Temas, dark mode, responsive
- Cross-platform (web + native)
- Mas complejo de configurar

### Unistyles v2
- Mejor DX que StyleSheet nativo
- Themes, breakpoints, plugins
- Performance cercana a StyleSheet nativo
- Ligero y enfocado

**Recomendacion**: NativeWind v4 por su ecosistema, documentacion y familiaridad con Tailwind.

---

## 3.9 Bases de Datos Offline-First

### WatermelonDB (@nozbe/watermelondb)
- Lazy loading: Solo carga lo necesario
- SQLite bajo el capot
- Sync primitives built-in
- Excelente para datasets grandes (10k+ registros)
- Modelo observable (reactivo)

### expo-sqlite
- SQLite nativo incluido en Expo
- Sincrono con JSI (rapido)
- Sin features de sync built-in
- Simple y directo

### OP-SQLite
- SQLite con JSI bindings
- Mas rapido que expo-sqlite en benchmarks
- Prepared statements
- Soporte de tipos nativos
- Compatible con Expo via config plugin

**Recomendacion**: **expo-sqlite** para empezar (incluido en Expo, simple). Migrar a WatermelonDB si se necesita sync con backend o datasets muy grandes.

---

## 3.10 Expo Router v4+

- File-based routing (como Next.js)
- Deep links automaticos
- Notification routing: `router.push()` desde handler de notificacion
- Stack, tabs, modal navigation
- URL-based navigation
- TypeScript support completo

---

# 4. INTEGRACION AI PARA LA APP

## 4.1 Pricing Comparison (Modelos Cloud)

### Claude (Anthropic) - Marzo 2026

| Modelo | Input/MTok | Output/MTok | Context | Max Output |
|--------|-----------|-------------|---------|------------|
| Claude Opus 4.6 | $5.00 | $25.00 | 1M | 128k |
| Claude Sonnet 4.6 | $3.00 | $15.00 | 1M | 64k |
| Claude Haiku 4.5 | **$1.00** | **$5.00** | 200k | 64k |
| Claude Haiku 3 (deprecated) | $0.25 | $1.25 | 200k | 4k |

### OpenAI (estimado 2026)
| Modelo | Input/MTok | Output/MTok |
|--------|-----------|-------------|
| GPT-4o | ~$2.50 | ~$10.00 |
| GPT-4o-mini | ~$0.15 | ~$0.60 |
| GPT-3.5-turbo | ~$0.50 | ~$1.50 |

### Costo estimado por usuario/mes para la app:

**Escenario**: 5 interacciones AI/dia, ~500 tokens input + 200 tokens output cada una

Con Claude Haiku 4.5:
- Input: 5 * 500 * 30 = 75,000 tokens/mes = $0.075
- Output: 5 * 200 * 30 = 30,000 tokens/mes = $0.15
- **Total: ~$0.22/usuario/mes** (MUY viable)

Con GPT-4o-mini:
- **Total: ~$0.02/usuario/mes** (extremadamente barato)

**Conclusion**: El costo de AI cloud es MINIMO para una app de consumer. $0.02-$0.22/usuario/mes permite ofrecer AI coaching sin preocuparse por costos.

---

## 4.2 Vercel AI SDK para React Native

**Soporte confirmado**: Si, via **Expo** como framework soportado.

**Features disponibles**:
- Streaming responses (respuestas en tiempo real)
- Tool calling
- Structured output (objetos tipados)
- Providers multiples (Claude, OpenAI, etc.)

**Frameworks soportados**: Next.js, SvelteKit, Nuxt, Node.js, **Expo**, TanStack Start

**Relevancia**: Excelente para integrar AI streaming en la app. El usuario puede chatear con su "wellness coach" y ver la respuesta aparecer en tiempo real.

---

## 4.3 AI-Generated Content

### Afirmaciones personalizadas:
- **Claude/GPT** pueden generar afirmaciones basadas en: historial de gratitud, estado emocional, objetivos del usuario, hora del dia
- Calidad: EXCELENTE. Los LLMs modernos generan afirmaciones naturales y personalizadas
- Se puede usar few-shot prompting con ejemplos de afirmaciones de alta calidad

### Guias de meditacion:
- LLMs generan scripts de meditacion guiada coherentes y personalizados
- Combinado con TTS (ElevenLabs o Piper), crea experiencias de meditacion unicas

### Prompts de gratitud:
- AI puede generar preguntas de reflexion contextuales basadas en la hora, el dia, eventos recientes
- Mucho mas efectivo que prompts estaticos

---

## 4.4 Voice Cloning

### ElevenLabs
- Clonacion de voz con 30 segundos de audio
- Calidad de voz extremadamente natural
- API disponible
- Precio: Plans desde ~$5/mes (Creator) con ~100k chars
- 29 idiomas incluyendo espanol
- **OPCION PREMIUM**: Leer afirmaciones en la voz del usuario o de un ser querido

### Alternativas on-device:
- **Coqui XTTS v2**: Open-source, clonacion con 6 segundos de audio, pero requiere GPU potente
- **Piper TTS**: No soporta voice cloning, pero tiene voces naturales y es ultra-ligero

---

## 4.5 Deteccion de Emocion por Voz

**Modelos disponibles**:
- **wav2vec 2.0 + clasificador**: Facebook/Meta, fine-tuned para emotion detection
- **SpeechBrain**: Toolkit open-source con modelos de emotion recognition
- **Hume AI**: API comercial para analisis emocional de voz
- **MediaPipe Audio Classification**: Podria entrenarse para emociones basicas

**Uso en la app**: Detectar el estado emocional del usuario cuando dice su afirmacion matutina, y ajustar el contenido del dia en base a eso.

---

## 4.6 AI Sleep Coach (Claude-powered)

### Arquitectura propuesta:
1. **Contexto necesario**: Datos de sueno (duracion, fases, ronquidos, wake-ups), historial de gratitud, estado emocional, objetivos, hora actual
2. **System prompt**: Experto en CBT-I (Cognitive Behavioral Therapy for Insomnia), ciencia del sueno, bienestar emocional
3. **RAG**: Base de conocimiento con protocolos de CBT-I, investigacion de sueno, tecnicas de relajacion
4. **Personalizacion**: El coach aprende de los patrones del usuario a lo largo del tiempo

### Costo: Claude Haiku 4.5 a $0.22/usuario/mes hace esto viable incluso en plan gratuito.

---

# 5. NOTIFICACIONES E INTEGRACION CON EL SISTEMA

## 5.1 Exact Alarms (Android 12-16)

### Permisos:
| Android | Permiso | Granted by |
|---------|---------|------------|
| 12 (API 31) | SCHEDULE_EXACT_ALARM | Usuario |
| 13+ (API 33) | USE_EXACT_ALARM | Sistema (automatico) |
| 13+ (API 33) | SCHEDULE_EXACT_ALARM | Usuario (revocable) |

### USE_EXACT_ALARM vs SCHEDULE_EXACT_ALARM:
- `USE_EXACT_ALARM`: Granted automaticamente, NO revocable - para alarm clock apps
- `SCHEDULE_EXACT_ALARM`: Requiere permiso del usuario, revocable

### APIs de AlarmManager:
```
setExact()                      -> Preciso, respeta battery saver
setExactAndAllowWhileIdle()     -> Preciso, bypassa Doze mode
setAlarmClock()                 -> MAXIMO precision, sale de low-power
```

### Para nuestra app (ALARM CLOCK):
- Usar **`setAlarmClock()`** con `USE_EXACT_ALARM` permission
- Esto garantiza precision absoluta y sale de cualquier modo de ahorro
- Sistema muestra icono de alarma automaticamente

### Android 14+ cambios:
- Fresh install: `SCHEDULE_EXACT_ALARM` NO pre-granted
- `setWindow()` minimo: 10 minutos
- Backup/restore: Permiso denegado (re-request needed)

---

## 5.2 Full-Screen Intent para Alarma

```xml
<uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT"/>
<uses-permission android:name="android.permission.USE_EXACT_ALARM"/>
```

- Combinar con `setAlarmClock()` + PendingIntent a AlarmActivity
- Muestra pantalla completa sobre lockscreen
- **REQUIERE native module** (no disponible en expo-notifications directamente)

---

## 5.3 Android Widgets

### Jetpack Glance (Compose):
- Recomendado por Google para widgets
- APIs de Compose para widgets
- Soporte de resizing, responsive layouts
- Android 12+: Layouts adaptativos

### Desde React Native:
- **No hay soporte nativo** de widgets en React Native/Expo
- **Solucion**: Crear widget como native Kotlin module con Jetpack Glance
- Expo Modules API permite crear modulos nativos que se integran con Expo

### Lock Screen Widgets (Android 16+):
- Android 16 planea widgets en lock screen (similar a iOS)
- APIs aun no estables/documentadas publicamente
- Preparar con Jetpack Glance facilita la transicion

---

## 5.4 Android 17 MinMode AOD

- **Anunciado pero sin timeline confirmado** para acceso de terceros
- MinMode permitiria contenido custom en Always-On Display
- Actualmente: Solo OEMs controlan el AOD
- **Preparacion**: Diseno de widgets ligeros que puedan migrar a AOD cuando APIs esten disponibles

---

## 5.5 Dynamic Wallpaper con Texto

### WallpaperManager API:
- `WallpaperManager.setBitmap()` - cambiar wallpaper programaticamente
- Permiso: `SET_WALLPAPER`
- Se puede generar un Bitmap con Canvas que incluya texto (afirmacion del dia)
- Actualizar diariamente via scheduled task

### Implementacion:
1. Generar imagen con Canvas nativo (Kotlin)
2. Renderizar texto de afirmacion sobre fondo
3. Aplicar como wallpaper via WallpaperManager
4. Schedule update diario

### Limitacion: Requiere native module custom (no hay libreria de React Native para esto).

---

# 6. CONSIDERACIONES CROSS-PLATFORM

## 6.1 Kotlin Multiplatform + Compose Multiplatform

**Estado 2026**: Estable para logica compartida, Compose Multiplatform estable para Android + Desktop, beta para iOS.

**No recomendado como reemplazo de React Native para esta app**: Si ya elegimos React Native/Expo, agregar KMP seria complejidad innecesaria.

## 6.2 React Native + Native Kotlin Modules (HIBRIDO)

**Este es el approach correcto**:
- **React Native (Expo)**: App principal, UI, navegacion, logica de negocio
- **Native Kotlin modules**: Widgets, AOD, Foreground Service para sleep tracking, sonar, exact alarms, full-screen intent

### Expo Modules API:
- Permite crear modulos nativos en Kotlin/Swift
- Se integran con `npx expo prebuild`
- Acceso a JSI para performance
- Config plugins para permisos y AndroidManifest

### Flujo:
```
Expo App (TypeScript)
    |
    |-- expo-modules-api (Kotlin)
    |       |-- SleepTrackingModule (Foreground Service + Sensors)
    |       |-- SonarModule (AudioTrack + AudioRecord)
    |       |-- AlarmModule (AlarmManager + Full-screen Intent)
    |       |-- WidgetModule (Jetpack Glance)
    |       |-- WallpaperModule (WallpaperManager)
    |
    |-- expo-notifications (scheduled alarms backup)
    |-- expo-sensors (accelerometer for basic tracking)
    |-- react-native-vision-camera (smile CAPTCHA)
    |-- react-native-skia (sleep graphs)
    |-- react-native-mmkv (local storage)
    |-- react-native-audio-api (audio processing)
```

---

# 7. EVALUACION DE FACTIBILIDAD

## Rating: 1 (trivial) a 5 (muy dificil)

| Feature | Factibilidad | Esfuerzo | Notas |
|---------|:----------:|:--------:|-------|
| **Sleep tracking via acelerometro** | 4/5 | Medio | Requiere Foreground Service. Algoritmo bien documentado |
| **Sleep tracking via sonar/ultrasound** | 3/5 | Alto | Tecnica probada (Sleep as Android). Requiere native module custom con AudioTrack/AudioRecord + FFT |
| **Deteccion de ronquidos via mic + ML** | 4/5 | Medio | YAMNet (3.7MB) ya clasifica "Snoring". MediaPipe Audio Classification. Foreground Service requerido |
| **Sleep talk recording + transcription** | 4/5 | Medio | Detectar voz con Audio Classification + transcribir con Whisper Tiny (75MB on-device) |
| **Smart alarm (wake in light sleep)** | 3/5 | Alto | Requiere algoritmo confiable de fases de sueno. Combinacion acelerometro + audio mejora precision |
| **AOD custom content** | 1/5 | N/A | No hay APIs publicas para terceros. Imposible hasta Android 17+ MinMode |
| **Lock screen widgets** | 2/5 | Alto | Android 16+ feature, APIs no estables aun. Jetpack Glance prepara el camino |
| **Dynamic wallpaper con texto** | 5/5 | Bajo | WallpaperManager API directa. Solo requiere native module simple |
| **On-device speech recognition (CAPTCHA)** | 5/5 | Bajo-Medio | Whisper Tiny on-device (75MB, ~273MB RAM). Perfectamente viable en Xiaomi 15T Pro |
| **On-device TTS para afirmaciones** | 5/5 | Bajo | Android System TTS gratuito. Piper TTS para voces premium offline (15-75MB) |
| **AI coaching personalizado (cloud)** | 5/5 | Medio | Claude Haiku 4.5 a $0.22/user/mes. Vercel AI SDK con streaming |
| **Wearable integration** | 4/5 | Bajo | Via Health Connect API. No BLE directo necesario |
| **Background audio recording all night** | 4/5 | Medio | Foreground Service con notificacion permanente. Consumo de bateria ~10-15% overnight |
| **Face detection (smile CAPTCHA)** | 5/5 | Bajo | VisionCamera + MediaPipe Face Detection. Bien soportado |
| **Graficos de sueno hermosos** | 5/5 | Medio | React Native Skia. Capacidad completa de drawing 2D |
| **Offline-first con sync** | 5/5 | Medio | expo-sqlite + react-native-mmkv. WatermelonDB si se necesita sync |

---

# 8. STACK TECNOLOGICO RECOMENDADO

## Core
- **Framework**: Expo SDK 55 + React Native 0.83 (New Architecture)
- **Routing**: Expo Router v4
- **Styling**: NativeWind v4 (Tailwind CSS)
- **Storage**: react-native-mmkv v4 (settings) + expo-sqlite (datos de sueno/gratitud)
- **Graphics**: @shopify/react-native-skia v2.5 (graficos de sueno)
- **Animations**: react-native-reanimated 4

## AI (On-Device)
- **Speech Recognition**: whisper.cpp (modelo Tiny, 75MB)
- **Audio Classification**: YAMNet via LiteRT/MediaPipe (ronquidos, voz)
- **TTS**: Android System TTS + Piper TTS (voces premium offline)
- **LLM local**: Llama 3.2 1B quantized (afirmaciones offline, 1GB)
- **Face Detection**: MediaPipe Face Detection via VisionCamera frame processor

## AI (Cloud)
- **Wellness Coach**: Claude Haiku 4.5 ($1/$5 per MTok)
- **SDK**: Vercel AI SDK (streaming, tool calling)
- **Voice Premium**: ElevenLabs API (afirmaciones en voz natural)
- **Fallback**: GPT-4o-mini para reducir costos

## Native Modules (Kotlin via Expo Modules API)
- SleepTrackingService (Foreground Service + acelerometro)
- SonarEngine (AudioTrack + AudioRecord + FFT)
- AlarmEngine (AlarmManager.setAlarmClock + Full-screen Intent)
- WidgetProvider (Jetpack Glance)
- WallpaperUpdater (WallpaperManager + Canvas)

## Health & Sensors
- Health Connect API 1.1.0
- Android Sensor API (acelerometro, luz, proximidad)
- expo-sensors (acceso basico desde JS)

---

# 9. RIESGOS Y MITIGACIONES

| Riesgo | Probabilidad | Impacto | Mitigacion |
|--------|:----------:|:-------:|-----------|
| Gemini Nano no disponible en Xiaomi | Alta | Medio | Usar whisper.cpp + Llama 3.2 en lugar de Gemini Nano |
| Background recording killed by Android | Media | Alto | Foreground Service + wake lock + optimize battery exception |
| Sonar drains battery significantly | Media | Medio | Ofrecer ambos modos (sonar vs acelerometro), dejar elegir al usuario |
| expo-task-manager insuficiente | Alta | Alto | Native Kotlin modules para todo lo critico en background |
| Full-screen alarm blocked by OEM | Baja | Alto | Fallback a notificacion high-priority con custom sound |
| TTS quality insufficient | Baja | Bajo | Multiple fallbacks: System TTS -> Piper -> ElevenLabs API |
| Whisper Tiny precision insuficiente | Baja | Medio | Modelo Base (142MB) como alternativa, o usar phrase matching en lugar de transcripcion perfecta |

---

# 10. PROXIMOS PASOS

1. **Proof of Concept**: Foreground Service con grabacion de audio + clasificacion de ronquidos (YAMNet)
2. **Proof of Concept**: Whisper Tiny on-device para reconocimiento de afirmaciones
3. **Proof of Concept**: Sonar/ultrasound basico con AudioTrack + AudioRecord
4. **Definir MVP**: Alarma inteligente + afirmaciones + gratitud (sin sonar, sin sleep tracking avanzado)
5. **Arquitectura de datos**: Schema para sleep data, affirmations, gratitude entries
6. **Diseno UI**: Wireframes con enfoque en Gruvbox theme / dark mode
