import { Share, Platform } from "react-native";
import { File, Paths } from "expo-file-system";

import { db } from "@amanecer/db/client";
import {
  alarms,
  affirmations,
  affirmationViews,
  gratitudeEntries,
  sleepSessions,
  moodRecords,
} from "@amanecer/db/schema";

/**
 * Export all user data as a JSON file and open the share sheet.
 */
export async function exportAllData(): Promise<void> {
  const [
    alarmsData,
    affirmationsData,
    viewsData,
    entriesData,
    sessionsData,
    moodsData,
  ] = await Promise.all([
    db.select().from(alarms),
    db.select().from(affirmations),
    db.select().from(affirmationViews),
    db.select().from(gratitudeEntries),
    db.select().from(sleepSessions),
    db.select().from(moodRecords),
  ]);

  const exportData = {
    exportedAt: new Date().toISOString(),
    appVersion: "0.1.0",
    data: {
      alarms: alarmsData,
      affirmations: affirmationsData,
      affirmationViews: viewsData,
      gratitudeEntries: entriesData,
      sleepSessions: sessionsData,
      moodRecords: moodsData,
    },
  };

  const json = JSON.stringify(exportData, null, 2);
  const date = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `amanecer-export-${date}.json`);

  file.write(json);

  if (Platform.OS === "android") {
    await Share.share({ message: json, title: `Amanecer Export ${date}` });
  } else {
    await Share.share({ url: file.uri, title: `Amanecer Export ${date}` });
  }
}
