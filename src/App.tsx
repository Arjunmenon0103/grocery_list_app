import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { useAppStore } from './state/store'
import PlannerPage from './pages/PlannerPage'
import GroceryListPage from './pages/GroceryListPage'
import RecipesPage from './pages/RecipesPage'
import HistoryPage from './pages/HistoryPage'

function App() {
  const people = useAppStore((s) => s.peopleCount)
  const setPeople = useAppStore((s) => s.setPeopleCount)
  return (
    <BrowserRouter>
      <div className="min-h-full">
        <header className="sticky top-0 z-40 border-b shadow-md bg-gradient-to-r from-[#0b1e3b] via-[#0a2246] to-[#0c2a5e]">
          <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-tight text-white">Grocery List App</h1>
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
          <div className="mx-auto max-w-7xl px-6 py-3 flex items-center gap-3">
            <span className="text-xs font-medium tracking-wide text-gray-600 uppercase">Planning For</span>
            <input
              aria-label="People"
              type="number"
              min={1}
              max={12}
              value={people}
              onChange={(e) => setPeople(Number(e.target.value))}
              className="w-20 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <span className="text-sm text-gray-600">people</span>
          </div>
        </div>
        <main className="mx-auto max-w-7xl px-6 py-10">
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
