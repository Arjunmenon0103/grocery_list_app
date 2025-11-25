import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../state/store'
import { db } from '../db/client'
import type { Recipe } from '../domain/schemas'
import { aggregateFromRecipes, type AggregatedItem } from '../domain/aggregate'
import { estimateIngredient } from '../domain/catalog'

export default function GroceryListPage() {
  const entries = useAppStore((s) => s.entries)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(false)

  const recipeIds = useMemo(() =>
    Array.from(new Set(entries.map((e) => e.recipeId).filter(Boolean))) as string[],
  [entries])

  useEffect(() => {
    let alive = true
    async function fetchRecipes() {
      setLoading(true)
      try {
        const rows = recipeIds.length
          ? await db.recipes.where('id').anyOf(recipeIds).toArray()
          : []
        if (alive) setRecipes(rows)
      } finally {
        if (alive) setLoading(false)
      }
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
  const totals = useMemo(() => {
    let kcal = 0, eur = 0
    for (const it of itemsWithEstimates) {
      if (it.kcal != null) kcal += it.kcal
      if (it.eur != null) eur += it.eur
    }
    return { kcal: Math.round(kcal), eur: Math.round(eur * 100) / 100 }
  }, [itemsWithEstimates])
  const grouped = useMemo(() => {
    const m = new Map<string, AggregatedItem[]>()
    for (const it of itemsWithEstimates as any[]) {
      const arr = m.get(it.section) ?? []
      arr.push(it)
      m.set(it.section, arr)
    }
    return Array.from(m.entries()).sort((a,b) => a[0].localeCompare(b[0]))
  }, [itemsWithEstimates])

  return (
    <div className="p-4 space-y-4">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Grocery List</h1>
          <div className="text-sm text-gray-700">
            {loading ? 'Loading recipes…' : (
              <span>
                {itemsWithEstimates.length} items · ~ {totals.kcal} kcal · € {totals.eur}
              </span>
            )}
          </div>
        </div>

      {recipeIds.length === 0 && (
        <div className="text-sm text-gray-600">No recipes selected in planner.</div>
      )}

        {grouped.map(([section, arr]) => (
          <div key={section} className="mt-6">
            <div className="mb-2 px-1">
              <h2 className="text-lg font-semibold tracking-tight text-gray-800">{section}</h2>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <ul className="divide-y">
                {arr.map((it: any) => (
                  <li key={`${it.nameNormalized}|${it.unit ?? ''}`} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium capitalize">
                        {it.displayName}
                        {it.totalQuantity != null && (
                          <span className="ml-2 text-sm text-gray-700">
                            — {Math.round((it.totalQuantity + Number.EPSILON) * 100) / 100} {it.unit ?? ''}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-600 flex items-center gap-2 flex-wrap">
                        <span>{Array.from(new Set(it.sources)).join(', ')}</span>
                        {(it.kcal != null || it.eur != null) && (
                          <span className="inline-flex items-center gap-2">
                            {it.kcal != null && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">~ {Math.round(it.kcal)} kcal</span>}
                            {it.eur != null && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">€ {Math.round(it.eur * 100) / 100}</span>}
                          </span>
                        )}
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
    </div>
  )
}
