import { motion } from 'framer-motion'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'

const NAV = [
  { to: '/buscar', label: 'Buscar' },
  { to: '/estante', label: 'Minha estante' },
  { to: '/amigos', label: 'Amigos' },
  { to: '/recomendacoes', label: 'Recomendações' },
  { to: '/compatibilidade', label: 'Compatibilidade' },
  { to: '/perfil', label: 'Perfil' },
]

/** Layout das telas logadas: menu lateral fixo + conteúdo. */
export function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 flex w-sidebar flex-col border-r border-border bg-surface p-4">
        <NavLink to="/estante" className="mb-8 px-3 font-display text-2xl font-bold">
          Lado <span className="text-accent">B</span>
        </NavLink>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/perfil'}
              className={({ isActive }) =>
                `rounded-control px-3 py-2 text-sm transition ${
                  isActive ? 'bg-surface-2 font-semibold text-text' : 'text-muted hover:text-text'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-border pt-4 text-sm">
          <p className="truncate px-3 text-muted">{user?.name}</p>
          <button onClick={logout} className="mt-2 px-3 text-muted hover:text-danger">
            Sair
          </button>
        </div>
      </aside>

      <main className="ml-sidebar flex-1 p-8">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto max-w-6xl"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
