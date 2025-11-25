import { addDays, format, parseISO } from 'date-fns'
import { useAppStore } from '../state/store'
import type { MealType } from '../domain/schemas'
import { useRecipes } from '../hooks/useRecipes'

const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner']

function iconFor(title: string, meal: MealType): string {
  const t = title.toLowerCase()
  // breakfast-specific variety
  if (meal === 'breakfast') {
    if (/cereal|muesli|granola|oats?/.test(t)) return '🥣'
    if (/pancake|waffle/.test(t)) return '🥞'
    if (/(bread|toast)/.test(t)) return '🍞'
    if (/omelet|omelette|egg/.test(t)) return '🍳'
    if (/smoothie/.test(t)) return '🥤'
    if (/idli|dosa|paratha|chapati/.test(t)) return '🫓'
    if (/poha|upma/.test(t)) return '🍚'
  }
  // general mappings
  if (/salad|greens?/.test(t)) return '🥗'
  if (/chicken|paneer|tofu|egg/.test(t)) return '🍗'
  if (/pasta|spaghetti/.test(t)) return '🍝'
  if (/pizza/.test(t)) return '🍕'
  if (/soup|curry|dal|tadka|masala|thai|butter/.test(t)) return '🍛'
  if (/biryani|fried rice|rice/.test(t)) return '🍚'
  if (/sandwich|wrap|roll/.test(t)) return '🥪'
  return '🍽️'
}

function isBreakfastTitle(title: string): boolean {
  const t = title.toLowerCase()
  return /poha|upma|idli|dosa|paratha|chapati|pancake|waffle|cereal|muesli|granola|oats?|toast|bread|omelet|omelette|egg|smoothie|bowl/.test(t)
}

export default function PlannerGrid() {
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  const entries = useAppStore((s) => s.entries)
  const setMeal = useAppStore((s) => s.setMeal)
  const diet = useAppStore((s) => s.diet)
  const { recipes, loading } = useRecipes()

  const weekStart = parseISO(weekStartISO)
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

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

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
      <table className="min-w-full">
        <thead className="bg-gray-50/80">
          <tr>
            <th className="p-2 md:p-3 text-left text-xs md:text-sm font-semibold text-gray-700">Meal</th>
            {days.map((d) => (
              <th key={d.toISOString()} className="p-2 md:p-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                {format(d, 'EEE dd MMM')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {mealTypes.map((meal) => (
            <tr key={meal} className="odd:bg-white even:bg-gray-50/60">
              <td className="p-2 md:p-3 capitalize text-xs md:text-sm font-medium text-gray-800">{meal}</td>
              {days.map((d) => {
                const dateISO = format(d, 'yyyy-MM-dd')
                const cell = entries.find((e) => e.date === dateISO && e.mealType === meal)
                const value = cell?.recipeId || ''
                return (
                  <td key={dateISO} className="p-2 md:p-3">
                    <select
                      className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-xs md:text-sm shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1"
                      value={value}
                      onChange={(e) => setMeal(dateISO, meal, { recipeId: e.target.value || undefined })}
                      disabled={loading}
                    >
                      <option value="">— Select —</option>
                      {(() => {
                        const b = recipes.filter((r) => isBreakfastTitle(r.title) && allowByDiet(r.title))
                        const m = recipes.filter((r) => !isBreakfastTitle(r.title) && allowByDiet(r.title))
                        return (
                          <>
                            {b.length > 0 && (
                              <optgroup label="Breakfast">
                                {b.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {iconFor(r.title, meal)} {r.title}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {m.length > 0 && (
                              <optgroup label="Lunch & Dinner">
                                {m.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {iconFor(r.title, meal)} {r.title}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        )
                      })()}
                    </select>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
