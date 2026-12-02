import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './api'

interface ApiState<T> {
  data: T | undefined
  error: string | null
  loading: boolean
}

/**
 * Carrega dados de uma função assíncrona e refaz quando `deps` mudam.
 * `reload()` força uma nova busca; `setData` permite atualizar localmente.
 */
export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<ApiState<T>>({ data: undefined, error: null, loading: true })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    fn()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((err) => alive && setState({ data: undefined, error: errorMessage(err), loading: false }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const setData = useCallback((data: T) => setState((s) => ({ ...s, data })), [])

  return { ...state, reload, setData }
}
