import { create } from 'zustand'
import { type MealEntry, type MealType } from '../domain/schemas'
import { startOfWeek, formatISO } from 'date-fns'

export type AppState = {
  weekStartISO: string
  entries: MealEntry[]
  peopleCount: number
  country: 'DE' | 'IN' | 'US'
  diet: 'mix' | 'veg' | 'vegan' | 'meat'
  setWeekStart: (iso: string) => void
  setMeal: (dateISO: string, mealType: MealType, entry: Partial<MealEntry>) => void
  setPeopleCount: (n: number) => void
  setEntries: (entries: MealEntry[]) => void
  setCountry: (c: 'DE' | 'IN' | 'US') => void
  setDiet: (d: 'mix' | 'veg' | 'vegan' | 'meat') => void
}

const initialWeek = formatISO(startOfWeek(new Date(), { weekStartsOn: 1 }), {
  representation: 'date',
})

export const useAppStore = create<AppState>((set) => ({
  weekStartISO: initialWeek,
  entries: [],
  peopleCount: 2,
  country: 'DE',
  diet: 'mix',
  setWeekStart: (iso) => set({ weekStartISO: iso }),
  setEntries: (entries) => set({ entries }),
  setMeal: (dateISO, mealType, entry) =>
    set((state) => {
      const idx = state.entries.findIndex(
        (e) => e.date === dateISO && e.mealType === mealType,
      )
      if (idx === -1) {
        const newEntry: MealEntry = {
          date: dateISO,
          mealType,
          recipeId: entry.recipeId,
          customIngredients: entry.customIngredients,
        }
        return { entries: [...state.entries, newEntry] }
      } else {
        const updated = [...state.entries]
        updated[idx] = { ...updated[idx], ...entry }
        return { entries: updated }
      }
    }),
  setPeopleCount: (n) => set({ peopleCount: Math.max(1, Math.min(12, Math.round(n))) }),
  setCountry: (c) => set({ country: c }),
  setDiet: (d) => set({ diet: d }),
}))
