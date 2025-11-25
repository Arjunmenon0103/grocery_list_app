import { z } from 'zod'

export const IngredientSchema = z.object({
  nameRaw: z.string(),
  nameNormalized: z.string(),
  quantity: z.number().optional(),
  unit: z.string().optional(),
  note: z.string().optional(),
})
export type Ingredient = z.infer<typeof IngredientSchema>

export const RecipeSchema = z.object({
  id: z.string(),
  title: z.string(),
  ingredients: z.array(IngredientSchema),
  tags: z.array(z.string()).optional(),
})
export type Recipe = z.infer<typeof RecipeSchema>

export const MealTypeSchema = z.enum(['breakfast', 'lunch', 'dinner'])
export type MealType = z.infer<typeof MealTypeSchema>

export const MealEntrySchema = z.object({
  date: z.string(),
  mealType: MealTypeSchema,
  recipeId: z.string().optional(),
  customIngredients: z.array(IngredientSchema).optional(),
})
export type MealEntry = z.infer<typeof MealEntrySchema>

export const MealPlanSchema = z.object({
  weekStartISO: z.string(),
  entries: z.array(MealEntrySchema),
})
export type MealPlan = z.infer<typeof MealPlanSchema>

export const PantryItemSchema = z.object({
  nameNormalized: z.string(),
  quantity: z.number().optional(),
  unit: z.string().optional(),
  threshold: z.number().optional(),
})
export type PantryItem = z.infer<typeof PantryItemSchema>

export const GroceryItemSchema = z.object({
  nameNormalized: z.string(),
  totalQuantity: z.number().optional(),
  unit: z.string().optional(),
  section: z.string().optional(),
  sourceRefs: z.array(z.string()).optional(),
})
export type GroceryItem = z.infer<typeof GroceryItemSchema>
