// Spanish gratitude translations
const gratitude = {
  title: "Gratitud",
  loadingGratitude: "Cargando gratitud...",
  // Garden
  level: "Nivel {{level}}",
  daysCultivating: "días cultivando",
  // Prompt
  morningReflection: "Reflexión matutina",
  nightReflection: "Reflexión nocturna",
  gratitudeMoment: "Momento de gratitud",
  defaultPrompt: "¿Qué te hace sentir agradecido/a hoy?",
  respond: "Responder",
  respondAccessibility: "Responder al prompt de gratitud",
  // Recent entries
  recentEntries: "Entradas recientes",
  noEntries: "Aún no tienes entradas. Escribe tu primera gratitud para empezar a cultivar.",
  entryAccessibility: "Entrada de gratitud del {{date}}",
  // Create entry
  newEntry: "Nueva entrada",
  preparing: "Preparando...",
  changePrompt: "Cambiar prompt",
  howDoYouFeel: "¿Cómo te sientes?",
  writeReflection: "Escribe tu reflexión...",
  writeGratitude: "¿Qué te hace sentir agradecido/a?",
  writeReflectionAccessibility: "Escribe tu reflexión de gratitud",
  orRecord: "O graba tu gratitud",
  addPhoto: "Agrega una foto",
  tagsPeople: "Personas",
  tagsNature: "Naturaleza",
  tagsAchievements: "Logros",
  tagsMoments: "Momentos",
  tagsHealth: "Salud",
  tagsLabel: "Etiquetas",
  saveEntry: "Guardar entrada de gratitud",
  // View entry
  entry: "Entrada",
  entryNotFound: "Entrada no encontrada",
  viewPhoto: "Ver foto {{index}}",
  closePreview: "Cerrar vista previa",
  // Quick gratitude
  quickTitle: "Momento de gratitud",
  writeGratitudePlaceholder: "Escribe tu gratitud...",
  writeGratitudeAccessibility: "Escribe tu gratitud",
  saved: "Guardado",
  thanksCultivating: "Gracias por cultivar gratitud",
  // Photo picker
  cameraPermissionTitle: "Permiso necesario",
  cameraPermissionMessage: "Necesitamos acceso a la camara para tomar fotos.",
  galleryPermissionTitle: "Permiso necesario",
  galleryPermissionMessage: "Necesitamos acceso a tu galeria para seleccionar fotos.",
  photoError: "No se pudo tomar la foto. Intenta de nuevo.",
  galleryError: "No se pudo seleccionar la foto. Intenta de nuevo.",
  camera: "Camara",
  gallery: "Galeria",
  removePhoto: "Eliminar foto {{index}}",
  openCamera: "Tomar foto con camara",
  openGallery: "Seleccionar de galeria",
  photoCount: "{{count}}/{{max}} fotos",
  understood: "Entendido",
  // Delete
  deleteEntryTitle: "Eliminar entrada",
  deleteEntryMessage: "¿Estás seguro de que quieres eliminar esta entrada de gratitud? Esta acción no se puede deshacer.",
  deleteEntryConfirm: "Eliminar",
  // Milestones
  milestone: "{{count}} dias!",
  milestoneMessage: "Sigue asi, tu jardin crece",
  // Months for date formatting
  months: [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ],
} as const;

export default gratitude;
