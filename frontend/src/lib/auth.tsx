import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { estanteApi } from '../services/estante'
import { LOGOUT_EVENT, tokenStorage } from './api'
import type { User } from './types'

interface AuthState {
  user: User | null
  /** true enquanto confere o token salvo no navegador */
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: { name: string; email: string; password: string; password_confirmation: string }) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()))

  const refresh = useCallback(async () => {
    setUser(await estanteApi.me())
  }, [])

  // Ao abrir o app, valida o token salvo.
  useEffect(() => {
    if (!tokenStorage.get()) return
    refresh()
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false))
  }, [refresh])

  // Qualquer 401 da API desloga.
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener(LOGOUT_EVENT, onLogout)
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      refresh,
      async login(email, password) {
        const res = await estanteApi.login({ email, password })
        tokenStorage.set(res.token)
        setUser(await estanteApi.me())
      },
      async register(data) {
        const res = await estanteApi.register(data)
        tokenStorage.set(res.token)
        setUser(await estanteApi.me())
      },
      async logout() {
        await estanteApi.logout().catch(() => undefined)
        tokenStorage.clear()
        setUser(null)
      },
    }),
    [user, loading, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
