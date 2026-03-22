# AI Personalization Research: Affirmations, Images & Personalization Engine

> Research date: 2026-03-22
> Context: Amanecer wellness app — Expo SDK 55, React Native 0.83, Supabase backend

---

## 1. AI-Personalized Affirmations

### 1.1 Model Selection: Claude Haiku 3.5 (Winner)

| Model | Input/1M tokens | Output/1M tokens | Latency | Quality |
|-------|----------------|-------------------|---------|---------|
| Claude Haiku 3.5 | $0.80 | $4.00 | ~500ms | Excellent for structured generation |
| GPT-4o-mini | $0.15 | $0.60 | ~600ms | Good, slightly less nuanced |
| Gemini 2.0 Flash | $0.10 | $0.40 | ~400ms | Good, cheapest option |

**Recommendation: Claude Haiku 3.5** for primary generation.

Rationale:
- Already using Claude ecosystem (ai-prompts package exists)
- Superior quality for emotional/wellness content in Spanish
- Prompt caching reduces input cost to $0.08/1M (90% discount on cache hits)
- The existing `AFFIRMATION_GENERATION_PROMPT` in `packages/ai-prompts` is well-designed for Haiku
- Batch API gives additional 50% discount for non-urgent generation

**Fallback: GPT-4o-mini** if Claude API has outages. At $0.15/$0.60 per 1M tokens, it's 5x cheaper but slightly less nuanced for Spanish emotional content.

### 1.2 Context to Send (User Data Summary)

Build a structured context object on the **Edge Function** (never on client). The Edge Function queries Supabase directly.

```typescript
// supabase/functions/generate-affirmations/context.ts
interface AffirmationContext {
  // User profile (from users table)
  chronotype: 'early_bird' | 'intermediate' | 'night_owl';
  language: string;
  goals: string[]; // from onboarding settings

  // Temporal
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  dayOfWeek: string;
  season: string;

  // Mood summary (aggregated, not raw entries)
  recentMoodAvg: number; // 1-5 average of last 7 days
  moodTrend: 'improving' | 'stable' | 'declining';

  // Sleep summary (aggregated)
  avgSleepScore: number | null; // last 7 days
  avgSleepDuration: number | null; // minutes
  sleepTrend: 'improving' | 'stable' | 'declining';

  // Gratitude themes (extracted keywords, NOT raw entries)
  recentGratitudeThemes: string[]; // e.g. ["familia", "naturaleza", "trabajo"]

  // Streak status
  currentStreak: number;
  streakFeature: string;
  gardenStage: string;
  justBrokeStreak: boolean; // missed yesterday

  // Affirmation history
  recentCategories: string[]; // categories shown in last 7 days (to avoid repetition)
  favoriteCategories: string[]; // categories user favorites most
}
```

**Privacy rules — what NEVER to send:**
- Raw gratitude entry text (send extracted themes only)
- Raw mood notes
- Audio recordings or transcriptions
- User's email or real name
- Sleep audio events (snoring data)
- Any PII beyond chronotype and language

### 1.3 Batch Generation Strategy

Generate **7 affirmations per batch** (one week), not one per request.

```
Trigger: Weekly, Sunday night (or first app open after Sunday)
Fallback trigger: When batch runs out (user cycles through all 7)
Storage: SQLite affirmations table with source='ai'
```

**Prompt for batch generation:**

```typescript
const BATCH_GENERATION_PROMPT = `Generate 7 personalized affirmations for this user's upcoming week.

User context:
${JSON.stringify(context)}

Requirements:
1. Each affirmation must be unique and not repeat recent ones
2. Mix categories based on what the user needs:
   - If mood is declining: more self-compassion and calm
   - If sleep is poor: more sleep-focused and calming
   - If streak is strong: celebrate consistency
   - If streak just broke: gentle encouragement, zero guilt
3. Morning affirmations (indices 0-2): energizing, forward-looking
4. Evening affirmations (indices 3-5): calming, reflective
5. Wildcard (index 6): based on strongest need or favorite category
6. Language: ${context.language}
7. Progressive approach: if moodAvg < 3, focus on self-compassion over achievement
8. Reference gratitude themes subtly (e.g., if "familia" is a theme: "Mi familia es mi ancla...")

Return JSON array of 7 objects:
[{
  "text": "affirmation text",
  "categoryId": "cat_xxx",
  "timeOfDay": "morning" | "evening" | "any",
  "reason": "why this was chosen (for debugging, not shown to user)"
}]`;
```

### 1.4 Cost Estimation Per User Per Month

**Token calculation for weekly batch:**
- System prompt (cached): ~300 tokens input, $0 after first call (cache hit)
- User context: ~400 tokens input
- Generation prompt template: ~200 tokens input
- Output (7 affirmations + metadata): ~500 tokens output
- Total per batch: ~600 input + ~500 output

**Monthly cost per user (4 batches/month):**
- Input: 4 x 600 = 2,400 tokens x $0.80/1M = $0.00192
- Output: 4 x 500 = 2,000 tokens x $4.00/1M = $0.008
- **Total: ~$0.01 per user per month**

**With prompt caching (90% discount on cached system prompt):**
- Even cheaper: ~$0.009 per user per month

**At scale:**

| Users | Monthly AI cost | With Batch API (50% off) |
|-------|----------------|--------------------------|
| 100 | $1.00 | $0.50 |
| 1,000 | $10.00 | $5.00 |
| 10,000 | $100.00 | $50.00 |
| 100,000 | $1,000.00 | $500.00 |

This is extremely affordable. Even at 100K users, affirmation generation costs $500-1000/month.

### 1.5 Offline Fallback

```
┌─────────────────────────────────────────────┐
│ Sync Strategy                               │
│                                             │
│ 1. Weekly batch → stored in SQLite          │
│    (source='ai', 7 affirmations)            │
│                                             │
│ 2. If offline and batch exhausted:          │
│    → Fall back to builtin affirmations      │
│    (65+ already in seed data)               │
│                                             │
│ 3. If AI API fails:                         │
│    → Use builtin affirmations               │
│    → Retry batch generation next day        │
│                                             │
│ 4. Priority for display:                    │
│    AI personalized > user favorites >       │
│    builtin not-recently-shown               │
└─────────────────────────────────────────────┘
```

The existing `getTodayAffirmation()` in `affirmationService.ts` already handles rotation of unseen affirmations. Extend it to prefer `source='ai'` first.

### 1.6 Progressive Affirmation Design (Anti-Toxic-Positivity)

The existing `AFFIRMATION_GENERATION_PROMPT` in `packages/ai-prompts` already handles this well with:
- Future-oriented language ("I am becoming...")
- No unrealistic superlatives
- Match intensity to emotional state
- Self-compassion for low moods

**Additional rules for the batch generator:**

```
Mood-based intensity ladder:
- Mood 1-2 (struggling): "It's okay to not be okay. I'm doing my best."
- Mood 3 (neutral): "Each day brings new possibilities I haven't imagined."
- Mood 4-5 (thriving): "I'm building something beautiful with my consistency."

Post-streak-break messages (NEVER punishing):
- "Every garden has seasons of rest. I'm ready to plant again."
- "Starting fresh is a strength, not a failure."
- "The best time to begin again is right now."
```

---

## 2. AI-Generated Images for Affirmations

### 2.1 Approach Comparison

| Approach | Cost/image | Quality | Speed | Offline | Recommendation |
|----------|-----------|---------|-------|---------|---------------|
| DALL-E 3 (1024x1024) | $0.04-0.08 | Excellent | 5-10s | No | Too expensive at scale |
| Stability AI (SD 3.5) | $0.035-0.065 | Very good | 3-8s | No | Good but still expensive |
| Flux Schnell (Replicate) | $0.003 | Good | 1-3s | No | Best API price/speed ratio |
| Flux Schnell (fal.ai) | ~$0.002 | Good | 1-2s | No | Cheapest API option |
| Pre-made gradients + text | $0 | Good | Instant | Yes | Best for MVP and offline |
| Unsplash + text overlay | $0 | Excellent | 1-2s (download) | Cacheable | Best free option |
| On-device Skia generation | $0 | Good | <100ms | Yes | Best for dynamic/realtime |

### 2.2 Recommended Strategy: Hybrid (3 Tiers)

**Tier 1 (Free / Always available): On-device Skia generation**
- Pre-designed gradient templates (8-12 designs)
- Text rendered with Skia Paragraph API
- Works offline, instant, zero cost
- Best for: wallpaper, lock screen, AOD, widget, daily display

**Tier 2 (Free / Needs network): Unsplash backgrounds**
- Nature/calm photos from Unsplash API (free, 5000 req/hour in production)
- Text overlay with Skia
- Cache 20-30 images locally for offline use
- Best for: sharing, premium feel, variety
- Requires attribution (Unsplash + photographer credit)

**Tier 3 (Premium / AI-generated): Flux Schnell via fal.ai**
- Only for premium users or special occasions (streak milestones, achievements)
- Generate once, cache forever in SQLite
- At $0.002-0.003/image, generate 4/month for premium users = $0.008-0.012/month
- Best for: unique personalized backgrounds, celebration images

### 2.3 AMOLED-Optimized Design

For true black AMOLED backgrounds:

```typescript
// Design tokens for affirmation images
const AMOLED_IMAGE_TOKENS = {
  // Backgrounds
  backgrounds: {
    trueBlack: '#000000',
    darkGradients: [
      ['#000000', '#1a0a2e'], // Black to deep purple
      ['#000000', '#0a1628'], // Black to deep navy (no aggressive blue)
      ['#000000', '#1a1200'], // Black to dark amber
      ['#000000', '#0d1a0d'], // Black to dark sage
      ['#0a0a0a', '#1a0f00'], // Near-black to dark warm brown
    ],
  },
  // Text colors that pop on AMOLED black
  textColors: {
    warm: '#FFD54F',    // Amber (matches app primary)
    soft: '#E0E0E0',    // Warm gray
    white: '#FAFAF8',   // Warm white (not pure white — less eye strain)
    accent: '#CE93D8',  // Soft lavender
    sage: '#AED581',    // Soft green
  },
  // Typography
  fonts: {
    primary: 'Inter-SemiBold',    // Main affirmation text
    secondary: 'Inter-Regular',    // Category/attribution
  },
  fontSize: {
    affirmation: 24,  // Large, readable
    category: 14,
    attribution: 10,
  },
  // Burn-in prevention for AOD
  aod: {
    maxBrightness: 0.1,
    shiftPixels: 4,
    shiftIntervalMs: 60000,
  },
};
```

### 2.4 Text Rendering on Images with React Native Skia

React Native Skia is already compatible with Expo SDK 55 and RN 0.83. It provides:

1. **Paragraph API** for text layout (word wrapping, alignment)
2. **makeImageSnapshot()** for exporting canvas to image bytes
3. **Offscreen rendering** via Skia Surface for headless image generation

```typescript
// Conceptual implementation: generate affirmation image with Skia
import {
  Canvas,
  Skia,
  Paragraph,
  TextAlign,
  LinearGradient,
  Rect,
  useFont,
  makeImageFromView,
} from '@shopify/react-native-skia';

function AffirmationImageGenerator({
  text,
  gradient,
  textColor,
  width,
  height,
}: Props) {
  const canvasRef = useRef(null);
  const font = useFont(require('@/assets/fonts/Inter-SemiBold.otf'), 24);

  // Build paragraph with Skia's text layout engine
  const paragraph = useMemo(() => {
    if (!font) return null;
    const paraStyle = Skia.ParagraphStyle({
      textAlign: TextAlign.Center,
    });
    const builder = Skia.ParagraphBuilder.Make(paraStyle);
    builder.pushStyle({
      fontFamilies: ['Inter'],
      fontSize: 24,
      fontStyle: { weight: 600 },
      color: Skia.Color(textColor),
    });
    builder.addText(text);
    const para = builder.build();
    para.layout(width - 48); // padding
    return para;
  }, [text, textColor, width, font]);

  return (
    <Canvas ref={canvasRef} style={{ width, height }}>
      {/* Gradient background */}
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: width, y: height }}
          colors={gradient}
        />
      </Rect>
      {/* Centered text */}
      {paragraph && (
        <Paragraph
          paragraph={paragraph}
          x={24}
          y={(height - paragraph.getHeight()) / 2}
          width={width - 48}
        />
      )}
    </Canvas>
  );
}

// Export to image file
async function exportAffirmationImage(
  canvasRef: RefObject<CanvasRef>,
): Promise<string> {
  const snapshot = canvasRef.current?.makeImageSnapshot();
  if (!snapshot) throw new Error('Failed to create snapshot');
  const bytes = snapshot.encodeToBytes(ImageFormat.PNG, 100);
  // Save to file system
  const path = `${FileSystem.cacheDirectory}affirmation-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(
    path,
    bytesToBase64(bytes),
    { encoding: FileSystem.EncodingType.Base64 },
  );
  return path;
}
```

### 2.5 Wallpaper / Lock Screen / AOD Specifics

**Wallpaper (via WallpaperManager API — native module needed):**
```
Resolution: Device screen resolution (e.g., 2772x1280 for Xiaomi 15T Pro)
Format: JPEG (smaller file) or PNG (sharp text)
Generation: Skia offscreen render at device resolution
Setting: Android WallpaperManager.setBitmap() via native module
```

**Lock screen (same WallpaperManager, different flag):**
```
WallpaperManager.FLAG_LOCK for lock screen only
Same image generation pipeline as wallpaper
```

**AOD (Already Outlined — uses overlay service):**
```
Not an image — rendered live by native AODOverlayService
Text position shifts for burn-in prevention
Uses MMKV keys already defined in displayService.ts
Maximum 10% brightness
```

**Widget (Jetpack Glance):**
```
Not an image — rendered by Glance composable
Reads MMKV keys (already implemented in displayService.ts)
Updates via WidgetModule.updateAffirmationWidget()
```

### 2.6 Image Cost at Scale

If using Tier 1+2 only (Skia + Unsplash): **$0/month at any scale**

If adding Tier 3 (AI images for premium):

| Premium users | Images/month | fal.ai cost | Replicate cost |
|--------------|-------------|------------|---------------|
| 100 | 400 | $0.80 | $1.20 |
| 1,000 | 4,000 | $8.00 | $12.00 |
| 10,000 | 40,000 | $80.00 | $120.00 |

Recommendation: Start with Tier 1+2 only. Add Tier 3 as a premium feature later.

---

## 3. Personalization Engine Architecture

### 3.1 Data Collection & Analysis

```
┌──────────────────────────────────────────────────────┐
│                 DATA SOURCES (Local)                 │
├──────────────────────────────────────────────────────┤
│ Sleep Sessions     → score, duration, efficiency,    │
│                      phases, tags, time patterns     │
│ Mood Records       → level (1-5), context, trends   │
│ Gratitude Entries  → themes (NLP extracted), mood,   │
│                      frequency, time patterns        │
│ Affirmation Views  → favorites, categories, surface, │
│                      interaction rate                │
│ Streaks            → current, longest, garden stage  │
│ Alarms             → wake time, snooze count,        │
│                      captcha completion rate         │
│ Tags               → user-defined activity/substance │
│                      tags on sleep sessions          │
│ Settings           → chronotype, goals, preferences  │
└──────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────┐
│            ON-DEVICE ANALYSIS (SQLite)               │
├──────────────────────────────────────────────────────┤
│ 1. Aggregate queries (weekly averages, trends)       │
│ 2. Simple pattern detection (correlations)           │
│ 3. Theme extraction from gratitude (keyword freq)    │
│ 4. User context builder → anonymized summary         │
└──────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────┐
│         EDGE FUNCTION (Supabase — Cloud)             │
├──────────────────────────────────────────────────────┤
│ Receives: anonymized context summary                 │
│ Never receives: raw text, audio, PII                 │
│ Calls: Claude Haiku API with context                 │
│ Returns: personalized content batch                  │
└──────────────────────────────────────────────────────┘
```

### 3.2 User Context Builder (On-Device)

```typescript
// features/personalization/services/contextBuilder.ts
import { db } from '@amanecer/db/client';
import {
  sleepSessions, moodRecords, gratitudeEntries,
  affirmationViews, affirmations, streaks, users,
} from '@amanecer/db/schema';
import { desc, gte, avg, count, sql, eq, and } from 'drizzle-orm';

export async function buildUserContext(userId: string): Promise<UserContext> {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const sevenDaysAgoUnix = Math.floor(sevenDaysAgo.getTime() / 1000);

  // Parallel queries for efficiency
  const [
    user,
    sleepStats,
    moodStats,
    gratitudeThemes,
    streakData,
    favCategories,
    recentAiCategories,
  ] = await Promise.all([
    // User profile
    db.select().from(users).where(eq(users.id, userId)).limit(1),

    // Sleep: avg score + duration last 7 days
    db.select({
      avgScore: avg(sleepSessions.sleepScore),
      avgDuration: avg(sleepSessions.duration),
      sessionCount: count(),
    }).from(sleepSessions).where(
      and(
        eq(sleepSessions.userId, userId),
        gte(sleepSessions.createdAt, sevenDaysAgoUnix),
      ),
    ),

    // Mood: average and trend
    db.select({
      avgLevel: avg(moodRecords.level),
      recordCount: count(),
    }).from(moodRecords).where(
      and(
        eq(moodRecords.userId, userId),
        gte(moodRecords.createdAt, sevenDaysAgoUnix),
      ),
    ),

    // Gratitude: extract tag frequencies (themes)
    db.select({ tags: gratitudeEntries.tags })
      .from(gratitudeEntries)
      .where(
        and(
          eq(gratitudeEntries.userId, userId),
          gte(gratitudeEntries.createdAt, sevenDaysAgoUnix),
        ),
      )
      .limit(10),

    // Streaks
    db.select().from(streaks)
      .where(eq(streaks.userId, userId)),

    // Favorite affirmation categories
    db.select({
      categoryId: affirmations.categoryId,
      favCount: count(),
    }).from(affirmations).where(
      and(
        eq(affirmations.userId, userId),
        eq(affirmations.isFavorite, true),
      ),
    ).groupBy(affirmations.categoryId)
     .orderBy(desc(count()))
     .limit(3),

    // Recently shown AI categories (to avoid repetition)
    db.select({ categoryId: affirmations.categoryId })
      .from(affirmations)
      .where(
        and(
          eq(affirmations.source, 'ai'),
          gte(affirmations.lastViewedAt, sevenDaysAgoUnix),
        ),
      ),
  ]);

  // Compute mood trend (compare first half vs second half of week)
  // ... (omitted for brevity, simple comparison of averages)

  // Extract themes from gratitude tags
  const themes = extractThemes(gratitudeThemes.map(e => e.tags));

  // Determine time of day
  const hour = now.getHours();
  const timeOfDay = hour < 12 ? 'morning'
    : hour < 17 ? 'afternoon'
    : hour < 21 ? 'evening'
    : 'night';

  return {
    chronotype: user[0]?.chronotype ?? 'intermediate',
    language: user[0]?.language ?? 'es',
    goals: [], // from onboarding settings table
    timeOfDay,
    dayOfWeek: now.toLocaleDateString('en', { weekday: 'long' }),
    season: getSeason(now),
    recentMoodAvg: Number(moodStats[0]?.avgLevel) || 3,
    moodTrend: 'stable', // computed
    avgSleepScore: Number(sleepStats[0]?.avgScore) || null,
    avgSleepDuration: Number(sleepStats[0]?.avgDuration) || null,
    sleepTrend: 'stable', // computed
    recentGratitudeThemes: themes,
    currentStreak: Math.max(...streakData.map(s => s.currentDays), 0),
    streakFeature: streakData[0]?.feature ?? 'gratitude',
    gardenStage: streakData[0]?.gardenStage ?? 'seed',
    justBrokeStreak: false, // computed from lastActiveDate
    recentCategories: recentAiCategories.map(r => r.categoryId),
    favoriteCategories: favCategories.map(r => r.categoryId),
  };
}

function extractThemes(tagArrays: string[]): string[] {
  const freq: Record<string, number> = {};
  for (const raw of tagArrays) {
    try {
      const tags = JSON.parse(raw) as string[];
      for (const tag of tags) {
        freq[tag] = (freq[tag] ?? 0) + 1;
      }
    } catch { /* skip malformed */ }
  }
  return Object.entries(freq)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([tag]) => tag);
}
```

### 3.3 Pattern Detection (On-Device)

Simple correlation analysis using existing SQLite data:

```typescript
// features/personalization/services/patternDetector.ts

/** Detect if a tag correlates with better/worse sleep */
export async function detectTagSleepCorrelation(
  userId: string,
): Promise<TagCorrelation[]> {
  // Uses the existing sleepSessionTags join concept
  // Query: AVG(sleepScore) grouped by tag, compared to overall AVG
  // Minimum 3 data points per tag for significance
  // Result: "caffeine after 2pm → -15% sleep score" etc.
}

/** Detect best sleep patterns */
export async function detectBestSleepPatterns(
  userId: string,
): Promise<SleepPattern[]> {
  // Query: sessions with score > 80, group by:
  //   - day of week
  //   - bedtime hour bracket
  //   - tags present
  // Result: "You sleep best on weekdays when in bed before 11pm"
}

/** Detect mood-sleep correlation */
export async function detectMoodSleepCorrelation(
  userId: string,
): Promise<number> {
  // Pearson correlation between mood level and previous night's sleep score
  // Result: coefficient -1 to 1
}
```

These are simple SQL aggregations, not ML. They run on-device against SQLite and provide data for the AI context without sending raw data to the cloud.

### 3.4 Privacy Architecture

```
┌─────────────────────────────────────────────────────┐
│                    NEVER LEAVES DEVICE              │
├─────────────────────────────────────────────────────┤
│ - Raw gratitude entry text                          │
│ - Raw mood notes                                    │
│ - Sleep audio recordings                            │
│ - Sleep talk transcriptions                         │
│ - Photo URIs                                        │
│ - Voice note URIs                                   │
│ - User email / display name                         │
│ - Device identifiers                                │
│ - Location data                                     │
│ - Any biometric data                                │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│         SENT TO EDGE FUNCTION (anonymized)          │
├─────────────────────────────────────────────────────┤
│ - Chronotype (enum)                                 │
│ - Language preference                               │
│ - Goal categories (not descriptions)                │
│ - Mood average (number, not notes)                  │
│ - Sleep score average (number)                      │
│ - Sleep duration average (number)                   │
│ - Gratitude theme keywords (extracted, not text)    │
│ - Streak count (number)                             │
│ - Time of day (enum)                                │
│ - Favorite affirmation categories                   │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│         SENT TO CLAUDE API (from Edge Function)     │
├─────────────────────────────────────────────────────┤
│ - Same anonymized context (no user ID)              │
│ - System prompt (cached)                            │
│ - NO conversation history for affirmation gen       │
│ - Claude never stores this data (API, not training) │
└─────────────────────────────────────────────────────┘
```

---

## 4. Practical Implementation Plan

### 4.1 API Security: Edge Functions (Not Client-Side)

**The Anthropic API key MUST NEVER be in the mobile app.** All AI calls go through Supabase Edge Functions.

```
Mobile App                    Supabase Edge Function           Claude API
─────────                    ──────────────────────           ──────────
   │                                │                              │
   │  POST /generate-affirmations   │                              │
   │  (with Supabase JWT auth)      │                              │
   │ ──────────────────────────────>│                              │
   │                                │  Validate JWT                │
   │                                │  Check rate limit            │
   │                                │  Query user context from DB  │
   │                                │  Build anonymized summary    │
   │                                │                              │
   │                                │  POST /messages              │
   │                                │  (with ANTHROPIC_API_KEY)    │
   │                                │ ────────────────────────────>│
   │                                │                              │
   │                                │  <── 7 affirmations (JSON)   │
   │                                │<─────────────────────────────│
   │                                │                              │
   │                                │  Store in Supabase DB        │
   │                                │  (syncs to local SQLite)     │
   │                                │                              │
   │  <── 7 affirmations            │                              │
   │<───────────────────────────────│                              │
```

```typescript
// supabase/functions/generate-affirmations/index.ts
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

const anthropic = new Anthropic({
  apiKey: Deno.env.get('ANTHROPIC_API_KEY')!, // Stored as Edge Function secret
});

Deno.serve(async (req) => {
  // 1. Auth: verify Supabase JWT
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return new Response('Unauthorized', { status: 401 });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data: { user }, error: authError } = await supabase.auth.getUser(
    authHeader.replace('Bearer ', ''),
  );
  if (authError || !user) return new Response('Unauthorized', { status: 401 });

  // 2. Rate limit: max 1 batch per day per user
  const { data: lastGen } = await supabase
    .from('ai_generation_log')
    .select('created_at')
    .eq('user_id', user.id)
    .eq('type', 'affirmation_batch')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (lastGen) {
    const hoursSince = (Date.now() - new Date(lastGen.created_at).getTime()) / 3600000;
    if (hoursSince < 20) {
      return new Response(
        JSON.stringify({ error: 'Rate limit: 1 batch per day' }),
        { status: 429 },
      );
    }
  }

  // 3. Build context (query DB directly, not from client)
  const context = await buildContextFromDB(supabase, user.id);

  // 4. Generate with Claude Haiku
  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 800,
    system: [{
      type: 'text',
      text: AFFIRMATION_SYSTEM_PROMPT,
      cache_control: { type: 'ephemeral' },
    }],
    messages: [{
      role: 'user',
      content: `Generate 7 personalized affirmations.\n\nContext:\n${JSON.stringify(context)}`,
    }],
  });

  const affirmations = JSON.parse(
    response.content[0].type === 'text' ? response.content[0].text : '[]',
  );

  // 5. Log generation (for rate limiting and cost tracking)
  await supabase.from('ai_generation_log').insert({
    user_id: user.id,
    type: 'affirmation_batch',
    input_tokens: response.usage.input_tokens,
    output_tokens: response.usage.output_tokens,
    model: 'claude-haiku-4-5',
  });

  return new Response(JSON.stringify({ affirmations }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
```

### 4.2 Rate Limiting Per User

```
┌─────────────────────────────────────────────┐
│              Rate Limits                    │
├─────────────────────────────────────────────┤
│ Affirmation batch:  1 per day (free)        │
│                     2 per day (premium)      │
│ AI Coach messages:  10 per day (free)        │
│                     50 per day (premium)     │
│ Sleep insights:     1 per week               │
│ Image generation:   0 (free)                 │
│                     4 per month (premium)    │
├─────────────────────────────────────────────┤
│ Implementation: ai_generation_log table     │
│ Check: Edge Function before calling API     │
│ Enforcement: server-side only (not client)  │
└─────────────────────────────────────────────┘
```

### 4.3 Caching Strategy

```
Layer 1: SQLite (permanent, survives app kill)
  - Generated affirmations with source='ai'
  - Sleep insights
  - AI coach conversations

Layer 2: MMKV (fast access, preferences)
  - Current week's affirmation IDs
  - Last generation timestamp
  - Widget/AOD/Lock screen text (read by native modules)

Layer 3: TanStack Query (in-memory, auto-invalidation)
  - API responses cached with staleTime: 24h
  - Background refetch when app regains focus

Layer 4: Prompt caching (API-side)
  - Claude system prompt cached (saves 90% on input tokens)
  - cache_control: { type: 'ephemeral' } on system messages
```

### 4.4 Total Cost at Scale (All AI Features)

| Users | Affirmations | Coach (avg 5 msg/user/mo) | Sleep insights | Images (premium 10%) | TOTAL |
|-------|-------------|---------------------------|---------------|---------------------|-------|
| 100 | $1 | $2 | $0.50 | $0.08 | ~$4/mo |
| 1,000 | $10 | $20 | $5 | $0.80 | ~$36/mo |
| 10,000 | $100 | $200 | $50 | $8 | ~$358/mo |
| 100,000 | $1,000 | $2,000 | $500 | $80 | ~$3,580/mo |

These costs are very manageable. The AI Coach is the most expensive feature at scale, not affirmation generation.

### 4.5 Implementation Phases

**Phase 1 (MVP — No AI, works offline):**
- Use existing 65+ builtin affirmations in seed data
- Time-of-day selection (morning vs evening categories)
- Skia-based image generation with gradient templates
- Share as image via system share sheet

**Phase 2 (Add AI personalization):**
- Supabase Edge Function for affirmation batch generation
- Context builder on device
- Weekly batch of 7 personalized affirmations
- Fallback to builtin when offline/failed

**Phase 3 (Smart personalization):**
- Pattern detection (tag-sleep correlations)
- Mood-based affirmation intensity
- Streak-aware messaging
- Gratitude theme integration

**Phase 4 (Premium features):**
- AI-generated images via Flux Schnell
- Unsplash integration for nature backgrounds
- Wallpaper/lock screen auto-update
- Enhanced AI Coach with sleep insights

### 4.6 New Files to Create

```
packages/ai-prompts/src/
  affirmation-batch.ts        # Batch generation prompt + context types
  sleep-insight.ts            # Weekly insight prompt (exists conceptually)

features/personalization/
  services/
    contextBuilder.ts          # Build anonymized user context
    patternDetector.ts         # On-device correlation analysis
    affirmationGenerator.ts    # Orchestrate batch generation + fallback
  hooks/
    usePersonalizedAffirmation.ts  # Hook for components
    useAffirmationImage.ts     # Hook for Skia image generation

features/affirmations/
  components/
    AffirmationImage.tsx       # Skia-based image renderer
    GradientTemplates.ts       # Pre-designed gradient configs
  services/
    imageExportService.ts      # Export Skia canvas to file
    wallpaperService.ts        # Set as wallpaper (native module)
    unsplashService.ts         # Fetch and cache nature photos

supabase/functions/
  generate-affirmations/       # Weekly batch generation
  generate-sleep-insight/      # Weekly sleep analysis
```

### 4.7 Schema Addition

Add to `packages/db/src/schema/index.ts`:

```typescript
// AI Generation Log (for rate limiting + cost tracking)
export const aiGenerationLog = sqliteTable("ai_generation_log", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  type: text("type", {
    enum: ["affirmation_batch", "sleep_insight", "coach_message", "image"],
  }).notNull(),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  model: text("model"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  index("idx_ai_gen_log_user_type").on(table.userId, table.type),
  index("idx_ai_gen_log_created").on(table.createdAt),
]);

// Affirmation Image Templates (for Skia rendering)
export const affirmationImageTemplates = sqliteTable("affirmation_image_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  gradientColors: text("gradient_colors").notNull(), // JSON array of hex colors
  textColor: text("text_color").notNull(),
  gradientDirection: text("gradient_direction").notNull().default("diagonal"),
  // diagonal | vertical | radial
  isAmoled: integer("is_amoled", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});
```

---

## Sources

- [Claude API Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [OpenAI API Pricing](https://openai.com/api/pricing/)
- [Stability AI Pricing](https://platform.stability.ai/pricing)
- [Flux Schnell on Replicate](https://replicate.com/black-forest-labs/flux-schnell)
- [AI Image API Pricing Comparison 2026](https://pricepertoken.com/image)
- [React Native Skia — Expo Docs](https://docs.expo.dev/versions/latest/sdk/skia/)
- [Skia Snapshot Views](https://shopify.github.io/react-native-skia/docs/snapshotviews/)
- [Skia Offscreen Drawing](https://dev.to/dawidzawada/offscreen-drawing-with-react-native-skia-1m5e)
- [Unsplash API Documentation](https://unsplash.com/documentation)
- [Supabase Edge Functions Security](https://supabase.com/docs/guides/functions/auth)
- [Supabase API Key Best Practices](https://supabase.com/docs/guides/api/api-keys)
