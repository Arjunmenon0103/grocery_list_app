import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../state/store'
import { db } from '../db/client'
import type { Recipe } from '../domain/schemas'
import { aggregateFromRecipes, type AggregatedItem } from '../domain/aggregate'
import { estimateIngredient, currencySymbol } from '../domain/catalog'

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

  const country = useAppStore((s) => s.country)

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
  const totals = useMemo(() => {
    let kcal = 0, cost = 0
    for (const it of itemsWithEstimates) {
      if (it.kcal != null) kcal += it.kcal
      if ((it as any).cost != null) cost += (it as any).cost
    }
    return { kcal: Math.round(kcal), cost: Math.round(cost * 100) / 100 }
  }, [itemsWithEstimates])

  const buildShareText = (): string => {
    const header = `Grocery List — ~ ${totals.kcal} kcal · ${currencySymbol(country)} ${totals.cost}`
    const lines: string[] = [header, '']
    for (const [section, arr] of grouped) {
      lines.push(`# ${section}`)
      for (const it of arr as any[]) {
        const qty = it.totalQuantity != null ? `${Math.round((it.totalQuantity + Number.EPSILON) * 100) / 100} ${it.unit ?? ''}` : ''
        const chips: string[] = []
        if (it.kcal != null) chips.push(`~${Math.round(it.kcal)} kcal`)
        if (it.cost != null) chips.push(`${currencySymbol(country)} ${Math.round(it.cost * 100) / 100}`)
        lines.push(`• ${it.displayName}${qty ? ` — ${qty}` : ''}${chips.length ? ` (${chips.join(' · ')})` : ''}`)
      }
      lines.push('')
    }
    return lines.join('\n')
  }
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
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Grocery List</h1>
          <div className="flex items-center gap-2">
            <button
              className="text-xs rounded-md border px-2.5 py-1.5 hover:bg-gray-50"
              onClick={() => {
                const text = buildShareText()
                const mailto = `mailto:?subject=${encodeURIComponent('Grocery List')}&body=${encodeURIComponent(text)}`
                window.location.href = mailto
              }}
            >
              Email
            </button>
            <button
              className="text-xs rounded-md border px-2.5 py-1.5 hover:bg-gray-50"
              onClick={() => {
                const text = buildShareText()
                const url = `https://wa.me/?text=${encodeURIComponent(text)}`
                window.open(url, '_blank')
              }}
            >
              WhatsApp
            </button>
            <button
              className="text-xs rounded-md border px-2.5 py-1.5 hover:bg-gray-50"
              onClick={async () => {
                const text = buildShareText()
                if ((navigator as any).share) {
                  try { await (navigator as any).share({ title: 'Grocery List', text }) } catch {}
                } else if (navigator.clipboard?.writeText) {
                  await navigator.clipboard.writeText(text)
                  alert('Grocery list copied to clipboard')
                }
              }}
            >
              Share
            </button>
          </div>
          <div className="text-sm text-gray-700">
            {loading ? 'Loading recipes…' : (
              <span>
                {itemsWithEstimates.length} items · ~ {totals.kcal} kcal · {currencySymbol(country)} {totals.cost}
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
              <h2 className="text-lg font-semibold tracking-tight text-gray-800 flex items-center gap-2">
                <span className="text-base" aria-hidden>{sectionIcon(section)}</span>
                <span>{section}</span>
              </h2>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <ul className="divide-y">
                {arr.map((it: any) => (
                  <li key={`${it.nameNormalized}|${it.unit ?? ''}`} className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 flex items-center justify-center rounded-full bg-gray-100 text-base" aria-hidden>
                        {iconForItem(it.displayName)}
                      </div>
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
                          {(it.kcal != null || it.cost != null) && (
                            <span className="inline-flex items-center gap-2">
                              {it.kcal != null && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">~ {Math.round(it.kcal)} kcal</span>}
                              {(it as any).cost != null && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">{currencySymbol(country)} {Math.round(((it as any).cost as number) * 100) / 100}</span>}
                            </span>
                          )}
                        </div>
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
