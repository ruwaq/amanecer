import { eq, desc, asc } from "drizzle-orm";

import { db } from "@amanecer/db/client";
import { aiConversations, aiMessages } from "@amanecer/db/schema";
import { ulid } from "@amanecer/shared-utils";

// ── DB Operations ────────────────────────────────────

/** Create a new conversation and return its id. */
export async function createConversation(
  userId: string,
  topic: "sleep" | "affirmation" | "gratitude" | "general",
): Promise<string> {
  const id = ulid();
  const now = new Date();
  await db.insert(aiConversations).values({
    id,
    userId,
    topic,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

/** Add a message to a conversation. */
export async function addMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
): Promise<string> {
  const id = ulid();
  await db.insert(aiMessages).values({
    id,
    conversationId,
    role,
    content,
    createdAt: new Date(),
  });

  // Update conversation's updatedAt
  await db
    .update(aiConversations)
    .set({ updatedAt: new Date() })
    .where(eq(aiConversations.id, conversationId));

  return id;
}

/** Get all conversations for a user, most recent first. */
export async function getConversations(userId: string) {
  return db
    .select()
    .from(aiConversations)
    .where(eq(aiConversations.userId, userId))
    .orderBy(desc(aiConversations.updatedAt));
}

/** Get all messages for a conversation, oldest first. */
export async function getMessages(conversationId: string) {
  return db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(asc(aiMessages.createdAt));
}

// ── Local Rule-Based Coach ───────────────────────────

type ResponseRule = {
  keywords: string[];
  responses: string[];
};

const RULES: ResponseRule[] = [
  {
    keywords: ["hola", "buenas", "hey", "buenos dias", "buenas noches", "buenas tardes", "saludos"],
    responses: [
      "Hola! Me alegra que estes aqui. Como te sientes hoy? Puedo ayudarte con tu descanso, tecnicas de relajacion o practicas de gratitud.",
      "Bienvenido/a! Estoy aqui para acompanarte en tu bienestar. Que te gustaria trabajar hoy?",
      "Hola! Que bueno verte. Cuentame, como va tu dia?",
    ],
  },
  {
    keywords: ["sueno", "dormir", "insomnio", "descanso", "despierto", "noche", "cama", "sueño"],
    responses: [
      "El sueno es fundamental para tu bienestar. Aqui van algunos consejos de higiene del sueno:\n\n1. Mantene un horario regular para acostarte y levantarte\n2. Evita pantallas al menos 30 minutos antes de dormir\n3. Tu habitacion debe estar fresca, oscura y silenciosa\n4. Evita cafeina despues de las 2 PM\n\nCual de estos te gustaria explorar mas?",
      "Entiendo que el descanso puede ser un desafio. Una tecnica que funciona bien es la respiracion 4-7-8: inhala 4 segundos, manten 7 segundos, exhala 8 segundos. Repeti 3-4 ciclos antes de dormir. Queres que te guie?",
      "Para mejorar tu calidad de sueno, intenta crear una rutina pre-sueno: baja la luz 30 minutos antes, escribi en tu diario de gratitud, y practica respiracion profunda. Tu cuerpo aprendera a asociar estos pasos con el descanso.",
    ],
  },
  {
    keywords: ["estres", "ansiedad", "ansioso", "nervioso", "preocupado", "tension", "angustia", "estrés"],
    responses: [
      "Entiendo que el estres puede ser abrumador. Probemos una tecnica de respiracion rapida:\n\nRespiracion cuadrada (box breathing):\n- Inhala 4 segundos\n- Manten 4 segundos\n- Exhala 4 segundos\n- Manten 4 segundos\n\nRepeti 4 veces. Esto activa tu sistema nervioso parasimpatico y reduce el cortisol.",
      "El estres es una respuesta natural del cuerpo. Algo que puede ayudarte ahora mismo: nombra 5 cosas que ves, 4 que tocas, 3 que escuchas, 2 que hueles y 1 que saboreas. Esta tecnica de grounding te trae al presente.",
      "Escucho que estas pasando por un momento dificil. Respiremos juntos: inhala profundamente por la nariz... manten... y exhala lentamente por la boca. Recorda que este momento pasara. Que mas puedo hacer por vos?",
    ],
  },
  {
    keywords: ["gratitud", "agradecer", "agradecido", "agradecida", "gracias"],
    responses: [
      "La gratitud es una practica poderosa! Te propongo un ejercicio: pensa en 3 personas que hayan impactado positivamente tu vida esta semana. No tienen que ser cosas grandes — a veces un gesto pequeno marca la diferencia.",
      "Que lindo que quieras practicar gratitud! Un ejercicio que me gusta: antes de dormir, escribi una cosa por la que estes agradecido/a hoy. Trata de ser especifico — en vez de 'mi familia', proba 'la risa de mi mama cuando le conte ese chiste'.",
      "La investigacion muestra que la gratitud especifica es mas poderosa que la general. Intenta responder: 'Que momento hoy me hizo sentir afortunado/a?' Usa la seccion de gratitud de la app para registrarlo!",
    ],
  },
  {
    keywords: ["triste", "mal", "llorar", "deprimido", "solo", "soledad", "vacio"],
    responses: [
      "Lamento que te sientas asi. Tus emociones son validas y esta bien no estar bien. Algo que podria ayudarte: intenta escribir lo que sientes en tu diario. A veces poner las emociones en palabras les quita un poco de peso.\n\nSi estos sentimientos persisten, te recomiendo hablar con un profesional de salud mental. No tenes que pasar por esto solo/a.",
      "Escucho que estas pasando por un momento dificil. Quiero que sepas que esta bien sentirse asi. Una cosa pequena que podes hacer ahora: ponete una mano en el pecho y respira profundo. Esa sensacion de calor es tu propio cuidado.\n\nSi necesitas apoyo profesional, no dudes en buscarlo. Es un acto de valentia.",
    ],
  },
  {
    keywords: ["meditar", "meditacion", "mindfulness", "presente", "calma", "relajar", "relajacion"],
    responses: [
      "La meditacion es una herramienta increible! Para empezar, probemos un mini-ejercicio de 1 minuto:\n\n1. Cerra los ojos\n2. Respira naturalmente\n3. Enfocate solo en la sensacion del aire entrando y saliendo\n4. Cuando tu mente divague (y lo hara!), vuelve suavemente a la respiracion\n\nNo hay forma 'correcta' de meditar. Solo estar presente ya es suficiente.",
      "Excelente eleccion! El mindfulness no requiere mucho tiempo. Una practica simple: durante tu proxima comida, come sin distracciones. Nota los sabores, texturas y olores. Eso es meditacion aplicada al dia a dia.",
    ],
  },
];

/**
 * Generate a local rule-based response in Spanish.
 * Matches user message against keyword rules and returns a curated response.
 * Falls back to a friendly default suggesting app features.
 */
export function localCoachResponse(userMessage: string): string {
  const normalized = userMessage
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // Remove accents for matching

  for (const rule of RULES) {
    const matched = rule.keywords.some((keyword) => normalized.includes(keyword));
    if (matched) {
      const randomIndex = Math.floor(Math.random() * rule.responses.length);
      return rule.responses[randomIndex] ?? rule.responses[0]!;
    }
  }

  // Default response
  const defaults = [
    "Gracias por compartir! Aunque todavia estoy aprendiendo, puedo ayudarte con:\n\n- Consejos de sueno (deci 'sueno' o 'dormir')\n- Tecnicas de relajacion (deci 'estres' o 'ansiedad')\n- Ejercicios de gratitud (deci 'gratitud')\n- Meditacion basica (deci 'meditar')\n\nProbalo con alguno de estos temas!",
    "Entiendo! Me encanta escucharte. Por ahora puedo orientarte en temas de sueno, manejo del estres, gratitud y meditacion. Cual te interesa explorar?",
    "Aprecio tu confianza. Mientras desarrollo mis capacidades con IA, puedo compartirte tecnicas de bienestar basadas en evidencia. Preguntame sobre sueno, estres, gratitud o relajacion!",
  ];

  const randomIndex = Math.floor(Math.random() * defaults.length);
  return defaults[randomIndex] ?? defaults[0]!;
}
