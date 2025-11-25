import { useMemo, useState } from 'react'
import { useRecipes, normalizeIngredient } from '../hooks/useRecipes'
import type { Ingredient } from '../domain/schemas'

function parseIngredients(text: string): Ingredient[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  return lines.map((line) => {
    // naive parse: "qty unit name" or just "name"
    const m = line.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s+(\w+)\s+(.+)$/)
    if (m) {
      const qtyStr = m[1]
      const unit = m[2]
      const name = m[3]

      const parseNumberish = (s: string): number | undefined => {
        const t = s.trim()
        // mixed number like "1 1/2"
        if (/^\d+\s+\d+\/\d+$/.test(t)) {
          const [whole, frac] = t.split(/\s+/)
          const [num, den] = frac.split('/').map((x) => Number(x))
          const val = Number(whole) + (den ? Number(num) / den : 0)
          return isNaN(val) ? undefined : val
        }
        // fraction like "1/2"
        if (/^\d+\/\d+$/.test(t)) {
          const [num, den] = t.split('/').map((x) => Number(x))
          const val = den ? Number(num) / den : Number(num)
          return isNaN(val) ? undefined : val
        }
        const n = Number.parseFloat(t)
        return isNaN(n) ? undefined : n
      }

      const qty = parseNumberish(qtyStr)
      return normalizeIngredient(name, qty, unit)
    }
    return normalizeIngredient(line)
  })
}

export default function RecipesPage() {
  const { recipes, loading, create, update, remove } = useRecipes()
  const [title, setTitle] = useState('')
  const [ingText, setIngText] = useState('')
  const [filter, setFilter] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const isBreakfastTitle = (title: string): boolean => {
    const t = title.toLowerCase()
    return /poha|upma|idli|dosa|paratha|chapati|pancake|waffle|cereal|muesli|granola|oats?|toast|bread|omelet|omelette|egg|smoothie|bowl/.test(t)
  }
  const iconFor = (title: string): string => {
    const t = title.toLowerCase()
    if (/cereal|muesli|granola|oats?/.test(t)) return '🥣'
    if (/pancake|waffle/.test(t)) return '🥞'
    if (/(bread|toast)/.test(t)) return '🍞'
    if (/omelet|omelette|egg/.test(t)) return '🍳'
    if (/smoothie/.test(t)) return '🥤'
    if (/idli|dosa|paratha|chapati/.test(t)) return '🫓'
    if (/poha|upma/.test(t)) return '🍚'
    if (/salad|greens?/.test(t)) return '🥗'
    if (/chicken|paneer|tofu|egg/.test(t)) return '🍗'
    if (/pasta|spaghetti/.test(t)) return '🍝'
    if (/pizza/.test(t)) return '🍕'
    if (/soup|curry|dal|tadka|masala|thai|butter/.test(t)) return '🍛'
    if (/biryani|fried rice|rice/.test(t)) return '🍚'
    if (/sandwich|wrap|roll/.test(t)) return '🥪'
    return '🍽️'
  }

  const filtered = useMemo(() => {
    const f = filter.trim().toLowerCase()
    if (!f) return recipes
    return recipes.filter((r) => r.title.toLowerCase().includes(f))
  }, [filter, recipes])

  return (
    <div className="p-4 space-y-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-end gap-3 flex-wrap">
          <div>
            <label className="block text-sm font-medium">Filter</label>
            <input
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search recipes"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
            <h2 className="text-lg font-semibold tracking-tight">
              {editingId ? `Edit Recipe` : `Add Recipe`}
            </h2>
            <input
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="w-full h-40 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder={`One ingredient per line. Examples:\n2 cups milk\n1 tbsp sugar\neggs`}
              value={ingText}
              onChange={(e) => setIngText(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <button
                className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-white text-sm shadow-sm hover:bg-emerald-700 active:translate-y-px disabled:opacity-50"
                disabled={!title.trim()}
                onClick={async () => {
                  const ingredients = parseIngredients(ingText)
                  if (editingId) {
                    await update(editingId, { title: title.trim(), ingredients })
                  } else {
                    await create({ title: title.trim(), ingredients })
                  }
                  setTitle('')
                  setIngText('')
                  setEditingId(null)
                }}
              >
                {editingId ? 'Save Changes' : 'Save Recipe'}
              </button>
              {editingId && (
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm shadow-sm hover:bg-gray-50"
                  onClick={() => { setEditingId(null); setTitle(''); setIngText('') }}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-0 shadow-sm">
            <div className="px-4 py-3 border-b">
              <h2 className="text-lg font-semibold tracking-tight">Recipes {loading && <span className="text-gray-500 text-sm">(loading...)</span>}</h2>
            </div>
            <ul className="divide-y">
              {filtered.map((r) => {
                const isB = isBreakfastTitle(r.title)
                return (
                  <li key={r.id} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        <span className="text-base" aria-hidden>{iconFor(r.title)}</span>
                        <button
                          className="text-left hover:underline"
                          onClick={() => {
                            // load recipe into editor for full edit
                            setEditingId(r.id)
                            setTitle(r.title)
                            const toLine = (name: string, qty?: number, unit?: string) => {
                              if (qty != null && unit) return `${qty} ${unit} ${name}`
                              if (qty != null) return `${qty} ${name}`
                              return name
                            }
                            setIngText(r.ingredients.map((i) => toLine(i.nameRaw, i.quantity as any, i.unit)).join('\n'))
                          }}
                        >
                          {r.title}
                        </button>
                        <span className={`text-[10px] rounded px-1.5 py-0.5 border ${isB ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                          {isB ? 'Breakfast' : 'Lunch & Dinner'}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600">
                        {r.ingredients.map((i) => i.nameRaw).join(', ')}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="text-xs rounded-md border px-2 py-1 hover:bg-gray-50"
                        onClick={() => {
                          setEditingId(r.id)
                          setTitle(r.title)
                          const toLine = (name: string, qty?: number, unit?: string) => {
                            if (qty != null && unit) return `${qty} ${unit} ${name}`
                            if (qty != null) return `${qty} ${name}`
                            return name
                          }
                          setIngText(r.ingredients.map((i) => toLine(i.nameRaw, i.quantity as any, i.unit)).join('\n'))
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="text-xs rounded-md border px-2 py-1 hover:bg-red-50 text-red-600"
                        onClick={() => remove(r.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
