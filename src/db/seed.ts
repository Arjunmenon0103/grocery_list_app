import { db } from './client'
import type { Ingredient, Recipe } from '../domain/schemas'

function ing(nameRaw: string, quantity?: number, unit?: string): Ingredient {
  return { nameRaw, nameNormalized: nameRaw.toLowerCase(), quantity, unit }
}

const defaultRecipes: Omit<Recipe, 'id'>[] = [
  {
    title: 'Chicken Curry',
    ingredients: [
      ing('chicken thighs', 800, 'g'),
      ing('onion', 2),
      ing('tomato', 2),
      ing('garlic cloves', 4),
      ing('ginger', 1, 'inch'),
      ing('vegetable oil', 2, 'tbsp'),
      ing('curry powder', 2, 'tbsp'),
      ing('cumin powder', 1, 'tsp'),
      ing('turmeric', 1, 'tsp'),
      ing('salt'),
    ],
  },
  // Breakfast – Indian & global
  {
    title: 'Masala Dosa',
    ingredients: [
      ing('dosa batter', 4, 'cups'),
      ing('potatoes', 4),
      ing('onion', 1),
      ing('green chilli', 2),
      ing('mustard seeds', 1, 'tsp'),
      ing('turmeric', 0.5, 'tsp'),
      ing('curry leaves', 8),
      ing('oil', 2, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Idli with Coconut Chutney',
    ingredients: [
      ing('idli batter', 4, 'cups'),
      ing('fresh coconut', 1, 'cup'),
      ing('roasted chana dal', 2, 'tbsp'),
      ing('green chilli', 1),
      ing('ginger', 0.5, 'inch'),
      ing('salt'),
    ],
  },
  {
    title: 'Bread Omelet',
    ingredients: [
      ing('eggs', 2),
      ing('bread slices', 2),
      ing('onion', 0.5),
      ing('tomato', 0.5),
      ing('green chilli', 1),
      ing('butter', 1, 'tbsp'),
      ing('salt'),
      ing('black pepper', 0.25, 'tsp'),
    ],
  },
  {
    title: 'Aloo Paratha',
    ingredients: [
      ing('whole wheat flour', 2, 'cups'),
      ing('potatoes', 3),
      ing('ghee', 2, 'tbsp'),
      ing('green chilli', 1),
      ing('coriander', 2, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Cereal Bowl',
    ingredients: [
      ing('breakfast cereal', 2, 'cups'),
      ing('milk', 2, 'cups'),
      ing('banana', 1),
    ],
  },
  {
    title: 'Muesli with Yogurt',
    ingredients: [
      ing('muesli', 1, 'cup'),
      ing('yogurt', 1, 'cup'),
      ing('honey', 1, 'tbsp'),
      ing('berries', 0.5, 'cup'),
    ],
  },
  {
    title: 'Poha',
    ingredients: [
      ing('flattened rice (poha)', 2, 'cups'),
      ing('onion', 1),
      ing('potato', 1),
      ing('green peas', 0.5, 'cup'),
      ing('mustard seeds', 1, 'tsp'),
      ing('turmeric', 0.5, 'tsp'),
      ing('peanuts', 0.25, 'cup'),
      ing('oil', 1, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Upma',
    ingredients: [
      ing('semolina (rava)', 1, 'cup'),
      ing('onion', 1),
      ing('mixed vegetables', 1, 'cup'),
      ing('mustard seeds', 1, 'tsp'),
      ing('ghee', 1, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Pancakes',
    ingredients: [
      ing('all-purpose flour', 1.5, 'cups'),
      ing('milk', 1.25, 'cups'),
      ing('egg', 1),
      ing('butter', 2, 'tbsp'),
      ing('sugar', 1, 'tbsp'),
      ing('baking powder', 2, 'tsp'),
      ing('salt', 0.25, 'tsp'),
    ],
  },
  {
    title: 'Avocado Toast',
    ingredients: [
      ing('bread slices', 2),
      ing('avocado', 1),
      ing('lemon', 0.5),
      ing('chilli flakes', 0.25, 'tsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Smoothie Bowl',
    ingredients: [
      ing('frozen berries', 1, 'cup'),
      ing('banana', 1),
      ing('yogurt', 0.5, 'cup'),
      ing('granola', 0.5, 'cup'),
      ing('honey', 1, 'tbsp'),
    ],
  },
  {
    title: 'Dal Tadka',
    ingredients: [
      ing('yellow lentils', 1, 'cup'),
      ing('ghee', 2, 'tbsp'),
      ing('onion', 1),
      ing('tomato', 1),
      ing('garlic cloves', 3),
      ing('cumin seeds', 1, 'tsp'),
      ing('turmeric', 1, 'tsp'),
      ing('red chilli powder', 1, 'tsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Chana Masala',
    ingredients: [
      ing('chickpeas (canned)', 2, 'cups'),
      ing('onion', 1),
      ing('tomato', 2),
      ing('garam masala', 1, 'tbsp'),
      ing('coriander powder', 1, 'tsp'),
      ing('cumin powder', 1, 'tsp'),
      ing('oil', 2, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Paneer Butter Masala',
    ingredients: [
      ing('paneer', 400, 'g'),
      ing('butter', 2, 'tbsp'),
      ing('cream', 0.5, 'cup'),
      ing('tomato puree', 1, 'cup'),
      ing('onion', 1),
      ing('garam masala', 1, 'tsp'),
      ing('kasuri methi', 1, 'tsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Vegetable Biryani',
    ingredients: [
      ing('basmati rice', 2, 'cups'),
      ing('mixed vegetables', 2, 'cups'),
      ing('onion', 1),
      ing('biryani masala', 1, 'tbsp'),
      ing('yogurt', 0.5, 'cup'),
      ing('ghee', 2, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Margherita Pizza',
    ingredients: [
      ing('pizza dough', 1),
      ing('tomato sauce', 0.5, 'cup'),
      ing('mozzarella', 200, 'g'),
      ing('fresh basil', 1, 'bunch'),
      ing('olive oil', 1, 'tbsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Veggie Burger',
    ingredients: [
      ing('burger buns', 4),
      ing('veggie patties', 4),
      ing('lettuce', 1, 'head'),
      ing('tomato', 2),
      ing('onion', 1),
      ing('cheddar slices', 4),
      ing('ketchup'),
    ],
  },
  {
    title: 'Spaghetti Aglio e Olio',
    ingredients: [
      ing('spaghetti', 400, 'g'),
      ing('garlic cloves', 6),
      ing('olive oil', 0.25, 'cup'),
      ing('red pepper flakes', 0.5, 'tsp'),
      ing('parsley', 1, 'bunch'),
      ing('salt'),
    ],
  },
  {
    title: 'Thai Green Curry (Veg)',
    ingredients: [
      ing('green curry paste', 3, 'tbsp'),
      ing('coconut milk', 400, 'ml'),
      ing('mixed vegetables', 2, 'cups'),
      ing('tofu', 300, 'g'),
      ing('vegetable oil', 1, 'tbsp'),
      ing('jasmine rice', 2, 'cups'),
      ing('salt'),
    ],
  },
  {
    title: 'Butter Chicken',
    ingredients: [
      ing('chicken breast', 700, 'g'),
      ing('butter', 3, 'tbsp'),
      ing('cream', 0.5, 'cup'),
      ing('tomato puree', 1, 'cup'),
      ing('garam masala', 1, 'tsp'),
      ing('ginger garlic paste', 1, 'tbsp'),
      ing('kasuri methi', 1, 'tsp'),
      ing('salt'),
    ],
  },
  {
    title: 'Greek Salad',
    ingredients: [
      ing('cucumber', 1),
      ing('tomato', 2),
      ing('red onion', 1),
      ing('feta cheese', 150, 'g'),
      ing('kalamata olives', 0.5, 'cup'),
      ing('olive oil', 2, 'tbsp'),
      ing('oregano', 1, 'tsp'),
      ing('salt'),
    ],
  },
]

export async function seedDefaultRecipes() {
  // Insert any missing default recipe by title. Keeps user data intact.
  const existing = await db.recipes.toArray()
  const have = new Set(existing.map((r) => r.title.toLowerCase()))
  const toInsert = defaultRecipes
    .filter((r) => !have.has(r.title.toLowerCase()))
    .map((r) => ({ ...r, id: crypto.randomUUID() }))
  if (toInsert.length > 0) {
    await db.recipes.bulkPut(toInsert)
  }
}
