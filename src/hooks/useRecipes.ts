import { useEffect, useState, useCallback } from 'react'
import { db } from '../db/client'
import type { Ingredient, Recipe } from '../domain/schemas'
import { liveQuery } from 'dexie'

export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sub = liveQuery(() => db.recipes.toArray()).subscribe({
      next: (rows) => {
        setRecipes(rows)
        setLoading(false)
      },
      error: () => setLoading(false),
    })
    return () => sub.unsubscribe()
  }, [])

  const create = useCallback(async (r: Omit<Recipe, 'id'> & { id?: string }) => {
    const id = r.id ?? crypto.randomUUID()
    await db.recipes.put({ ...r, id })
    return id
  }, [])

  const update = useCallback(async (id: string, patch: Partial<Recipe>) => {
    await db.recipes.update(id, patch)
  }, [])

  const remove = useCallback(async (id: string) => {
    await db.recipes.delete(id)
  }, [])

  return { recipes, loading, create, update, remove }
}

export function normalizeIngredient(name: string, quantity?: number, unit?: string): Ingredient {
  const nameNormalized = name.trim().toLowerCase()
  return { nameRaw: name, nameNormalized, quantity, unit }
}
