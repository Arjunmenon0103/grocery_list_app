import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../state/store'
import { db } from '../db/client'
import type { MealEntry, Recipe, MealType } from '../domain/schemas'
import { addDays, format, parseISO } from 'date-fns'

function getWeekDays(weekStartISO: string) {
  const start = parseISO(weekStartISO)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

function byMeal(entries: MealEntry[]) {
  const map: Record<MealType, MealEntry[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
  }
  for (const e of entries) map[e.mealType].push(e)
  return map
}

export default function Recommendations() {
  const entries = useAppStore((s) => s.entries)
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  const setMeal = useAppStore((s) => s.setMeal)
  const [recipes, setRecipes] = useState<Record<string, Recipe>>({})

  const recipeIds = useMemo(() =>
    Array.from(new Set(entries.map((e) => e.recipeId).filter(Boolean))) as string[],
  [entries])

  useEffect(() => {
    let alive = true
    async function load() {
      if (!recipeIds.length) { setRecipes({}); return }
      const rows = await db.recipes.where('id').anyOf(recipeIds).toArray()
      if (!alive) return
      const m: Record<string, Recipe> = {}
      for (const r of rows) m[r.id] = r
      setRecipes(m)
    }
    load()
    return () => { alive = false }
  }, [recipeIds])

  type Suggestion = {
    id: string
    text: string
    action?: () => Promise<void> | void
  }

  const suggestions = useMemo(() => {
    if (!entries.length) return [] as Suggestion[]

    const days = getWeekDays(weekStartISO).map((d) => format(d, 'yyyy-MM-dd'))
    const daySet = new Set(days)
    const weekEntries = entries.filter((e) => daySet.has(e.date))
    const perMeal = byMeal(weekEntries)
    const out: Suggestion[] = []

    // 1) Too frequent same recipe per week
    const freqMap = new Map<string, number>()
    for (const e of weekEntries) {
      if (!e.recipeId) continue
      freqMap.set(e.recipeId, (freqMap.get(e.recipeId) ?? 0) + 1)
    }
    for (const [rid, n] of freqMap) {
      if (n >= 3) {
        const title = recipes[rid]?.title ?? 'This recipe'
        // Find empty slots of same meal type to move extra occurrences
        const occurrences = weekEntries.filter((e) => e.recipeId === rid)
        const emptySameMeal: { date: string; meal: MealType }[] = []
        for (const date of days) {
          for (const meal of ['breakfast','lunch','dinner'] as MealType[]) {
            if (!weekEntries.find((e) => e.date === date && e.mealType === meal && e.recipeId)) {
              emptySameMeal.push({ date, meal })
            }
          }
        }
        const moveTargets = emptySameMeal.filter((s) => occurrences.some((o) => o.mealType === s.meal))
        const moveCount = Math.min(occurrences.length - 2, moveTargets.length)
        out.push({
          id: `freq-${rid}`,
          text: `${title} appears ${n} times this week. Consider spreading it out.`,
          action: moveCount > 0 ? async () => {
            for (let i = 0; i < moveCount; i++) {
              const from = occurrences[2 + i] // keep first two
              const to = moveTargets[i]
              if (!from || !to) break
              // clear from
              setMeal(from.date, from.mealType, { recipeId: undefined })
              // set to
              setMeal(to.date, to.meal, { recipeId: rid })
            }
          } : undefined,
        })
      }
    }

    // 2) Same recipe on consecutive days for the same meal
    for (const meal of ['breakfast','lunch','dinner'] as MealType[]) {
      const m = perMeal[meal]
      const byDay = new Map<string, string>() // dateISO -> rid
      for (const e of m) if (e.recipeId) byDay.set(e.date, e.recipeId)
      for (let i = 1; i < days.length; i++) {
        const d0 = days[i-1], d1 = days[i]
        const r0 = byDay.get(d0), r1 = byDay.get(d1)
        if (r0 && r1 && r0 === r1) {
          const title = recipes[r0]?.title ?? 'Same dish'
          // find next empty day for same meal
          const to = days.slice(i+1).find((d) => !weekEntries.find((e) => e.date === d && e.mealType === meal && e.recipeId))
          out.push({
            id: `cons-${meal}-${d0}-${d1}`,
            text: `${title} is scheduled for ${meal} on consecutive days (${d0} and ${d1}). Spread it out.`,
            action: to ? () => {
              // move occurrence on d1 to next empty day
              setMeal(d1, meal, { recipeId: undefined })
              setMeal(to, meal, { recipeId: r1 })
            } : undefined,
          })
        }
      }
    }

    // 3) Empty slots exist — suggest moving duplicates into empty days
    const emptySlots: { date: string; meal: MealType }[] = []
    for (const date of days) {
      for (const meal of ['breakfast','lunch','dinner'] as MealType[]) {
        if (!weekEntries.find((e) => e.date === date && e.mealType === meal && e.recipeId)) {
          emptySlots.push({ date, meal })
        }
      }
    }
    if (emptySlots.length && weekEntries.length) {
      const e = emptySlots[0]
      // find any recipe scheduled more than once for same meal
      const repeats = new Map<string, MealEntry[]>()
      for (const ent of weekEntries) {
        if (!ent.recipeId || ent.mealType !== e.meal) continue
        const arr = repeats.get(ent.recipeId) ?? []
        arr.push(ent)
        repeats.set(ent.recipeId, arr)
      }
      const candidate = Array.from(repeats.entries()).find(([_, arr]) => arr.length > 1)
      out.push({
        id: `empty-${e.meal}-${e.date}`,
        text: `You have empty ${e.meal} on ${e.date}. Move one repeated dish or add a different recipe there.`,
        action: candidate ? () => {
          const [rid, arr] = candidate
          const from = arr[arr.length - 1]
          setMeal(from.date, from.mealType, { recipeId: undefined })
          setMeal(e.date, e.meal, { recipeId: rid })
        } : undefined,
      })
    }

    // Dedup by id
    const unique = new Map<string, Suggestion>()
    for (const s of out) unique.set(s.id, s)
    return Array.from(unique.values()).slice(0, 6)
  }, [entries, recipes, weekStartISO, setMeal])

  if (!entries.length) return null

  return (
    <div className="mx-auto max-w-7xl">
      <div
        className={`mt-4 rounded-xl border p-4 ${
          suggestions.length === 0
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${
              suggestions.length === 0 ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <div className="space-y-2">
            <div className="font-semibold">Suggestions</div>
            {suggestions.length === 0 ? (
              <div className="text-sm">Looks balanced for this week.</div>
            ) : (
              <div className="space-y-2">
                {suggestions.map((s) => (
                  <div key={s.id} className="flex items-start justify-between gap-3">
                    <div className="text-sm leading-6">{s.text}</div>
                    {s.action && (
                      <button
                        onClick={() => s.action && s.action()}
                        className="shrink-0 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs text-amber-900 shadow-sm hover:bg-amber-100"
                      >
                        Fix
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
