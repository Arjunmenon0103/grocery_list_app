import Dexie, { type Table } from 'dexie'
import type { Recipe, MealPlan, PantryItem } from '../domain/schemas'

export class GroceryDB extends Dexie {
  recipes!: Table<Recipe, string>
  mealPlans!: Table<MealPlan, string>
  pantry!: Table<PantryItem, string>

  constructor() {
    super('grocery-db')
    this.version(1).stores({
      recipes: 'id',
      mealPlans: 'weekStartISO',
      pantry: 'nameNormalized',
    })
  }
}

export const db = new GroceryDB()
