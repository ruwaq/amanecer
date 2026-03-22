// Based on Emmons, Seligman, Huberman research:
// - Depth over breadth (narrative, not lists)
// - People over things
// - Subtraction prompts ("how would life be without...")
// - Received gratitude ("when did someone thank you?")
export const SEED_PROMPTS = [
  // Morning prompts (light, intentions, future-oriented)
  { text: "¿Qué te emociona de este nuevo día?", category: "morning" as const },
  { text: "¿Por qué persona te sientes agradecido/a esta mañana?", category: "morning" as const },
  { text: "¿Qué pequeño placer disfrutarás hoy?", category: "morning" as const },
  { text: "¿Qué parte de tu rutina matutina realmente disfrutas?", category: "morning" as const },
  { text: "Si solo pudieras lograr una cosa hoy, ¿cuál sería?", category: "morning" as const },
  { text: "¿Qué cualidad tuya quieres practicar hoy?", category: "morning" as const },

  // Evening prompts (reflective, deep, narrative)
  { text: "¿Qué momento de hoy te hizo sonreír?", category: "evening" as const },
  { text: "¿Quién te ayudó hoy, aunque sea de forma pequeña?", category: "evening" as const },
  { text: "¿Qué aprendiste hoy que no sabías ayer?", category: "evening" as const },
  { text: "¿Cuándo sentiste calma o paz hoy?", category: "evening" as const },
  { text: "¿Qué cosa hiciste hoy de la que te sientes orgulloso/a?", category: "evening" as const },
  { text: "Describe un momento de hoy con todos los sentidos: ¿qué viste, oliste, sentiste?", category: "evening" as const },

  // Person-focused prompts (most effective per research)
  { text: "¿Quién ha creído en ti cuando tú no lo hacías?", category: "person" as const },
  { text: "¿Qué persona te ha enseñado algo valioso sin saberlo?", category: "person" as const },
  { text: "¿A quién no has agradecido lo suficiente? ¿Qué le dirías?", category: "person" as const },
  { text: "¿Quién te hizo sentir visto/a o escuchado/a recientemente?", category: "person" as const },
  { text: "¿Qué persona en tu vida te inspira a ser mejor?", category: "person" as const },

  // Subtraction prompts (research: more powerful than addition)
  { text: "¿Cómo sería tu vida sin la persona que más quieres?", category: "subtraction" as const },
  { text: "¿Qué pasaría si mañana no tuvieras acceso a agua limpia?", category: "subtraction" as const },
  { text: "Imagina tu vida sin tu habilidad favorita. ¿Qué extrañarías más?", category: "subtraction" as const },
  { text: "¿Qué darías por sentado si de pronto desapareciera?", category: "subtraction" as const },

  // Surprise/unexpected prompts
  { text: "¿Cuándo fue la última vez que algo bueno te sorprendió?", category: "surprise" as const },
  { text: "¿Qué regalo inesperado has recibido de la vida?", category: "surprise" as const },
  { text: "¿Cuándo alguien te agradeció y eso te hizo sentir bien?", category: "surprise" as const },

  // General (any time)
  { text: "¿Qué habilidad tuya agradeces tener?", category: "general" as const },
  { text: "¿Qué lugar te hace sentir en paz? Descríbelo.", category: "general" as const },
  { text: "¿Qué canción, libro o película te ha cambiado la vida?", category: "general" as const },
  { text: "¿Qué parte de tu cuerpo agradeces que funcione?", category: "general" as const },
  { text: "¿Qué experiencia difícil del pasado agradeces ahora?", category: "general" as const },
  { text: "¿Qué libertad tienes que otros no tienen?", category: "general" as const },
] as const;
