import { useEffect, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useAuth } from '../../lib/auth'
import { usePlayer } from '../../lib/player'

/** Ícones simples (traço), decorativos. */
const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
    {children}
  </svg>
)

const NAV = [
  { to: '/buscar', label: 'Buscar', bg: 'bg-laranja-700', fg: 'text-creme-50', icon: <Icon><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon> },
  { to: '/estante', label: 'Minha estante', bg: 'bg-mostarda-500', fg: 'text-cafe-900', icon: <Icon><path d="M4 4v16M9 4v16M14 5l4 15M3 20h18" /></Icon> },
  { to: '/amigos', label: 'Amigos', bg: 'bg-vinho-700', fg: 'text-creme-50', icon: <Icon><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .8 3 3 3 6" /></Icon> },
  { to: '/recomendacoes', label: 'Recomendações', bg: 'bg-oliva-700', fg: 'text-creme-50', icon: <Icon><path d="M5 3h11l3 3v15H5z" /><path d="M9 10h6M9 14h6M9 18h3" /></Icon> },
  { to: '/compatibilidade', label: 'Compatibilidade', bg: 'bg-rosa-300', fg: 'text-cafe-900', icon: <Icon><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></Icon> },
  { to: '/perfil', label: 'Perfil', bg: 'bg-cafe-500', fg: 'text-creme-50', icon: <Icon><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></Icon> },
  { to: '/apoiar', label: 'Apoiar', bg: 'bg-laranja-700', fg: 'text-creme-50', icon: <Icon><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></Icon> },
  { to: '/integracoes', label: 'Integrações', bg: 'bg-mostarda-500', fg: 'text-cafe-900', icon: <Icon><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M8 7.5l3 8M16 7.5l-3 8M8.5 6h7" /></Icon> },
]

interface SidebarProps {
  /** trilho (768–1279px) expandido */
  expanded: boolean
  onToggleExpanded: () => void
  /** gaveta (< 768px) aberta */
  drawerOpen: boolean
  onCloseDrawer: () => void
}

/**
 * Menu lateral em "lombadas de disco".
 * ≥ 1280px: 264px · 768–1279px: trilho de 92px (só ícones) com botão para expandir · < 768px: gaveta.
 * A partir de 768px fica grudado no topo da janela (sticky, altura 100dvh) dentro da coluna do Layout.
 */
export function Sidebar({ expanded, onToggleExpanded, drawerOpen, onCloseDrawer }: SidebarProps) {
  const { user, logout } = useAuth()
  const player = usePlayer()
  const location = useLocation()

  // fecha a gaveta ao navegar e com Esc
  useEffect(() => onCloseDrawer(), [location.pathname, onCloseDrawer])
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseDrawer()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen, onCloseDrawer])

  // no trilho recolhido, os rótulos ficam só para leitores de tela
  const hideLabel = expanded ? '' : 'md:max-xl:sr-only'

  return (
    <>
      {drawerOpen && (
        <div aria-hidden className="fixed inset-0 z-30 bg-cafe-900/50 md:hidden" onClick={onCloseDrawer} />
      )}

      <aside
        aria-label="Menu principal"
        className={`paper-dark fixed inset-y-0 left-0 z-40 flex w-sidebar flex-col overflow-x-hidden overflow-y-auto py-6 text-creme-50 shadow-[6px_0_0_#2B140A] transition-[transform,width] duration-300 ease-needle
          md:sticky md:top-0 md:bottom-auto md:h-dvh
          ${drawerOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'} md:visible md:translate-x-0
          ${expanded ? 'md:w-sidebar' : 'md:w-rail'} xl:w-sidebar`}
      >
        <NavLink
          to="/estante"
          className={`t-script mb-8 px-6 text-[40px] text-creme-50 ${expanded ? '' : 'md:max-xl:px-0 md:max-xl:text-center md:max-xl:text-[30px]'}`}
        >
          <span className={hideLabel}>Lado </span>
          <span className="text-mostarda-300">B</span>
        </NavLink>

        <nav className="flex flex-1 flex-col gap-2 pr-6">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/perfil'}
              title={item.label}
              className={({ isActive }) =>
                `flex min-h-12 items-center gap-3 rounded-r-sm border-2 border-l-0 border-cafe-900 pl-6 pr-3 font-mono text-label font-bold uppercase transition-transform duration-200 ease-needle ${item.bg} ${item.fg}
                 ${expanded ? '' : 'md:max-xl:justify-center md:max-xl:pl-3'}
                 ${isActive ? 'translate-x-[18px] shadow-print' : 'hover:translate-x-2 focus-visible:translate-x-2'}`
              }
            >
              {item.icon}
              <span className={`truncate ${hideLabel}`}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          className="mx-auto mb-4 hidden min-h-11 items-center gap-2 px-3 font-mono text-label uppercase text-creme-200 hover:text-creme-50 md:flex xl:hidden"
        >
          <span aria-hidden>{expanded ? '«' : '»'}</span>
          <span className={hideLabel}>{expanded ? 'Recolher menu' : 'Expandir menu'}</span>
        </button>

        <div className={`border-t-2 border-dotted border-creme-200/30 px-6 pt-4 ${expanded ? '' : 'md:max-xl:px-2 md:max-xl:text-center'}`}>
          <p className={`truncate text-body-sm text-creme-200 ${hideLabel}`}>{user?.name}</p>
          <button
            type="button"
            onClick={() => {
              player.close()
              void logout()
            }}
            className="min-h-11 font-mono text-label uppercase text-creme-200 hover:text-mostarda-300"
          >
            Sair
          </button>
        </div>
      </aside>
    </>
  )
}
