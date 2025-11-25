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
import { estimateIngredient, currencySymbol } from '../domain/catalog'

export default function PlannerPage() {
  const entries = useAppStore((s) => s.entries)
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  const setMeal = useAppStore((s) => s.setMeal)
  const country = useAppStore((s) => s.country)
  const diet = useAppStore((s) => s.diet)
  const [recipes, setRecipes] = useState<Recipe[]>([])

  useEffect(() => {
    // autosave current week plan to history
    db.mealPlans.put({ weekStartISO, entries }).catch(() => {})
  }, [entries, weekStartISO])

  const days = (() => {
    const start = parseISO(weekStartISO)
    return Array.from({ length: 7 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'))
  })()

  const recipeIds = useMemo(() => {
    const start = parseISO(weekStartISO)
    const days = Array.from({ length: 7 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'))
    const daySet = new Set(days)
    const ids = entries.filter((e) => daySet.has(e.date)).map((e) => e.recipeId).filter(Boolean)
    return Array.from(new Set(ids)) as string[]
  }, [entries, weekStartISO])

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
      const { kcal, cost } = estimateIngredient(pseudo as any, country)
      return { ...it, kcal, cost }
    })
  }, [items, country])
  const basketTotals = useMemo(() => {
    let cost = 0
    for (const it of itemsWithEstimates as any[]) if ((it as any).cost != null) cost += (it as any).cost
    return { cost: Math.round(cost * 100) / 100 }
  }, [itemsWithEstimates])

  async function handleAutofill() {
    const all: Recipe[] = await db.recipes.toArray()
    const isBreakfast = (t: string) => /poha|upma|pancake|pancakes|idli|dosa|omelet|omelette|cereal|muesli|paratha|toast|smoothie|bowl/i.test(t)
    const allowByDiet = (title: string): boolean => {
      const t = title.toLowerCase()
      const isMeatOrFish = /(chicken|beef|pork|mutton|lamb|fish|tuna|salmon|shrimp|prawn)/.test(t)
      const hasEgg = /(egg|omelet|omelette)/.test(t)
      const hasDairy = /(milk|yogurt|curd|cream|butter|ghee|paneer|cheese|mozzarella|feta|cheddar)/.test(t)
      if (diet === 'meat') return true
      if (diet === 'mix') return true
      if (diet === 'veg') return !(isMeatOrFish || hasEgg)
      if (diet === 'vegan') return !(isMeatOrFish || hasEgg || hasDairy)
      return true
    }
    let breakfast = all.filter((r) => isBreakfast(r.title) && allowByDiet(r.title))
    let mains = all.filter((r) => !isBreakfast(r.title) && allowByDiet(r.title))

    const shuffle = <T,>(arr: T[]) => {
      const a = arr.slice()
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      return a
    }
    breakfast = shuffle(breakfast)
    mains = shuffle(mains)

    const lastUsed: Record<'breakfast'|'lunch'|'dinner', string | undefined> = {
      breakfast: undefined,
      lunch: undefined,
      dinner: undefined,
    }
    let bi = 0, li = 0, di = 0
    const freq = new Map<string, number>()

    const pickNext = (arr: Recipe[], startIdx: number, avoidIds: (string|undefined)[]): { item?: Recipe; idx: number } => {
      if (!arr.length) return { item: undefined, idx: startIdx }
      let idx = startIdx
      for (let tries = 0; tries < arr.length * 2; tries++) {
        const cand = arr[idx % arr.length]
        const f = freq.get(cand.id) ?? 0
        if (!avoidIds.includes(cand.id) && f < 2) {
          return { item: cand, idx }
        }
        idx++
      }
      // fallback: allow even if freq reached, but still avoid exact conflicts
      idx = startIdx
      for (let tries = 0; tries < arr.length * 2; tries++) {
        const cand = arr[idx % arr.length]
        if (!avoidIds.includes(cand.id)) return { item: cand, idx }
        idx++
      }
      return { item: arr[ startIdx % arr.length ], idx: startIdx }
    }

    for (let i = 0; i < days.length; i++) {
      const d = days[i]
      // pick breakfast not equal to prior day's breakfast, max 2/week
      let resB = pickNext(breakfast, bi, [lastUsed.breakfast])
      let b = resB.item
      bi = resB.idx
      lastUsed.breakfast = b?.id
      if (b) {
        setMeal(d, 'breakfast', { recipeId: b.id })
        freq.set(b.id, (freq.get(b.id) ?? 0) + 1)
      }

      // pick lunch/dinner ensuring constraints
      let resL = pickNext(mains, li, [lastUsed.lunch])
      let l = resL.item
      li = resL.idx
      let resD = pickNext(mains, di, [lastUsed.dinner, l?.id])
      let dn = resD.item
      di = resD.idx
      lastUsed.lunch = l?.id
      lastUsed.dinner = dn?.id
      if (l) {
        setMeal(d, 'lunch', { recipeId: l.id })
        freq.set(l.id, (freq.get(l.id) ?? 0) + 1)
      }
      if (dn) {
        setMeal(d, 'dinner', { recipeId: dn.id })
        freq.set(dn.id, (freq.get(dn.id) ?? 0) + 1)
      }
      bi++; li++; di++
    }
  }

  function handleResetWeek() {
    const meals: Array<'breakfast'|'lunch'|'dinner'> = ['breakfast','lunch','dinner']
    for (const d of days) {
      for (const m of meals) {
        setMeal(d, m, { recipeId: undefined, customIngredients: undefined })
      }
    }
  }

  return (
    <div className="p-4 pt-8 md:pt-10 pb-20 space-y-4">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-semibold">Weekly Planner</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={handleAutofill}
            className="inline-flex items-center gap-2 rounded-md bg-gradient-to-b from-gray-200 to-gray-300 px-4 py-2 text-gray-900 text-sm shadow-md hover:from-gray-100 hover:to-gray-200 active:translate-y-px"
          >
            Shuffle Week
          </button>
          <button
            onClick={handleResetWeek}
            className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-800 text-sm shadow-sm hover:bg-gray-50 active:translate-y-px"
            title="Clear this week's plan"
          >
            Reset Week
          </button>
          <Link
            to="/list"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-gray-300 to-gray-400 px-4 py-2 text-gray-900 text-sm shadow-md hover:from-gray-200 hover:to-gray-300 active:translate-y-px"
          >
            Generate Grocery List
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-3">
        <PlannerGrid />
        <DayCalories />
        <Recommendations />
      </div>
      {/* Sticky bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <div className="mx-auto max-w-7xl px-4 py-2 flex items-center justify-between">
          <div className="text-sm md:text-lg text-gray-900">
            <span className="font-semibold">Estimated basket:</span>
            <span className="ml-2 font-semibold">{currencySymbol(country)} {basketTotals.cost.toFixed(2)}</span>
          </div>
          <Link
            to="/list"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-gray-300 to-gray-400 px-5 py-2.5 text-gray-900 text-sm md:text-base shadow-md hover:from-gray-200 hover:to-gray-300 active:translate-y-px"
          >
            Generate Grocery List
          </Link>
        </div>
      </div>
    </div>
  )
}
