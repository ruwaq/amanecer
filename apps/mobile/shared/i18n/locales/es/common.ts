// Spanish common translations — shared across multiple screens
const common = {
  loading: "Cargando...",
  save: "Guardar",
  saving: "Guardando...",
  cancel: "Cancelar",
  delete: "Eliminar",
  edit: "Editar",
  back: "Volver",
  next: "Siguiente",
  done: "Listo",
  start: "Iniciar",
  stop: "Detener",
  close: "Cerrar",
  error: "Error",
  retry: "Reintentar",
  today: "Hoy",
  yesterday: "Ayer",
  daysAgo_one: "Hace {{count}} día",
  daysAgo_other: "Hace {{count}} días",
  all: "Todos",
  optional: "Opcional",
  selected: "seleccionado",
  notSelected: "no seleccionado",
  enabled: "activada",
  disabled: "desactivada",
  // Day labels (Sunday=0 through Saturday=6)
  dayLabels: ["D", "L", "M", "X", "J", "V", "S"],
  // Mood labels
  moods: {
    bad: "Mal",
    low: "Bajo",
    normal: "Normal",
    good: "Bien",
    great: "Genial",
  },
  moodAccessibility: "{{label}}, nivel {{level}} de 5",
  moodHint: "Toca dos veces para seleccionar este animo",
  switchHint: "Toca dos veces para activar o desactivar",
  dayToggleHint: "Toca dos veces para activar o desactivar este dia",
  // Days pattern labels
  daysOnce: "Una vez",
  daysEveryDay: "Todos los dias",
  daysWeekdays: "Dias de semana",
  // Tab titles
  tabHome: "Inicio",
  tabSleep: "Sueno",
  tabAffirm: "Afirmaciones",
  tabGratitude: "Gratitud",
  tabHabits: "Habitos",
  tabProfile: "Perfil",
  // Points
  pts: "pts",
} as const;

export default common;
