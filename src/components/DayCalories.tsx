import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../state/store'
import { addDays, format, parseISO } from 'date-fns'
import { db } from '../db/client'
import type { Recipe } from '../domain/schemas'
import { estimateRecipe } from '../domain/catalog'

function getDates(weekStartISO: string) {
  const start = parseISO(weekStartISO)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export default function DayCalories() {
  const entries = useAppStore((s) => s.entries)
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  // per-person values computed directly; no need to read peopleCount here

  const [recipeMap, setRecipeMap] = useState<Record<string, Recipe>>({})
  const [open, setOpen] = useState<string | null>(null)

  const recipeIds = useMemo(() =>
    Array.from(new Set(entries.map((e) => e.recipeId).filter(Boolean))) as string[],
  [entries])

  useEffect(() => {
    let alive = true
    async function load() {
      if (!recipeIds.length) { setRecipeMap({}); return }
      const rows = await db.recipes.where('id').anyOf(recipeIds).toArray()
      if (!alive) return
      const m: Record<string, Recipe> = {}
      for (const r of rows) m[r.id] = r
      setRecipeMap(m)
    }
    load()
    return () => { alive = false }
  }, [recipeIds])

  const days = useMemo(() => getDates(weekStartISO), [weekStartISO])

  const perDay = useMemo(() => {
    return days.map((d) => {
      const dateISO = format(d, 'yyyy-MM-dd')
      const es = entries.filter((e) => e.date === dateISO && e.recipeId)
      let totalPP = 0 // per-person daily total
      let byMeal = { breakfast: 0, lunch: 0, dinner: 0 } // per-person per-meal
      for (const e of es) {
        const r = e.recipeId ? recipeMap[e.recipeId] : undefined
        if (!r) continue
        const { kcal: rk } = estimateRecipe(r)
        const full = rk != null ? rk : 0
        // heuristic servings: breakfast ~2, lunch/dinner ~4
        const servings = e.mealType === 'breakfast' ? 2 : 4
        const perPerson = full / servings
        totalPP += perPerson
        if (e.mealType === 'breakfast') byMeal.breakfast += perPerson
        else if (e.mealType === 'lunch') byMeal.lunch += perPerson
        else if (e.mealType === 'dinner') byMeal.dinner += perPerson
      }
      return { dateISO, label: format(d, 'EEE dd MMM'), kcal: Math.round(totalPP), byMeal: {
        breakfast: Math.round(byMeal.breakfast),
        lunch: Math.round(byMeal.lunch),
        dinner: Math.round(byMeal.dinner),
      } }
    })
  }, [days, entries, recipeMap])

  if (!entries.length) return null

  return (
    <div className="mt-3">
      <div className="text-sm text-gray-700 mb-2">Approximate calories per day</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2 py-1">
        {perDay.map((d) => {
          // d.kcal is already per-person total for the day
          const perPerson = d.kcal
          // thresholds per person
          const cls = perPerson < 700
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : perPerson > 1200
            ? 'border-red-200 bg-red-50 text-red-900'
            : 'border-amber-200 bg-amber-50 text-amber-900'
          const expanded = open === d.dateISO
          return (
            <div
              key={d.dateISO}
              role="button"
              tabIndex={0}
              onClick={() => setOpen(expanded ? null : d.dateISO)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setOpen(expanded ? null : d.dateISO) }}
              className={`w-full rounded-md border px-3 py-2 text-sm shadow-sm cursor-pointer ${cls}`}
            >
              <div className="flex items-center justify-between">
                <div className="text-gray-600">{d.label}</div>
                <span className="text-gray-500">{expanded ? '▾' : '▸'}</span>
              </div>
              <div className="font-semibold">~ {d.kcal} kcal pp</div>
              {expanded && (
                <div className="mt-2 grid grid-cols-3 gap-1 text-xs">
                  <div className="rounded bg-white/60 px-2 py-1 text-gray-800">B: {d.byMeal.breakfast}</div>
                  <div className="rounded bg-white/60 px-2 py-1 text-gray-800">L: {d.byMeal.lunch}</div>
                  <div className="rounded bg-white/60 px-2 py-1 text-gray-800">D: {d.byMeal.dinner}</div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
