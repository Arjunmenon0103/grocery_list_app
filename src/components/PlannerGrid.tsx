import { addDays, format, parseISO } from 'date-fns'
import { useAppStore } from '../state/store'
import type { MealType } from '../domain/schemas'
import { useRecipes } from '../hooks/useRecipes'

const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner']

export default function PlannerGrid() {
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  const entries = useAppStore((s) => s.entries)
  const setMeal = useAppStore((s) => s.setMeal)
  const { recipes, loading } = useRecipes()

  const weekStart = parseISO(weekStartISO)
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
      <table className="min-w-full">
        <thead className="bg-gray-50/80">
          <tr>
            <th className="p-3 text-left text-sm font-semibold text-gray-700">Meal</th>
            {days.map((d) => (
              <th key={d.toISOString()} className="p-3 text-left text-sm font-semibold text-gray-700">
                {format(d, 'EEE dd MMM')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {mealTypes.map((meal) => (
            <tr key={meal} className="odd:bg-white even:bg-gray-50/60">
              <td className="p-3 capitalize text-sm font-medium text-gray-800">{meal}</td>
              {days.map((d) => {
                const dateISO = format(d, 'yyyy-MM-dd')
                const cell = entries.find((e) => e.date === dateISO && e.mealType === meal)
                const value = cell?.recipeId || ''
                return (
                  <td key={dateISO} className="p-3">
                    <select
                      className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      value={value}
                      onChange={(e) => setMeal(dateISO, meal, { recipeId: e.target.value || undefined })}
                      disabled={loading}
                    >
                      <option value="">— Select —</option>
                      {recipes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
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
