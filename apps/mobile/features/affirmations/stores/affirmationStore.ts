import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { Affirmation, AffirmationCategory } from "@amanecer/shared-types";
import { mmkvStorage, Preferences } from "../../../shared/services/storage";
import { notificationService } from "../../../shared/services/notificationService";
import * as affirmationService from "../services/affirmationService";

type AffirmationState = {
  // Data
  todayAffirmation: Affirmation | null;
  categories: AffirmationCategory[];
  favorites: Affirmation[];

  // Loading & error
  isLoading: boolean;
  error: string | null;

  // Actions
  init: () => Promise<void>;
  loadCategories: () => Promise<void>;
  loadFavorites: () => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  nextAffirmation: () => Promise<void>;
  recordView: (surface: "in_app" | "alarm" | "widget") => Promise<void>;
};

type PersistedState = {
  todayAffirmationId: string | null;
};

export const useAffirmationStore = create<AffirmationState>()(
  persist(
    (set, get) => ({
      todayAffirmation: null,
      categories: [],
      favorites: [],
      isLoading: false,
      error: null,

      init: async () => {
        set({ isLoading: true, error: null });
        try {
          const [affirmation, categories, favorites] = await Promise.all([
            affirmationService.getTodayAffirmation(),
            affirmationService.getCategories(),
            affirmationService.getFavorites(),
          ]);

          set({
            todayAffirmation: affirmation
              ? mapToAffirmation(affirmation)
              : null,
            categories: categories.map(mapToCategory),
            favorites: favorites.map(mapToAffirmation),
            isLoading: false,
          });

          // Schedule silent affirmation notifications for the next 7 days
          // Uses 14 random affirmations (2/day × 7 days) to avoid repeats
          if (Preferences.getNotificationsEnabled()) {
            const texts = await affirmationService.getRandomAffirmations(14);
            void notificationService.scheduleAffirmationNotifications(
              texts.map((a) => a.text),
              7,
            );
          }
        } catch (err) {
          set({
            isLoading: false,
            error:
              err instanceof Error
                ? err.message
                : "Failed to load affirmations",
          });
        }
      },

      loadCategories: async () => {
        try {
          const categories = await affirmationService.getCategories();
          set({ categories: categories.map(mapToCategory) });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to load categories",
          });
        }
      },

      loadFavorites: async () => {
        try {
          const favorites = await affirmationService.getFavorites();
          set({ favorites: favorites.map(mapToAffirmation) });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to load favorites",
          });
        }
      },

      toggleFavorite: async (id: string) => {
        // Optimistic update
        const { favorites, todayAffirmation } = get();
        const wasFavorite = favorites.some((f) => f.id === id);

        if (wasFavorite) {
          set({ favorites: favorites.filter((f) => f.id !== id) });
        } else {
          const affirmation =
            todayAffirmation?.id === id
              ? todayAffirmation
              : favorites.find((f) => f.id === id);
          if (affirmation) {
            set({
              favorites: [
                ...favorites,
                { ...affirmation, isFavorite: true },
              ],
            });
          }
        }

        // Update todayAffirmation's isFavorite if it matches
        if (todayAffirmation?.id === id) {
          set({
            todayAffirmation: {
              ...todayAffirmation,
              isFavorite: !wasFavorite,
            },
          });
        }

        try {
          await affirmationService.toggleFavorite(id);
        } catch (err) {
          // Revert on failure
          const freshFavorites = await affirmationService.getFavorites();
          set({ favorites: freshFavorites.map(mapToAffirmation) });
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to toggle favorite",
          });
        }
      },

      nextAffirmation: async () => {
        const { todayAffirmation } = get();
        if (!todayAffirmation) return;

        try {
          const next = await affirmationService.getNextAffirmation(
            todayAffirmation.id,
          );
          if (next) {
            set({ todayAffirmation: mapToAffirmation(next) });
          }
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Failed to get next affirmation",
          });
        }
      },

      recordView: async (surface) => {
        const { todayAffirmation } = get();
        if (!todayAffirmation) return;

        try {
          await affirmationService.recordView(todayAffirmation.id, surface);
        } catch {
          // Silent failure for analytics — don't disrupt UX
        }
      },
    }),
    {
      name: "affirmation-store",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state): PersistedState => ({
        todayAffirmationId: state.todayAffirmation?.id ?? null,
      }),
    },
  ),
);

// ── Mappers ─────────────────────────────────────────

/** Map a DB row to the shared Affirmation type. */
function mapToAffirmation(row: {
  id: string;
  userId: string | null;
  text: string;
  source: string;
  categoryId: string;
  language: string;
  isFavorite: boolean | null;
  viewCount: number;
  lastViewedAt: Date | null;
  createdAt: Date;
}): Affirmation {
  return {
    id: row.id,
    userId: row.userId,
    text: row.text,
    source: row.source as Affirmation["source"],
    categoryId: row.categoryId,
    language: row.language,
    isFavorite: row.isFavorite ?? false,
    viewCount: row.viewCount,
    lastViewedAt: row.lastViewedAt,
    createdAt: row.createdAt,
  };
}

/** Map a DB row to the shared AffirmationCategory type. */
function mapToCategory(row: {
  id: string;
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
}): AffirmationCategory {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
  };
}
