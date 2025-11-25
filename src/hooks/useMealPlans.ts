import { useEffect, useState, useCallback } from 'react'
import { db } from '../db/client'
import type { MealEntry } from '../domain/schemas'
import { liveQuery } from 'dexie'

export function useMealPlans() {
  const [weeks, setWeeks] = useState<string[]>([])

  useEffect(() => {
    const sub = liveQuery(async () => {
      const plans = await db.mealPlans.toArray()
      return plans.map((p) => p.weekStartISO).sort()
    }).subscribe({
      next: (w) => setWeeks(w),
      error: () => {},
    })
    return () => sub.unsubscribe()
  }, [])

  const load = useCallback(async (weekStartISO: string) => {
    const plan = await db.mealPlans.get(weekStartISO)
    return plan?.entries ?? []
  }, [])

  const save = useCallback(async (weekStartISO: string, entries: MealEntry[]) => {
    await db.mealPlans.put({ weekStartISO, entries })
  }, [])

  return { weeks, load, save }
}
