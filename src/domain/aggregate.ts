import type { Recipe } from './schemas'
import convert from 'convert-units'

// Normalize common cooking units to a base target for summing
// volumes -> milliliter (ml), mass -> gram (g), count stays as is
const VOLUME_UNITS = new Set(['tsp','teaspoon','tbsp','tablespoon','cup','cups','ml','l'])
const MASS_UNITS = new Set(['g','gram','grams','kg'])

function normalizeUnit(u?: string): string | undefined {
  if (!u) return undefined
  const unit = u.toLowerCase()
  if (['teaspoon','tsp'].includes(unit)) return 'tsp'
  if (['tablespoon','tbsp'].includes(unit)) return 'tbsp'
  if (['cup','cups'].includes(unit)) return 'cup'
  if (['milliliter','millilitre','ml'].includes(unit)) return 'ml'
  if (['liter','litre','l'].includes(unit)) return 'l'
  if (['gram','grams','g'].includes(unit)) return 'g'
  if (['kilogram','kilograms','kg'].includes(unit)) return 'kg'
  return unit
}

function toBase(quantity?: number, unit?: string): { qty?: number; baseUnit?: string } {
  if (quantity == null || unit == null) return { qty: quantity, baseUnit: unit }
  const u = normalizeUnit(unit)
  if (!u) return { qty: quantity, baseUnit: u }
  try {
    // Volume to ml
    if (VOLUME_UNITS.has(u)) {
      let from = u as any
      let q = quantity
      // map cooking spoons via convert-units
      // convert library supports tsp,tbsp,cup,ml,l
      const ml = convert(q).from(from).to('ml')
      return { qty: ml, baseUnit: 'ml' }
    }
    // Mass to g
    if (MASS_UNITS.has(u)) {
      const g = convert(quantity).from(u as any).to('g')
      return { qty: g, baseUnit: 'g' }
    }
  } catch {
    // fall through if conversion unsupported
  }
  return { qty: quantity, baseUnit: u }
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase()
    .replace(/\b(chillis?|chiles?)\b/g, 'chili')
    .replace(/\b(tomatoes)\b/g, 'tomato')
    .replace(/\b(onions)\b/g, 'onion')
    .replace(/\s+/g, ' ')
}

function categorize(nameNorm: string): string {
  if (/\b(tomato|onion|potato|chili|garlic|ginger|lettuce|cucumber|parsley|basil|banana|berries)\b/.test(nameNorm)) return 'Produce'
  if (/\b(chicken|paneer|tofu|beef|pork|fish|eggs?)\b/.test(nameNorm)) return 'Protein'
  if (/\b(rice|spaghetti|flour|semolina|bread|buns|granola|cereal|muesli)\b/.test(nameNorm)) return 'Grains'
  if (/\b(milk|yogurt|cream|mozzarella|cheddar|butter|ghee|feta)\b/.test(nameNorm)) return 'Dairy'
  if (/\b(olive oil|vegetable oil|oil|ghee|butter)\b/.test(nameNorm)) return 'Oils'
  if (/\b(salt|pepper|garam masala|turmeric|cumin|coriander|oregano|kasuri methi|biryani masala|red pepper flakes|mustard seeds)\b/.test(nameNorm)) return 'Spices'
  if (/\b(coconut milk|tomato sauce|tomato puree|green curry paste)\b/.test(nameNorm)) return 'Canned & Jars'
  return 'Other'
}

export type AggregatedItem = {
  nameNormalized: string
  displayName: string
  totalQuantity?: number
  unit?: string
  section: string
  sources: string[] // recipe titles
}

export function aggregateFromRecipes(recipes: Recipe[]): AggregatedItem[] {
  const map = new Map<string, AggregatedItem>()
  for (const r of recipes) {
    for (const ing of r.ingredients) {
      const nameNorm = normalizeName(ing.nameNormalized || ing.nameRaw)
      const { qty, baseUnit } = toBase(ing.quantity, ing.unit)
      const key = `${nameNorm}|${baseUnit ?? ''}`
      const section = categorize(nameNorm)
      const prev = map.get(key)
      if (prev) {
        prev.totalQuantity = (prev.totalQuantity ?? 0) + (qty ?? 0)
        prev.sources.push(r.title)
      } else {
        map.set(key, {
          nameNormalized: nameNorm,
          displayName: ing.nameRaw,
          totalQuantity: qty,
          unit: baseUnit,
          section,
          sources: [r.title],
        })
      }
    }
  }
  // sort by section then name
  return Array.from(map.values()).sort((a, b) =>
    a.section === b.section ? a.nameNormalized.localeCompare(b.nameNormalized) : a.section.localeCompare(b.section)
  )
}
