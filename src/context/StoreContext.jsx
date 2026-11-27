import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchCategories, fetchGovernorates, fetchSettings } from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase'

/** Store-wide data loaded from Supabase: settings, governorates (shipping) and categories. */
const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(null)
  const [governorates, setGovernorates] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) return
    try {
      setError(null)
      const [s, g, c] = await Promise.all([fetchSettings(), fetchGovernorates(), fetchCategories()])
      setSettings(s)
      setGovernorates(g)
      setCategories(c.filter((x) => x.is_active))
    } catch (e) {
      console.error(e)
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const value = useMemo(
    () => ({ settings, governorates, categories, loading, error, reload }),
    [settings, governorates, categories, loading, error, reload],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  return useContext(StoreContext)
}
