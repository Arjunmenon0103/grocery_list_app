import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { startOfWeek, addWeeks, format } from 'date-fns'
import { useAppStore } from './state/store'
import PlannerPage from './pages/PlannerPage'
import GroceryListPage from './pages/GroceryListPage'
import RecipesPage from './pages/RecipesPage'
import HistoryPage from './pages/HistoryPage'

function DietSelector() {
  const diet = useAppStore((s) => s.diet)
  const setDiet = useAppStore((s) => s.setDiet)
  return (
    <select
      aria-label="Diet"
      value={diet}
      onChange={(e) => setDiet(e.target.value as any)}
      className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
    >
      <option value="mix">mix</option>
      <option value="veg">veg</option>
      <option value="meat">meat</option>
      <option value="vegan">vegan</option>
    </select>
  )
}

function App() {
  const people = useAppStore((s) => s.peopleCount)
  const setPeople = useAppStore((s) => s.setPeopleCount)
  const country = useAppStore((s) => s.country)
  const setCountry = useAppStore((s) => s.setCountry)
  const weekStartISO = useAppStore((s) => s.weekStartISO)
  const setWeekStart = useAppStore((s) => s.setWeekStart)
  const weekOptions = (() => {
    const base = startOfWeek(new Date(), { weekStartsOn: 1 })
    return Array.from({ length: 4 }, (_, i) => {
      const d = addWeeks(base, i)
      return { iso: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE dd MMM') }
    })
  })()
  return (
    <BrowserRouter>
      <div className="min-h-full">
        <header className="sticky top-0 z-40 border-b shadow-md bg-gradient-to-r from-[#0b1e3b] via-[#0a2246] to-[#0c2a5e]">
          <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-tight text-white inline-flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-6 w-6 rotate-180 opacity-90"
                aria-hidden="true"
              >
                <path d="M3 3h2l.4 2M7 13h10l3-8H6.4M7 13L6 6M7 13l-2 7m12-7 1 7M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/>
              </svg>
              CartMeal
            </h1>
            <nav className="flex items-center gap-1 text-sm">
              <NavLink
                to="/planner"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md transition-colors font-medium uppercase tracking-wide ${isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'}`
                }
              >
                Planner
              </NavLink>
              <NavLink
                to="/recipes"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md transition-colors font-medium uppercase tracking-wide ${isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'}`
                }
              >
                Recipes
              </NavLink>
              <NavLink
                to="/list"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md transition-colors font-medium uppercase tracking-wide ${isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'}`
                }
              >
                Grocery List
              </NavLink>
              <NavLink
                to="/history"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md transition-colors font-medium uppercase tracking-wide ${isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'}`
                }
              >
                History
              </NavLink>
            </nav>
          </div>
        </header>
        {/* Toolbar under the header for planning controls */}
        <div className="border-b bg-white">
          <div className="mx-auto max-w-7xl px-6 py-3 text-sm text-gray-700 grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
            <div className="flex items-center gap-2">
              <span>Planning for</span>
              <input
                aria-label="People"
                type="number"
                min={1}
                max={12}
                value={people}
                onChange={(e) => setPeople(Number(e.target.value))}
                className="w-24 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span>people</span>
            </div>
            <div className="flex items-center gap-2">
              <span>in country</span>
              <select
                aria-label="Country"
                value={country}
                onChange={(e) => setCountry(e.target.value as any)}
                className="min-w-[140px] rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="IN">India</option>
                <option value="DE">Germany</option>
                <option value="US">USA</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span>consuming</span>
              <DietSelector />
              <span>diet</span>
            </div>
            <div className="flex items-center gap-2">
              <span>for the week of</span>
              <select
                aria-label="Week of"
                value={weekStartISO}
                onChange={(e) => setWeekStart(e.target.value)}
                className="min-w-[160px] rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {weekOptions.map((w) => (
                  <option key={w.iso} value={w.iso}>{w.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <main className="mx-auto max-w-7xl px-3 md:px-6 py-6 md:py-10">
          <Routes>
            <Route path="/" element={<PlannerPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/list" element={<GroceryListPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
