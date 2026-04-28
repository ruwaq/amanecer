// English habits translations
const habits = {
  title: "Habits",
  loading: "Loading habits...",

  // Empty state
  noHabits: "No habits yet",
  noHabitsHint: "Create your first habit to start building better routines",
  createFirst: "Create habit",

  // Today progress
  todayProgress: "Today's progress",
  completed: "completed",
  allDone: "All done!",
  keepGoing: "Keep going!",

  // Habit card
  streak: "{{count}} days",
  timesPerDay: "{{count}}x per day",
  bestStreak: "Best streak: {{count}}",
  completedToday: "Completed today",
  tapToComplete: "Tap to complete",

  // Create/Edit
  newHabit: "New habit",
  editHabit: "Edit habit",
  habitName: "Habit name",
  habitNamePlaceholder: "E.g.: Meditate, Read, Exercise...",
  description: "Description",
  descriptionPlaceholder: "Describe your habit (optional)",
  icon: "Icon",
  color: "Color",
  frequency: "Frequency",
  frequencyDaily: "Every day",
  frequencyWeekdays: "Weekdays",
  frequencyWeekends: "Weekends",
  frequencyCustom: "Custom",
  selectDays: "Select days",
  targetPerDay: "Times per day",
  reminder: "Reminder",
  reminderTime: "Reminder time",
  createHabit: "Create habit",
  saveChanges: "Save changes",
  nameRequired: "Name is required",
  selectDaysRequired: "Select at least one day for custom frequency",

  // Detail/Stats
  weeklyStats: "This week",
  totalCompletions: "Total completed",
  currentStreak: "Current streak",
  longestStreak: "Longest streak",
  archive: "Archive habit",
  archiveConfirm: "This habit will be archived and won't appear in your daily list. You can restore it later.",
  deleteConfirm: "Delete this habit permanently? All history will be lost.",

  // Icons
  icons: {
    meditation: "Meditation",
    exercise: "Exercise",
    reading: "Reading",
    water: "Water",
    journaling: "Journaling",
    sleep: "Sleep early",
    nutrition: "Nutrition",
    stretching: "Stretching",
    walking: "Walking",
    breathing: "Breathing",
    study: "Study",
    creative: "Creative",
  },
} as const;

export default habits;
