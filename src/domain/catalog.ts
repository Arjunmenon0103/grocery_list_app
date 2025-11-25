import type { Ingredient, Recipe } from './schemas'
import convert from 'convert-units'

// Very small heuristic catalog with average values (Germany market)
// Units are per 100g / 100ml / per unit, and prices are approximate.
export type CatalogEntry = {
  // energy
  kcalPer100g?: number
  kcalPer100ml?: number
  kcalPerUnit?: number
  pieceWeightG?: number
  // price
  eurPerKg?: number
  eurPerL?: number
  eurPerUnit?: number
}

const CATALOG: Record<string, CatalogEntry> = {
  // produce
  tomato: { kcalPer100g: 18, eurPerKg: 2.8, pieceWeightG: 120 },
  onion: { kcalPer100g: 40, eurPerKg: 1.5, pieceWeightG: 110 },
  potato: { kcalPer100g: 77, eurPerKg: 1.5, pieceWeightG: 200 },
  cucumber: { kcalPer100g: 16, eurPerKg: 2.0 },
  banana: { kcalPer100g: 89, eurPerKg: 1.5, pieceWeightG: 120 },
  parsley: { kcalPer100g: 36, eurPerKg: 12 },
  basil: { kcalPer100g: 22, eurPerKg: 20 },
  berries: { kcalPer100g: 57, eurPerKg: 8 },
  // dairy / eggs
  milk: { kcalPer100ml: 64, eurPerL: 1.2 },
  yogurt: { kcalPer100g: 63, eurPerKg: 2.0 },
  cream: { kcalPer100ml: 340, eurPerL: 3.0 },
  mozzarella: { kcalPer100g: 280, eurPerKg: 9 },
  cheddar: { kcalPer100g: 402, eurPerKg: 12 },
  butter: { kcalPer100g: 717, eurPerKg: 7 },
  ghee: { kcalPer100g: 900, eurPerKg: 15 },
  eggs: { kcalPerUnit: 78, eurPerUnit: 0.35 },
  // grains / carbs
  rice: { kcalPer100g: 360, eurPerKg: 2.0 },
  spaghetti: { kcalPer100g: 355, eurPerKg: 2.0 },
  flour: { kcalPer100g: 364, eurPerKg: 1.5 },
  semolina: { kcalPer100g: 360, eurPerKg: 1.8 },
  bread: { kcalPer100g: 250, eurPerKg: 3.5 },
  buns: { kcalPerUnit: 140, eurPerUnit: 0.4 },
  granola: { kcalPer100g: 471, eurPerKg: 6 },
  cereal: { kcalPer100g: 380, eurPerKg: 4 },
  muesli: { kcalPer100g: 380, eurPerKg: 4 },
  'flattened rice': { kcalPer100g: 370, eurPerKg: 2.5 }, // poha
  poha: { kcalPer100g: 370, eurPerKg: 2.5 },
  // oils
  'olive oil': { kcalPer100ml: 884, eurPerL: 6 },
  'vegetable oil': { kcalPer100ml: 884, eurPerL: 3 },
  // proteins
  chicken: { kcalPer100g: 239, eurPerKg: 7 },
  'chicken thighs': { kcalPer100g: 229, eurPerKg: 6 },
  'chicken breast': { kcalPer100g: 165, eurPerKg: 9 },
  tofu: { kcalPer100g: 76, eurPerKg: 5 },
  paneer: { kcalPer100g: 296, eurPerKg: 10 },
  // canned/jars
  'tomato sauce': { kcalPer100g: 29, eurPerKg: 3 },
  'tomato puree': { kcalPer100g: 33, eurPerKg: 3 },
  'coconut milk': { kcalPer100ml: 197, eurPerL: 3 },
  // spices/herbs (approx; small contribution)
  salt: { kcalPer100g: 0, eurPerKg: 0.5 },
  'red pepper flakes': { kcalPer100g: 318, eurPerKg: 20 },
  turmeric: { kcalPer100g: 312, eurPerKg: 18 },
  cumin: { kcalPer100g: 375, eurPerKg: 15 },
  'cumin seeds': { kcalPer100g: 375, eurPerKg: 15 },
  coriander: { kcalPer100g: 298, eurPerKg: 12 },
  oregano: { kcalPer100g: 265, eurPerKg: 12 },
  'garam masala': { kcalPer100g: 350, eurPerKg: 16 },
  // aliases and additional staples to improve coverage
  egg: { kcalPerUnit: 78, eurPerUnit: 0.35 }, // singular alias
  'idli batter': { kcalPer100g: 120, eurPerKg: 2.0 },
  'dosa batter': { kcalPer100g: 130, eurPerKg: 2.2 },
  'fresh coconut': { kcalPer100g: 354, eurPerKg: 4.0 },
  'roasted chana dal': { kcalPer100g: 387, eurPerKg: 3.5 },
  avocado: { kcalPer100g: 160, eurPerKg: 3.0, pieceWeightG: 200 },
  lemon: { kcalPer100g: 29, eurPerKg: 2.5, pieceWeightG: 65 },
  'chilli flakes': { kcalPer100g: 318, eurPerKg: 20 }, // alias to red pepper flakes
  'mixed vegetables': { kcalPer100g: 50, eurPerKg: 3.0 },
  sugar: { kcalPer100g: 387, eurPerKg: 1.2 },
  'baking powder': { kcalPer100g: 53, eurPerKg: 6 },
}

export type Country = 'DE' | 'IN' | 'US'
export function currencySymbol(country: Country): string {
  return country === 'IN' ? '₹' : country === 'US' ? '$' : '€'
}

// Simple heuristic multipliers to approximate local pricing from the EUR baseline.
// For a production app, maintain per-country catalogs instead.
const PRICE_FACTOR: Record<Country, number> = {
  DE: 1,     // base: EUR
  US: 1.15,  // approx €→$ conversion and modest price delta
  IN: 60,    // approx €→₹ conversion with local price adjustment
}

export type Estimate = { kcal?: number; cost?: number }

function toBase(quantity?: number, unit?: string): { qty?: number; base?: 'g'|'ml'|'unit' } {
  if (quantity == null) return { qty: undefined, base: undefined as any }
  const u = unit?.toLowerCase()
  if (!u) return { qty: quantity, base: 'unit' }
  try {
    if (['g','gram','grams'].includes(u)) return { qty: quantity, base: 'g' }
    if (['kg','kilogram','kilograms'].includes(u)) return { qty: convert(quantity).from('kg').to('g'), base: 'g' }
    if (['ml','milliliter','millilitre'].includes(u)) return { qty: quantity, base: 'ml' }
    if (['l','liter','litre'].includes(u)) return { qty: convert(quantity).from('l').to('ml'), base: 'ml' }
    if (['tsp','teaspoon','tbsp','tablespoon','cup','cups'].includes(u)) {
      const ml = convert(quantity).from(u as any).to('ml')
      return { qty: ml, base: 'ml' }
    }
  } catch {}
  return { qty: quantity, base: 'unit' }
}

function pickEntry(nameNormalized: string): CatalogEntry | undefined {
  const key = nameNormalized
  if (CATALOG[key]) return CATALOG[key]
  // try partials
  const hit = Object.keys(CATALOG).find((k) => key.includes(k))
  if (hit) return CATALOG[hit]
  return undefined
}

export function estimateIngredient(ing: Ingredient, country: Country = 'DE'): Estimate {
  const entry = pickEntry((ing as any).nameNormalized ?? ing.nameRaw.toLowerCase())
  if (!entry) return {}
  let { qty, base } = toBase(ing.quantity, ing.unit)
  // If missing quantity/unit, assume sensible defaults
  if (qty == null || base == null) {
    if (entry.pieceWeightG != null) {
      qty = 1
      base = 'unit'
    } else if (entry.kcalPer100g != null) {
      qty = 100
      base = 'g'
    } else if (entry.kcalPer100ml != null) {
      qty = 100
      base = 'ml'
    }
  }
  if (qty == null) return {}
  let kcal: number | undefined
  let eur: number | undefined
  if (base === 'g' && entry.kcalPer100g != null) kcal = (qty / 100) * entry.kcalPer100g
  if (base === 'ml' && entry.kcalPer100ml != null) kcal = (qty / 100) * entry.kcalPer100ml
  // Fallback: if we have ml but only per-100g data, approximate 1ml ≈ 1g
  if (base === 'ml' && entry.kcalPer100g != null && kcal == null) kcal = (qty / 100) * entry.kcalPer100g
  if (base === 'unit') {
    if (entry.kcalPerUnit != null) kcal = qty * entry.kcalPerUnit
    else if (entry.kcalPer100g != null && entry.pieceWeightG != null) kcal = (qty * entry.pieceWeightG / 100) * entry.kcalPer100g
  }
  if (base === 'g' && entry.eurPerKg != null) eur = (qty / 1000) * entry.eurPerKg
  if (base === 'ml' && entry.eurPerL != null) eur = (qty / 1000) * entry.eurPerL
  // Fallback: treat ml as grams for pricing if only per-kg exists
  if (base === 'ml' && entry.eurPerKg != null && eur == null) eur = (qty / 1000) * entry.eurPerKg
  if (base === 'unit') {
    if (entry.eurPerUnit != null) eur = qty * entry.eurPerUnit
    else if (entry.eurPerKg != null && entry.pieceWeightG != null) eur = (qty * entry.pieceWeightG / 1000) * entry.eurPerKg
  }
  const factor = PRICE_FACTOR[country] ?? 1
  const cost = eur != null ? eur * factor : undefined
  return { kcal, cost }
}

export function estimateRecipe(recipe: Recipe): Estimate {
  let totalK = 0
  let totalE = 0
  for (const ing of recipe.ingredients) {
    const { kcal, cost } = estimateIngredient(ing)
    if (kcal != null) totalK += kcal
    if (cost != null) totalE += cost
  }
  return { kcal: totalK || undefined, cost: totalE || undefined }
}
