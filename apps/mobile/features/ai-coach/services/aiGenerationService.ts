import type { UserContext, SleepPattern } from "./personalizationService";

// ── Types ─────────────────────────────────────────

export type GeneratedAffirmation = {
  text: string;
  categoryId: string;
};

// ── Affirmation Templates ─────────────────────────
// Organized by category with mood/context weighting

type AffirmationPool = {
  categoryId: string;
  texts: string[];
  /** Mood range where these affirmations are most relevant (1-5) */
  moodRange: [number, number];
  /** Time of day relevance */
  timeRelevance: Array<"morning" | "afternoon" | "evening" | "night">;
  /** Tags for matching against goals */
  goalTags: string[];
};

const AFFIRMATION_POOLS: AffirmationPool[] = [
  // Self-compassion (low mood)
  {
    categoryId: "confidence",
    moodRange: [1, 2.5],
    timeRelevance: ["morning", "afternoon", "evening", "night"],
    goalTags: ["bienestar", "salud_mental", "autoestima"],
    texts: [
      "Esta bien no estar bien. Me doy permiso para sentir lo que siento.",
      "Soy suficiente, incluso en mis dias dificiles.",
      "Merezco la misma compasion que le daria a un amigo.",
      "Este momento pasara. Estoy aprendiendo a ser paciente conmigo.",
      "No necesito ser perfecto/a para ser valioso/a.",
      "Cada dia es una nueva oportunidad para tratarme con carino.",
      "Mis sentimientos son validos. Los honro sin juzgarme.",
      "Estoy haciendo lo mejor que puedo con lo que tengo hoy.",
    ],
  },
  // Calm & rest (sleep-focused)
  {
    categoryId: "calm",
    moodRange: [1, 4],
    timeRelevance: ["evening", "night"],
    goalTags: ["sueno", "descanso", "relajacion", "dormir"],
    texts: [
      "Mi mente se aquieta y mi cuerpo se relaja. El descanso viene naturalmente.",
      "Suelto las preocupaciones del dia. Manana tendre nueva energia.",
      "Cada respiracion profunda me acerca a un sueno reparador.",
      "Merezco descansar. Mi cuerpo sabe como recuperarse.",
      "La noche es mi aliada. Me entrego al descanso con confianza.",
      "Dejo ir lo que no puedo controlar. Ahora es momento de paz.",
      "Mi habitacion es mi santuario. Aqui estoy seguro/a y en calma.",
      "El sueno es un regalo que me doy cada noche.",
    ],
  },
  // Morning energy
  {
    categoryId: "growth",
    moodRange: [2.5, 5],
    timeRelevance: ["morning"],
    goalTags: ["productividad", "crecimiento", "metas", "habitos"],
    texts: [
      "Hoy elijo empezar con intencion. Cada paso cuenta.",
      "Buenos dias. Estoy agradecido/a por esta nueva oportunidad.",
      "Tengo la energia y la claridad para hacer lo que importa hoy.",
      "Este dia es mio. Lo lleno de proposito y presencia.",
      "Me levanto con gratitud y camino con confianza.",
      "Cada manana es un lienzo en blanco. Hoy pinto algo hermoso.",
      "Estoy creciendo a mi propio ritmo, y eso esta bien.",
      "Hoy me acerco un paso mas a la persona que quiero ser.",
    ],
  },
  // Gratitude-themed
  {
    categoryId: "gratitude",
    moodRange: [2, 5],
    timeRelevance: ["morning", "afternoon", "evening"],
    goalTags: ["gratitud", "bienestar", "perspectiva"],
    texts: [
      "Hay abundancia en mi vida, incluso en las cosas pequenas.",
      "Agradezco las personas que me rodean y el amor que comparten.",
      "Cada dia trae algo por lo cual estar agradecido/a.",
      "La gratitud transforma lo que tengo en suficiente.",
      "Hoy noto la belleza en los momentos ordinarios.",
      "Mi corazon esta abierto a recibir y a dar gracias.",
      "Elijo ver lo bueno, incluso cuando es dificil encontrarlo.",
      "La gratitud es mi superpoder silencioso.",
    ],
  },
  // Growth & celebration (high streaks)
  {
    categoryId: "growth",
    moodRange: [3, 5],
    timeRelevance: ["morning", "afternoon", "evening", "night"],
    goalTags: ["crecimiento", "habitos", "disciplina", "metas"],
    texts: [
      "Mis habitos estan construyendo la vida que quiero. Sigo adelante.",
      "Celebro mi constancia. Cada dia que me presento es una victoria.",
      "Estoy orgulloso/a de quien me estoy convirtiendo.",
      "Mi disciplina no es rigidez, es amor propio en accion.",
      "Los pequenos pasos diarios crean grandes transformaciones.",
      "Me reconozco el esfuerzo, no solo los resultados.",
      "Estoy en el camino correcto. La evidencia esta en mis habitos.",
      "Cada racha es prueba de que puedo confiar en mi.",
    ],
  },
  // Health & body
  {
    categoryId: "health",
    moodRange: [1, 5],
    timeRelevance: ["morning", "afternoon", "evening", "night"],
    goalTags: ["salud", "ejercicio", "cuerpo", "energia"],
    texts: [
      "Mi cuerpo es mi hogar. Lo cuido con respeto y gratitud.",
      "Elijo alimentos y habitos que nutren mi bienestar.",
      "Cada movimiento es una celebracion de lo que mi cuerpo puede hacer.",
      "Escucho a mi cuerpo. El sabe lo que necesita.",
      "Mi salud es mi prioridad. Las decisiones de hoy construyen mi manana.",
      "Respiro profundo y agradezco este cuerpo que me sostiene.",
      "Merezco energia, vitalidad y bienestar.",
      "Cuido mi cuerpo porque es el unico lugar donde vivo.",
    ],
  },
  // Returning user (welcome back)
  {
    categoryId: "confidence",
    moodRange: [1, 5],
    timeRelevance: ["morning", "afternoon", "evening", "night"],
    goalTags: [],
    texts: [
      "Volver a empezar es un acto de valentia, no de fracaso.",
      "No importa cuanto tiempo me ausente, siempre puedo retomar.",
      "Hoy elijo volver a cuidarme. Eso ya es un logro.",
      "El progreso no es lineal. Lo importante es la direccion.",
      "Me recibo de vuelta sin juicio. Aqui estoy, y eso es lo que importa.",
    ],
  },
];

// ── Gratitude Prompt Templates ────────────────────

type GratitudePromptPool = {
  category: "morning" | "evening" | "general" | "subtraction" | "person";
  texts: string[];
  moodRange: [number, number];
  depthLevel: "beginner" | "intermediate" | "deep";
};

const GRATITUDE_PROMPT_POOLS: GratitudePromptPool[] = [
  {
    category: "morning",
    moodRange: [1, 5],
    depthLevel: "beginner",
    texts: [
      "Que es algo que esperas con ganas hoy?",
      "Nombra una cosa simple que te hace feliz cada manana.",
      "Por que aspecto de tu vida te sientes agradecido/a hoy?",
      "Que persona te hace sentir seguro/a y querido/a?",
    ],
  },
  {
    category: "morning",
    moodRange: [3, 5],
    depthLevel: "intermediate",
    texts: [
      "Que habilidad o fortaleza tuya agradeces tener?",
      "Describe un momento reciente que te hizo sonreir sin razon.",
      "Que oportunidad tienes hoy que no existia hace un ano?",
    ],
  },
  {
    category: "evening",
    moodRange: [1, 5],
    depthLevel: "beginner",
    texts: [
      "Que fue lo mejor de hoy, por pequeno que sea?",
      "Alguien te hizo sentir bien hoy? Quien y como?",
      "Que momento del dia te gustaria revivir?",
      "Que aprendiste hoy que no sabias ayer?",
    ],
  },
  {
    category: "evening",
    moodRange: [3, 5],
    depthLevel: "deep",
    texts: [
      "Que desafio de hoy te ayudo a crecer como persona?",
      "Describe con detalle un momento de conexion genuina que tuviste hoy.",
      "Que parte de tu rutina diaria agradeces mas y por que?",
    ],
  },
  {
    category: "subtraction",
    moodRange: [1, 3],
    depthLevel: "intermediate",
    texts: [
      "Como seria tu vida sin [una persona importante]? Que aporta a tu dia a dia?",
      "Imagina que manana no tuvieras acceso a algo que usas siempre. Que seria y por que lo extraniarias?",
      "Que dificultad pasada agradeces haber superado?",
    ],
  },
  {
    category: "person",
    moodRange: [1, 5],
    depthLevel: "intermediate",
    texts: [
      "Piensa en alguien que te ayudo sin pedir nada a cambio. Que hizo?",
      "Quien te enseno algo valioso en la vida? Que fue?",
      "Hay alguien a quien no has agradecido lo suficiente? Que le dirias?",
    ],
  },
  {
    category: "general",
    moodRange: [1, 5],
    depthLevel: "beginner",
    texts: [
      "Nombra tres cosas que puedes ver ahora mismo y que te gustan.",
      "Que comida o bebida disfrutaste realmente hoy?",
      "Que sonido te resulta reconfortante?",
      "Que lugar te hace sentir en paz?",
    ],
  },
];

// ── Sleep Insight Templates ───────────────────────

const SLEEP_INSIGHT_TEMPLATES = {
  positive: [
    "{tag} parece beneficiar tu sueno: +{diff} puntos en tu score cuando lo practicas (basado en {count} noches).",
    "Cuando incluyes {tag} en tu rutina, tu score de sueno mejora {diff} puntos. Segui asi!",
  ],
  negative: [
    "{tag} podria estar afectando tu sueno: -{diff} puntos en tu score (basado en {count} noches). Considera reducirlo, especialmente de noche.",
    "Tus datos muestran que {tag} se asocia con {diff} puntos menos de sueno. Quizas valga la pena ajustar el horario.",
  ],
  general_good: [
    "Tu sueno promedio esta en {avg} puntos esta semana. Estas en buen camino!",
    "Score promedio: {avg}. Tus habitos estan funcionando bien.",
  ],
  general_declining: [
    "Tu sueno ha bajado esta semana (promedio: {avg}). Revisa si algo cambio en tu rutina.",
    "Score promedio: {avg}, con tendencia a bajar. Un buen momento para revisar tus habitos pre-sueno.",
  ],
  general_improving: [
    "Tu sueno esta mejorando! Promedio: {avg}. Lo que estas haciendo funciona.",
    "Buenas noticias: tu score subio a un promedio de {avg}. Sigue con tu rutina actual.",
  ],
};

// ── Tag Display Names ─────────────────────────────

const TAG_DISPLAY_NAMES: Record<string, string> = {
  cafeina: "Cafeina",
  cafe: "Cafe",
  ejercicio: "Ejercicio",
  estres: "Estres",
  alcohol: "Alcohol",
  pantallas: "Pantallas",
  meditacion: "Meditacion",
  lectura: "Lectura",
  cena_tarde: "Cena tarde",
  siesta: "Siesta",
};

// ── Generation Functions ──────────────────────────

/**
 * Score an affirmation pool's relevance to the current context.
 * Higher score = more relevant.
 */
function scorePool(
  pool: AffirmationPool,
  context: UserContext,
): number {
  let score = 0;

  // Mood match (0-30 points)
  const mood = context.moodAvg ?? 3;
  if (mood >= pool.moodRange[0] && mood <= pool.moodRange[1]) {
    score += 30;
    // Bonus for tighter fit at extremes
    if (mood <= 2 && pool.moodRange[1] <= 3) score += 10;
    if (mood >= 4 && pool.moodRange[0] >= 3) score += 10;
  }

  // Time of day match (0-20 points)
  if (pool.timeRelevance.includes(context.timeOfDay)) {
    score += 20;
  }

  // Goal match (0-20 points)
  for (const goal of context.goals) {
    const normalizedGoal = goal
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const tag of pool.goalTags) {
      if (normalizedGoal.includes(tag)) {
        score += 10;
        break;
      }
    }
  }

  // Favorite category match (0-15 points)
  if (context.favoriteCategories.includes(pool.categoryId)) {
    score += 15;
  }

  // Consistency bonus (0-10 points)
  if (
    context.overallConsistency === "returning" &&
    pool.goalTags.length === 0
  ) {
    // Returning user pool is the one with empty goalTags
    score += 20;
  }
  if (
    context.overallConsistency === "consistent" &&
    pool.goalTags.includes("habitos")
  ) {
    score += 10;
  }

  return score;
}

/**
 * Generate personalized affirmations (batch of 7).
 * Uses rule-based weighted selection from templates adapted to context.
 * Works fully offline.
 */
export async function generateAffirmations(
  context: UserContext,
): Promise<GeneratedAffirmation[]> {
  // Score all pools
  const scoredPools = AFFIRMATION_POOLS.map((pool) => ({
    pool,
    score: scorePool(pool, context),
  })).sort((a, b) => b.score - a.score);

  const result: GeneratedAffirmation[] = [];
  const usedTexts = new Set<string>();

  // Pick from top pools, distributing across categories
  for (const { pool } of scoredPools) {
    if (result.length >= 7) break;

    // Pick up to 2 from each pool to ensure variety
    const available = pool.texts.filter((t) => !usedTexts.has(t));
    const pickCount = Math.min(2, available.length, 7 - result.length);

    for (let i = 0; i < pickCount; i++) {
      // Weighted random: prefer items near the start (manually curated order)
      const idx = Math.floor(
        Math.pow(Math.random(), 1.5) * available.length,
      );
      const text = available[idx];
      if (text && !usedTexts.has(text)) {
        usedTexts.add(text);
        result.push({ text, categoryId: pool.categoryId });
        available.splice(idx, 1);
      }
    }
  }

  // If we still need more, fill from any pool
  if (result.length < 7) {
    for (const { pool } of scoredPools) {
      if (result.length >= 7) break;
      for (const text of pool.texts) {
        if (result.length >= 7) break;
        if (!usedTexts.has(text)) {
          usedTexts.add(text);
          result.push({ text, categoryId: pool.categoryId });
        }
      }
    }
  }

  return result;
}

/**
 * Generate a personalized gratitude prompt based on context.
 * Selects from template pools weighted by time, mood, and experience level.
 */
export async function generateGratitudePrompt(
  context: UserContext,
): Promise<string> {
  const mood = context.moodAvg ?? 3;
  const depthLevel: GratitudePromptPool["depthLevel"] =
    context.gratitudeStreak >= 14
      ? "deep"
      : context.gratitudeStreak >= 3
        ? "intermediate"
        : "beginner";

  // Map time of day to category preference
  const preferredCategory =
    context.timeOfDay === "morning"
      ? "morning"
      : context.timeOfDay === "evening" || context.timeOfDay === "night"
        ? "evening"
        : "general";

  // Low mood: prefer subtraction prompts
  const categoryPreference =
    mood <= 2 ? "subtraction" : preferredCategory;

  // Score each pool
  const scoredPools = GRATITUDE_PROMPT_POOLS.map((pool) => {
    let score = 0;

    // Category match
    if (pool.category === categoryPreference) score += 30;
    else if (pool.category === "general") score += 10;

    // Mood match
    if (mood >= pool.moodRange[0] && mood <= pool.moodRange[1]) {
      score += 20;
    }

    // Depth level match
    if (pool.depthLevel === depthLevel) score += 15;
    // Allow intermediate for beginners (stretch) and deep users (variety)
    if (pool.depthLevel === "intermediate") score += 5;

    return { pool, score };
  }).sort((a, b) => b.score - a.score);

  // Pick from the best pool
  const bestPool = scoredPools[0];
  if (!bestPool) {
    return "Que es algo bueno que te paso hoy?";
  }

  const texts = bestPool.pool.texts;
  const idx = Math.floor(Math.random() * texts.length);
  return texts[idx] ?? "Que es algo bueno que te paso hoy?";
}

/**
 * Generate a sleep insight from detected patterns and context.
 * Rule-based template system, works offline.
 */
export async function generateSleepInsight(
  patterns: SleepPattern[],
  context: UserContext,
): Promise<string> {
  const parts: string[] = [];

  // General trend insight
  if (context.sleepAvgScore !== null) {
    const avg = String(context.sleepAvgScore);
    let templates: string[];
    if (context.sleepTrend === "improving") {
      templates = SLEEP_INSIGHT_TEMPLATES.general_improving;
    } else if (context.sleepTrend === "declining") {
      templates = SLEEP_INSIGHT_TEMPLATES.general_declining;
    } else {
      templates = SLEEP_INSIGHT_TEMPLATES.general_good;
    }
    const template = templates[Math.floor(Math.random() * templates.length)];
    if (template) {
      parts.push(template.replace("{avg}", avg));
    }
  }

  // Pattern-specific insights (top 2)
  const significantPatterns = patterns
    .filter((p) => p.impact !== "neutral")
    .slice(0, 2);

  for (const pattern of significantPatterns) {
    const diff = Math.abs(
      Math.round(pattern.avgScoreWith - pattern.avgScoreWithout),
    );
    const displayTag =
      TAG_DISPLAY_NAMES[pattern.tag] ?? pattern.tag;
    const templates =
      pattern.impact === "positive"
        ? SLEEP_INSIGHT_TEMPLATES.positive
        : SLEEP_INSIGHT_TEMPLATES.negative;
    const template =
      templates[Math.floor(Math.random() * templates.length)];
    if (template) {
      parts.push(
        template
          .replace("{tag}", displayTag)
          .replace("{diff}", String(diff))
          .replace("{count}", String(pattern.sampleSize)),
      );
    }
  }

  if (parts.length === 0) {
    return "Sigue registrando tu sueno para que pueda darte insights personalizados.";
  }

  return parts.join("\n\n");
}
