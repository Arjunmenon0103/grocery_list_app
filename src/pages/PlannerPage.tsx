import PlannerGrid from '../components/PlannerGrid'
import Recommendations from '../components/Recommendations'
import { Link } from 'react-router-dom'
import DayCalories from '../components/DayCalories'
import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../state/store'
import { db } from '../db/client'
import type { Recipe } from '../domain/schemas'
import { addDays, format, parseISO } from 'date-fns'
import { aggregateFromRecipes, type AggregatedItem } from '../domain/aggregate'
import { estimateIngredient } from '../domain/catalog'

export default function PlannerPage() {
  const entries = useAppStore((s) => s.entries)
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  const setMeal = useAppStore((s) => s.setMeal)
  const [recipes, setRecipes] = useState<Recipe[]>([])

  useEffect(() => {
    // autosave current week plan to history
    db.mealPlans.put({ weekStartISO, entries }).catch(() => {})
  }, [entries, weekStartISO])

  const days = (() => {
    const start = parseISO(weekStartISO)
    return Array.from({ length: 7 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'))
  })()

  const recipeIds = useMemo(() => (
    Array.from(new Set(entries.map((e) => e.recipeId).filter(Boolean))) as string[]
  ), [entries])

  useEffect(() => {
    let alive = true
    async function fetchRecipes() {
      const rows = recipeIds.length ? await db.recipes.where('id').anyOf(recipeIds).toArray() : []
      if (alive) setRecipes(rows)
    }
    fetchRecipes()
    return () => { alive = false }
  }, [recipeIds])

  const items = useMemo<AggregatedItem[]>(() => aggregateFromRecipes(recipes), [recipes])
  const itemsWithEstimates = useMemo(() => {
    return items.map((it) => {
      const pseudo = {
        nameRaw: it.displayName,
        nameNormalized: it.nameNormalized,
        quantity: it.totalQuantity,
        unit: it.unit,
      }
      const { kcal, eur } = estimateIngredient(pseudo as any)
      return { ...it, kcal, eur }
    })
  }, [items])
  const basketTotals = useMemo(() => {
    let eur = 0
    for (const it of itemsWithEstimates as any[]) if (it.eur != null) eur += it.eur
    return { eur: Math.round(eur * 100) / 100 }
  }, [itemsWithEstimates])

  async function handleAutofill() {
    const all: Recipe[] = await db.recipes.toArray()
    const isBreakfast = (t: string) => /poha|upma|pancake|pancakes|idli|dosa|omelet|omelette|cereal|muesli|paratha|toast|smoothie|bowl/i.test(t)
    const breakfast = all.filter((r) => isBreakfast(r.title))
    const lunchDinner = all.filter((r) => !isBreakfast(r.title))

    // simple rotation avoiding immediate repeats
    const pick = (arr: Recipe[], idx: number) => arr.length ? arr[idx % arr.length] : undefined
    for (let i = 0; i < days.length; i++) {
      const d = days[i]
      const b = pick(breakfast, i)
      const l = pick(lunchDinner, i)
      const dn = pick(lunchDinner, i + 3)
      if (b) setMeal(d, 'breakfast', { recipeId: b.id })
      if (l) setMeal(d, 'lunch', { recipeId: l.id })
      if (dn) setMeal(d, 'dinner', { recipeId: dn.id })
    }
  }

  return (
    <div className="p-4 pt-8 md:pt-10 space-y-4">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-semibold">Weekly Planner</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={handleAutofill}
            className="inline-flex items-center gap-2 rounded-md bg-gradient-to-b from-gray-200 to-gray-300 px-4 py-2 text-gray-900 text-sm shadow-md hover:from-gray-100 hover:to-gray-200 active:translate-y-px"
          >
            Auto-fill Week
          </button>
          <Link
            to="/list"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-gray-200 to-gray-300 px-4 py-2 text-gray-900 text-sm shadow-md hover:from-gray-100 hover:to-gray-200 active:translate-y-px"
          >
            Generate Grocery List
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-3">
        <PlannerGrid />
        <div className="mt-1 text-sm text-gray-700">Estimated weekly basket: <span className="font-medium">€ {basketTotals.eur.toFixed(2)}</span></div>
        <DayCalories />
        <Recommendations />
      </div>
    </div>
  )
}
