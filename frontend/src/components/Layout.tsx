import { motion, useReducedMotion } from 'framer-motion'
import { useCallback, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Sidebar } from './layout/Sidebar'
import { MiniPlayer } from './player/MiniPlayer'

/** Layout das telas logadas: lombadas à esquerda, conteúdo e mini player. */
export function Layout() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const [expanded, setExpanded] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  return (
    <div className="min-h-screen">
      {/* barra superior só no celular */}
      <header className="paper-dark sticky top-0 z-20 flex h-16 items-center justify-between px-4 text-creme-50 md:hidden">
        <NavLink to="/estante" className="t-script text-[32px]">
          Lado <span className="text-mostarda-300">B</span>
        </NavLink>
        <button
          type="button"
          className="btn btn-icon border-creme-200 text-creme-50"
          aria-label="Abrir menu"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          ☰
        </button>
      </header>

      <Sidebar
        expanded={expanded}
        onToggleExpanded={() => setExpanded((v) => !v)}
        drawerOpen={drawerOpen}
        onCloseDrawer={closeDrawer}
      />

      <main className="px-4 pt-8 pb-32 md:ml-rail md:px-10 xl:ml-sidebar xl:px-14">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto max-w-6xl"
        >
          <Outlet />
        </motion.div>
      </main>

      <MiniPlayer />
    </div>
  )
}
