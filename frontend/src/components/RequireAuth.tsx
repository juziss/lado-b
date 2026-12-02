import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'
import { Loading } from './ui'

/** Protege as rotas logadas; sem usuário, manda para /login guardando a origem. */
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  return <Outlet />
}

/**
 * Telas de login/cadastro. Assim que houver usuário (inclusive logo após entrar),
 * redireciona: para a página protegida de onde veio, para a busca (conta nova)
 * ou para a estante.
 */
export function GuestOnly() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (user) {
    const from = (location.state as { from?: string } | null)?.from
    const fallback = location.pathname === '/cadastro' ? '/buscar' : '/estante'
    return <Navigate to={from ?? fallback} replace />
  }

  return <Outlet />
}
