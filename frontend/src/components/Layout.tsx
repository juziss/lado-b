import { motion, useReducedMotion } from 'framer-motion'
import { useCallback, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Sidebar } from './layout/Sidebar'
import { MiniPlayer } from './player/MiniPlayer'

/**
 * Layout das telas logadas: lombadas à esquerda, conteúdo e mini player.
 *
 * A partir de 768px é uma linha flex: a coluna do menu acompanha a altura da
 * página inteira e o menu fica grudado no topo da janela (sticky, 100dvh),
 * enquanto o conteúdo rola ao lado. No celular o menu vira gaveta.
 */
export function Layout() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const [expanded, setExpanded] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  return (
    <div className="min-h-dvh md:flex">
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

      {/* coluna do menu: no celular não tem caixa própria (a gaveta é fixed) */}
      <div className="paper-dark contents md:relative md:z-30 md:block md:w-rail md:shrink-0 md:shadow-[6px_0_0_#2B140A] xl:w-sidebar">
        <Sidebar
          expanded={expanded}
          onToggleExpanded={() => setExpanded((v) => !v)}
          drawerOpen={drawerOpen}
          onCloseDrawer={closeDrawer}
        />
      </div>

      {/* overflow-x-clip (e não hidden) para não quebrar o sticky do mini player */}
      <main className="min-w-0 flex-1 overflow-x-clip px-4 pt-8 pb-6 md:px-10 xl:px-14">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto max-w-6xl"
        >
          <Outlet />
        </motion.div>

        {/* No fluxo da página: ocupa o próprio espaço no fim, então nunca cobre o conteúdo. */}
        <MiniPlayer />
      </main>
    </div>
  )
}
