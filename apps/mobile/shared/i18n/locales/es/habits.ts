// Spanish habits translations
const habits = {
  title: "Habitos",
  loading: "Cargando habitos...",

  // Empty state
  noHabits: "Aun no tienes habitos",
  noHabitsHint: "Crea tu primer habito para empezar a construir mejores rutinas",
  createFirst: "Crear habito",

  // Today progress
  todayProgress: "Progreso de hoy",
  completed: "completados",
  allDone: "Todo completado!",
  keepGoing: "Sigue asi!",

  // Habit card
  streak: "{{count}} dias",
  timesPerDay: "{{count}}x por dia",
  bestStreak: "Mejor racha: {{count}}",
  completedToday: "Completado hoy",
  tapToComplete: "Toca para completar",

  // Create/Edit
  newHabit: "Nuevo habito",
  editHabit: "Editar habito",
  habitName: "Nombre del habito",
  habitNamePlaceholder: "Ej: Meditar, Leer, Ejercicio...",
  description: "Descripcion",
  descriptionPlaceholder: "Describe tu habito (opcional)",
  icon: "Icono",
  color: "Color",
  frequency: "Frecuencia",
  frequencyDaily: "Todos los dias",
  frequencyWeekdays: "Dias de semana",
  frequencyWeekends: "Fines de semana",
  frequencyCustom: "Personalizado",
  selectDays: "Selecciona los dias",
  targetPerDay: "Veces por dia",
  reminder: "Recordatorio",
  reminderTime: "Hora del recordatorio",
  createHabit: "Crear habito",
  saveChanges: "Guardar cambios",
  nameRequired: "El nombre es obligatorio",
  selectDaysRequired: "Selecciona al menos un dia para frecuencia personalizada",

  // Detail/Stats
  weeklyStats: "Esta semana",
  totalCompletions: "Total completados",
  currentStreak: "Racha actual",
  longestStreak: "Mejor racha",
  archive: "Archivar habito",
  archiveConfirm: "Este habito se archivara y ya no aparecera en tu lista diaria. Puedes restaurarlo despues.",
  deleteConfirm: "Eliminar este habito permanentemente? Se perdera todo el historial.",

  // Icons
  icons: {
    meditation: "Meditacion",
    exercise: "Ejercicio",
    reading: "Lectura",
    water: "Agua",
    journaling: "Escribir",
    sleep: "Dormir temprano",
    nutrition: "Nutricion",
    stretching: "Estiramiento",
    walking: "Caminar",
    breathing: "Respiracion",
    study: "Estudiar",
    creative: "Creatividad",
  },
} as const;

export default habits;
