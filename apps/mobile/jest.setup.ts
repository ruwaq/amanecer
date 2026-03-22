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
