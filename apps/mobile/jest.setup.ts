// Mock @sentry/react-native
jest.mock("@sentry/react-native", () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  addBreadcrumb: jest.fn(),
  withScope: jest.fn((cb) => cb({ setTag: jest.fn(), setExtras: jest.fn() })),
  setUser: jest.fn(),
  wrap: jest.fn((Component) => Component),
}));

// Mock react-native-mmkv
jest.mock("react-native-mmkv", () => {
  const store = new Map<string, string | boolean | number>();
  return {
    createMMKV: () => ({
      getString: (key: string) => {
        const v = store.get(key);
        return typeof v === "string" ? v : undefined;
      },
      set: (key: string, value: string | boolean | number) => {
        store.set(key, value);
      },
      getBoolean: (key: string) => {
        const v = store.get(key);
        return typeof v === "boolean" ? v : undefined;
      },
      getNumber: (key: string) => {
        const v = store.get(key);
        return typeof v === "number" ? v : undefined;
      },
      remove: (key: string) => {
        store.delete(key);
      },
      delete: (key: string) => {
        store.delete(key);
      },
      contains: (key: string) => store.has(key),
      getAllKeys: () => [...store.keys()],
      clearAll: () => store.clear(),
    }),
  };
});

// Mock expo-haptics
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy" },
  NotificationFeedbackType: {
    Success: "success",
    Warning: "warning",
    Error: "error",
  },
}));

// Mock expo-secure-store
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

// Mock expo-sqlite
jest.mock("expo-sqlite", () => ({
  openDatabaseSync: jest.fn(() => ({
    execSync: jest.fn(),
    runSync: jest.fn(),
    getFirstSync: jest.fn(),
    getAllSync: jest.fn(() => []),
  })),
}));

// Mock expo-notifications
jest.mock("expo-notifications", () => ({
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: "granted" }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue("notification-id"),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  setNotificationHandler: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
}));

// Mock expo-sensors
jest.mock("expo-sensors", () => ({
  Accelerometer: {
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    setUpdateInterval: jest.fn(),
    isAvailableAsync: jest.fn().mockResolvedValue(true),
  },
}));

// Mock expo-av
jest.mock("expo-av", () => ({
  Audio: {
    requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    Recording: jest.fn().mockImplementation(() => ({
      prepareToRecordAsync: jest.fn().mockResolvedValue(undefined),
      startAsync: jest.fn().mockResolvedValue(undefined),
      stopAndUnloadAsync: jest.fn().mockResolvedValue(undefined),
      pauseAsync: jest.fn().mockResolvedValue(undefined),
      getStatusAsync: jest
        .fn()
        .mockResolvedValue({ isRecording: false, canRecord: false }),
      getURI: jest.fn().mockReturnValue("file:///mock/recording.m4a"),
    })),
    RecordingOptionsPresets: {
      HIGH_QUALITY: {},
    },
    Sound: {
      createAsync: jest.fn().mockResolvedValue({
        sound: {
          unloadAsync: jest.fn().mockResolvedValue(undefined),
          stopAsync: jest.fn().mockResolvedValue(undefined),
          playAsync: jest.fn().mockResolvedValue(undefined),
        },
        status: { isLoaded: true, durationMillis: 5000 },
      }),
    },
  },
}));

// Mock expo-calendar
jest.mock("expo-calendar", () => ({
  requestCalendarPermissionsAsync: jest
    .fn()
    .mockResolvedValue({ status: "granted" }),
  getCalendarsAsync: jest.fn().mockResolvedValue([]),
  createCalendarAsync: jest.fn().mockResolvedValue("mock-calendar-id"),
  createEventAsync: jest.fn().mockResolvedValue("mock-event-id"),
  getEventsAsync: jest.fn().mockResolvedValue([]),
  deleteEventAsync: jest.fn().mockResolvedValue(undefined),
  EntityTypes: { EVENT: "event", REMINDER: "reminder" },
  CalendarType: { LOCAL: "local" },
  CalendarAccessLevel: { OWNER: "owner" },
}));

// Mock expo-speech
jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(),
  isSpeakingAsync: jest.fn().mockResolvedValue(false),
  getAvailableVoicesAsync: jest.fn().mockResolvedValue([]),
}));

// Mock expo-document-picker
jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
}));

// Mock expo-file-system
jest.mock("expo-file-system", () => ({
  cacheDirectory: "file:///mock/cache/",
  moveAsync: jest.fn().mockResolvedValue(undefined),
  deleteAsync: jest.fn().mockResolvedValue(undefined),
  Paths: {
    cache: { uri: "file:///mock/cache/" },
    document: "file:///mock/document/",
  },
  File: jest.fn().mockImplementation((path: string) => ({
    uri: path,
    exists: false,
    move: jest.fn(),
    delete: jest.fn(),
    copy: jest.fn(),
    create: jest.fn(),
  })),
}));

// Mock expo-image-picker
jest.mock("expo-image-picker", () => ({
  launchCameraAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ status: "granted" }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ status: "granted" }),
  MediaTypeOptions: { Images: "Images", Videos: "Videos", All: "All" },
}));

// Mock @amanecer/db/client
jest.mock("@amanecer/db/client", () => {
  const chainable = () => {
    const chain: Record<string, jest.Mock> = {};
    chain.from = jest.fn(() => chain);
    chain.where = jest.fn(() => chain);
    chain.orderBy = jest.fn(() => chain);
    chain.limit = jest.fn(() => Promise.resolve([]));
    chain.values = jest.fn(() => Promise.resolve());
    chain.set = jest.fn(() => chain);
    chain.innerJoin = jest.fn(() => chain);
    chain.leftJoin = jest.fn(() => chain);
    return chain;
  };

  return {
    db: {
      select: jest.fn(chainable),
      insert: jest.fn(chainable),
      update: jest.fn(chainable),
      delete: jest.fn(chainable),
      run: jest.fn(() => Promise.resolve()),
    },
  };
});
