import { useEffect, useMemo, useState } from 'react'
import { useMealPlans } from '../hooks/useMealPlans'
import { db } from '../db/client'
import { aggregateFromRecipes, type AggregatedItem } from '../domain/aggregate'
import type { MealEntry, Recipe } from '../domain/schemas'
import { addDays, format, parseISO, startOfWeek } from 'date-fns'

function WeekTitle({ iso }: { iso: string }) {
  const start = parseISO(iso)
  const end = addDays(start, 6)
  return <span>{`${format(start, 'EEE dd MMM')} – ${format(end, 'EEE dd MMM')}`}</span>
}

export default function HistoryPage() {
  const { weeks, load } = useMealPlans()
  const [selectedWeek, setSelectedWeek] = useState<string>('')
  const [entries, setEntries] = useState<MealEntry[]>([])
  const [view, setView] = useState<'dishes' | 'groceries'>('dishes')
  const [recipes, setRecipes] = useState<Recipe[]>([])

  // default to current week if present
  useEffect(() => {
    if (!selectedWeek && weeks.length) {
      const thisWeek = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      const fallback = weeks.includes(thisWeek) ? thisWeek : weeks[weeks.length - 1]
      setSelectedWeek(fallback)
    }
  }, [weeks, selectedWeek])

  // load entries when week changes
  useEffect(() => {
    let alive = true
    async function run() {
      if (!selectedWeek) return
      const es = await load(selectedWeek)
      if (!alive) return
      setEntries(es)
      const ids = Array.from(new Set(es.map((e) => e.recipeId).filter(Boolean))) as string[]
      const rows = ids.length ? await db.recipes.where('id').anyOf(ids).toArray() : []
      if (alive) setRecipes(rows)
    }
    run()
    return () => { alive = false }
  }, [selectedWeek, load])

  const items: AggregatedItem[] = useMemo(() => aggregateFromRecipes(recipes), [recipes])

  const sectionIcon = (section: string): string => {
    const s = section.toLowerCase()
    if (/produce/.test(s)) return '🥬'
    if (/protein/.test(s)) return '🍗'
    if (/grains?/.test(s)) return '🌾'
    if (/dairy/.test(s)) return '🧀'
    if (/oils?/.test(s)) return '🫒'
    if (/spices?/.test(s)) return '🧂'
    if (/canned|jars?/.test(s)) return '🥫'
    return '🛒'
  }

  const iconForItem = (name: string): string => {
    const t = name.toLowerCase()
    if (/tomato/.test(t)) return '🍅'
    if (/onion/.test(t)) return '🧅'
    if (/potato/.test(t)) return '🥔'
    if (/banana/.test(t)) return '🍌'
    if (/cucumber/.test(t)) return '🥒'
    if (/chicken/.test(t)) return '🍗'
    if (/paneer|cheese|mozzarella|feta|cheddar/.test(t)) return '🧀'
    if (/milk|yogurt|cream/.test(t)) return '🥛'
    if (/rice|spaghetti|flour|bread|buns|muesli|cereal|granola/.test(t)) return '🌾'
    if (/olive oil|oil|ghee|butter/.test(t)) return '🧴'
    if (/salt|pepper|masala|turmeric|cumin|coriander|oregano|spice/.test(t)) return '🧂'
    if (/coconut milk|tomato sauce|tomato puree|paste/.test(t)) return '🥫'
    return '🛍️'
  }

  const grouped = useMemo(() => {
    const m = new Map<string, AggregatedItem[]>()
    for (const it of items) {
      const arr = m.get(it.section) ?? []
      arr.push(it)
      m.set(it.section, arr)
    }
    return Array.from(m.entries()).sort((a,b) => a[0].localeCompare(b[0]))
  }, [items])

  return (
    <div className="p-4">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">History</h1>
            {selectedWeek && (
              <div className="text-sm text-gray-600"><WeekTitle iso={selectedWeek} /></div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select week…</option>
              {weeks.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
            <div className="rounded-md bg-gray-100 p-1 inline-flex">
              <button
                className={`px-3 py-1.5 text-sm rounded ${view==='dishes' ? 'bg-white shadow' : 'text-gray-700 hover:text-gray-900'}`}
                onClick={() => setView('dishes')}
              >
                Dishes
              </button>
              <button
                className={`px-3 py-1.5 text-sm rounded ${view==='groceries' ? 'bg-white shadow' : 'text-gray-700 hover:text-gray-900'}`}
                onClick={() => setView('groceries')}
              >
                Grocery List
              </button>
            </div>
          </div>
        </div>

        {!selectedWeek && (
          <div className="text-sm text-gray-600">Select a week to view history.</div>
        )}

        {selectedWeek && view === 'dishes' && (
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50/80">
                <tr>
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">Date</th>
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">Meal</th>
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">Recipe</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, idx) => {
                  const recipe = recipes.find((r) => r.id === e.recipeId)
                  return (
                    <tr key={idx} className="odd:bg-white even:bg-gray-50/60">
                      <td className="p-3 text-sm">{e.date}</td>
                      <td className="p-3 text-sm capitalize">{e.mealType}</td>
                      <td className="p-3 text-sm">{recipe?.title ?? '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {selectedWeek && view === 'groceries' && (
          <div className="space-y-4">
            {grouped.map(([section, arr]) => (
              <div key={section}>
                <div className="mb-2 px-1">
                  <h3 className="text-base font-semibold tracking-tight text-gray-800 flex items-center gap-2">
                    <span className="text-base" aria-hidden>{sectionIcon(section)}</span>
                    <span>{section}</span>
                  </h3>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                  <ul className="divide-y">
                    {arr.map((it) => (
                      <li key={`${it.nameNormalized}|${it.unit ?? ''}`} className="p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="h-8 w-8 flex items-center justify-center rounded-full bg-gray-100 text-base" aria-hidden>
                            {iconForItem(it.displayName)}
                          </div>
                          <div>
                            <div className="font-medium capitalize">
                              {it.displayName}
                              {it.totalQuantity != null && (
                                <span className="ml-2 text-sm text-gray-700">— {Math.round((it.totalQuantity + Number.EPSILON) * 100) / 100} {it.unit ?? ''}</span>
                              )}
                            </div>
                            <div className="text-xs text-gray-600">{Array.from(new Set(it.sources)).join(', ')}</div>
                          </div>
                        </div>
                        <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-600" />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
