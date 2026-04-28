import { Share, Platform } from "react-native";
import { File, Paths } from "expo-file-system";

import { db } from "@amanecer/db/client";
import {
  users,
  alarms,
  affirmationCategories,
  affirmations,
  affirmationViews,
  gratitudePrompts,
  gratitudeEntries,
  sleepSessions,
  sleepPhases,
  sleepAudioEvents,
  sleepEnvironment,
  moodRecords,
  streaks,
  habits,
  habitCompletions,
  aiConversations,
  aiMessages,
  tags,
  achievements,
  userAchievements,
  settings,
} from "@amanecer/db/schema";

/**
 * Export all user data as a JSON file and open the share sheet.
 * GDPR-compliant: includes every user data table.
 */
export async function exportAllData(): Promise<void> {
  const [
    usersData,
    alarmsData,
    affirmationCategoriesData,
    affirmationsData,
    viewsData,
    gratitudePromptsData,
    entriesData,
    sessionsData,
    sleepPhasesData,
    sleepAudioEventsData,
    sleepEnvironmentData,
    moodsData,
    streaksData,
    habitsData,
    habitCompletionsData,
    aiConversationsData,
    aiMessagesData,
    tagsData,
    achievementsData,
    userAchievementsData,
    settingsData,
  ] = await Promise.all([
    db.select().from(users),
    db.select().from(alarms),
    db.select().from(affirmationCategories),
    db.select().from(affirmations),
    db.select().from(affirmationViews),
    db.select().from(gratitudePrompts),
    db.select().from(gratitudeEntries),
    db.select().from(sleepSessions),
    db.select().from(sleepPhases),
    db.select().from(sleepAudioEvents),
    db.select().from(sleepEnvironment),
    db.select().from(moodRecords),
    db.select().from(streaks),
    db.select().from(habits),
    db.select().from(habitCompletions),
    db.select().from(aiConversations),
    db.select().from(aiMessages),
    db.select().from(tags),
    db.select().from(achievements),
    db.select().from(userAchievements),
    db.select().from(settings),
  ]);

  const exportData = {
    exportedAt: new Date().toISOString(),
    appVersion: "1.0.0",
    data: {
      users: usersData,
      alarms: alarmsData,
      affirmationCategories: affirmationCategoriesData,
      affirmations: affirmationsData,
      affirmationViews: viewsData,
      gratitudePrompts: gratitudePromptsData,
      gratitudeEntries: entriesData,
      sleepSessions: sessionsData,
      sleepPhases: sleepPhasesData,
      sleepAudioEvents: sleepAudioEventsData,
      sleepEnvironment: sleepEnvironmentData,
      moodRecords: moodsData,
      streaks: streaksData,
      habits: habitsData,
      habitCompletions: habitCompletionsData,
      aiConversations: aiConversationsData,
      aiMessages: aiMessagesData,
      tags: tagsData,
      achievements: achievementsData,
      userAchievements: userAchievementsData,
      settings: settingsData,
    },
  };

  const json = JSON.stringify(exportData, null, 2);
  const date = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `amanecer-export-${date}.json`);

  file.write(json);

  try {
    if (Platform.OS === "android") {
      await Share.share({ message: json, title: `Amanecer Export ${date}` });
    } else {
      await Share.share({ url: file.uri, title: `Amanecer Export ${date}` });
    }
  } finally {
    // Clean up cached file after sharing
    try { file.delete(); } catch { /* ignore cleanup errors */ }
  }
}
