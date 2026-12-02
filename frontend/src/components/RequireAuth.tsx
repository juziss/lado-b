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

/** Telas de login/cadastro: se já estiver logado, vai para a estante. */
export function GuestOnly() {
  const { user, loading } = useAuth()

  if (loading) return <Loading />
  if (user) return <Navigate to="/estante" replace />

  return <Outlet />
}
