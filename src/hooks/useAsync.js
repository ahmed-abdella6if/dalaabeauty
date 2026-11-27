import { useCallback, useEffect, useRef, useState } from 'react'

/** Minimal data-fetching hook with loading / error / reload. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: undefined, loading: true, error: null })
  const latest = useRef(0)

  const run = useCallback(async () => {
    const id = ++latest.current
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fn()
      if (id === latest.current) setState({ data, loading: false, error: null })
    } catch (error) {
      console.error(error)
      if (id === latest.current) setState({ data: undefined, loading: false, error })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    run()
  }, [run])

  return { ...state, reload: run }
}
