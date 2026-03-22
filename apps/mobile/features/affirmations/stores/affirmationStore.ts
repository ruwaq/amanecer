import { create } from "zustand";
import type { Affirmation, AffirmationCategory } from "@amanecer/shared-types";

type AffirmationState = {
  // Current affirmation of the day
  todayAffirmation: Affirmation | null;
  categories: AffirmationCategory[];
  favorites: Affirmation[];

  // Actions
  setTodayAffirmation: (affirmation: Affirmation) => void;
  setCategories: (categories: AffirmationCategory[]) => void;
  toggleFavorite: (affirmation: Affirmation) => void;
};

export const useAffirmationStore = create<AffirmationState>((set, get) => ({
  todayAffirmation: null,
  categories: [],
  favorites: [],

  setTodayAffirmation: (affirmation) => set({ todayAffirmation: affirmation }),

  setCategories: (categories) => set({ categories }),

  toggleFavorite: (affirmation) => {
    const favorites = get().favorites;
    const exists = favorites.find((f) => f.id === affirmation.id);
    if (exists) {
      set({ favorites: favorites.filter((f) => f.id !== affirmation.id) });
    } else {
      set({ favorites: [...favorites, { ...affirmation, isFavorite: true }] });
    }
  },
}));
