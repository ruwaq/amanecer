import { useAffirmationStore } from "../affirmationStore";

jest.mock("../../services/affirmationService");
jest.mock("../../../../shared/services/notificationService", () => ({
  notificationService: {
    scheduleAffirmationNotifications: jest.fn(),
  },
}));
jest.mock("../../../../shared/services/storage", () => ({
  mmkvStorage: {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
  Preferences: {
    getNotificationsEnabled: jest.fn(() => false),
  },
}));

import * as affirmationService from "../../services/affirmationService";

const mocked = affirmationService as jest.Mocked<typeof affirmationService>;

// Factory for a DB affirmation row
function makeDbAffirmation(overrides: Record<string, unknown> = {}) {
  return {
    id: "aff-1",
    userId: null,
    text: "I am worthy",
    source: "system",
    categoryId: "cat-1",
    language: "en",
    isFavorite: false,
    viewCount: 0,
    lastViewedAt: null,
    createdAt: new Date("2026-01-01"),
    ...overrides,
  };
}

function makeDbCategory(overrides: Record<string, unknown> = {}) {
  return {
    id: "cat-1",
    name: "Self Love",
    icon: "heart",
    color: "#E91E63",
    sortOrder: 0,
    ...overrides,
  };
}

beforeEach(() => {
  useAffirmationStore.setState({
    todayAffirmation: null,
    categories: [],
    favorites: [],
    isLoading: false,
    error: null,
  });
  jest.clearAllMocks();
});

describe("useAffirmationStore", () => {
  describe("init()", () => {
    it("loads affirmation, categories, and favorites", async () => {
      const aff = makeDbAffirmation();
      const cat = makeDbCategory();
      const fav = makeDbAffirmation({ id: "aff-2", isFavorite: true });

      mocked.getTodayAffirmation.mockResolvedValue(aff as never);
      mocked.getCategories.mockResolvedValue([cat as never]);
      mocked.getFavorites.mockResolvedValue([fav as never]);

      await useAffirmationStore.getState().init();

      const state = useAffirmationStore.getState();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.todayAffirmation).not.toBeNull();
      expect(state.todayAffirmation!.id).toBe("aff-1");
      expect(state.categories).toHaveLength(1);
      expect(state.favorites).toHaveLength(1);
    });

    it("handles null affirmation gracefully", async () => {
      mocked.getTodayAffirmation.mockResolvedValue(null as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([]);

      await useAffirmationStore.getState().init();

      expect(useAffirmationStore.getState().todayAffirmation).toBeNull();
      expect(useAffirmationStore.getState().error).toBeNull();
    });

    it("sets error when service fails", async () => {
      mocked.getTodayAffirmation.mockRejectedValue(new Error("DB error"));
      mocked.getCategories.mockRejectedValue(new Error("DB error"));
      mocked.getFavorites.mockRejectedValue(new Error("DB error"));

      await useAffirmationStore.getState().init();

      expect(useAffirmationStore.getState().isLoading).toBe(false);
      expect(useAffirmationStore.getState().error).toBe("DB error");
    });
  });

  describe("toggleFavorite()", () => {
    it("adds to favorites optimistically", async () => {
      const aff = makeDbAffirmation({ id: "aff-1", isFavorite: false });
      mocked.getTodayAffirmation.mockResolvedValue(aff as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([]);
      await useAffirmationStore.getState().init();

      mocked.toggleFavorite.mockResolvedValue(true as never);

      await useAffirmationStore.getState().toggleFavorite("aff-1");

      const state = useAffirmationStore.getState();
      // todayAffirmation should be updated
      expect(state.todayAffirmation!.isFavorite).toBe(true);
      expect(mocked.toggleFavorite).toHaveBeenCalledWith("aff-1");
    });

    it("removes from favorites optimistically", async () => {
      const fav = makeDbAffirmation({ id: "aff-1", isFavorite: true });
      mocked.getTodayAffirmation.mockResolvedValue(null as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([fav as never]);
      await useAffirmationStore.getState().init();

      expect(useAffirmationStore.getState().favorites).toHaveLength(1);

      mocked.toggleFavorite.mockResolvedValue(false as never);

      await useAffirmationStore.getState().toggleFavorite("aff-1");

      expect(useAffirmationStore.getState().favorites).toHaveLength(0);
    });

    it("reverts on service failure", async () => {
      const fav = makeDbAffirmation({ id: "aff-1", isFavorite: true });
      mocked.getTodayAffirmation.mockResolvedValue(null as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([fav as never]);
      await useAffirmationStore.getState().init();

      mocked.toggleFavorite.mockRejectedValue(new Error("Network error"));
      // On failure, the store calls getFavorites to revert
      mocked.getFavorites.mockResolvedValue([fav as never]);

      await useAffirmationStore.getState().toggleFavorite("aff-1");

      // Should revert to 1 favorite after refresh
      expect(useAffirmationStore.getState().favorites).toHaveLength(1);
      expect(useAffirmationStore.getState().error).toBe("Network error");
    });
  });

  describe("nextAffirmation()", () => {
    it("cycles to next affirmation", async () => {
      const aff = makeDbAffirmation({ id: "aff-1" });
      mocked.getTodayAffirmation.mockResolvedValue(aff as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([]);
      await useAffirmationStore.getState().init();

      const nextAff = makeDbAffirmation({ id: "aff-2", text: "I am strong" });
      mocked.getNextAffirmation.mockResolvedValue(nextAff as never);

      await useAffirmationStore.getState().nextAffirmation();

      expect(useAffirmationStore.getState().todayAffirmation!.id).toBe(
        "aff-2",
      );
      expect(useAffirmationStore.getState().todayAffirmation!.text).toBe(
        "I am strong",
      );
    });

    it("does nothing when todayAffirmation is null", async () => {
      await useAffirmationStore.getState().nextAffirmation();

      expect(mocked.getNextAffirmation).not.toHaveBeenCalled();
    });

    it("sets error on service failure", async () => {
      const aff = makeDbAffirmation();
      mocked.getTodayAffirmation.mockResolvedValue(aff as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([]);
      await useAffirmationStore.getState().init();

      mocked.getNextAffirmation.mockRejectedValue(new Error("Query failed"));

      await useAffirmationStore.getState().nextAffirmation();

      expect(useAffirmationStore.getState().error).toBe("Query failed");
    });
  });

  describe("recordView()", () => {
    it("calls service silently (no error on failure)", async () => {
      const aff = makeDbAffirmation();
      mocked.getTodayAffirmation.mockResolvedValue(aff as never);
      mocked.getCategories.mockResolvedValue([]);
      mocked.getFavorites.mockResolvedValue([]);
      await useAffirmationStore.getState().init();

      mocked.recordView.mockRejectedValue(new Error("analytics down"));

      // Should not throw
      await useAffirmationStore.getState().recordView("in_app");

      // Error should NOT be set for analytics failures
      expect(useAffirmationStore.getState().error).toBeNull();
    });
  });
});
