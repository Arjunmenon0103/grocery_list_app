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
  const people = useAppStore((s) => s.peopleCount)

  const [recipeMap, setRecipeMap] = useState<Record<string, Recipe>>({})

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
      let kcal = 0
      for (const e of es) {
        const r = e.recipeId ? recipeMap[e.recipeId] : undefined
        if (!r) continue
        const { kcal: rk } = estimateRecipe(r)
        if (rk != null) kcal += rk
      }
      return { dateISO, label: format(d, 'EEE dd MMM'), kcal: Math.round(kcal) }
    })
  }, [days, entries, recipeMap])

  if (!entries.length) return null

  return (
    <div className="mt-3">
      <div className="text-sm text-gray-700 mb-2">Approximate calories per day</div>
      <div className="flex gap-2 overflow-x-auto py-1">
        {perDay.map((d) => (
          <div key={d.dateISO} className="min-w-[140px] rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
            <div className="text-gray-600">{d.label}</div>
            <div className="font-semibold">~ {d.kcal} kcal{people > 1 ? ` (${Math.round(d.kcal / people)} pp)` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
