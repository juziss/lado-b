import { motion, useReducedMotion } from 'framer-motion'
import { useDominantColor } from '../../lib/color'
import type { Disc } from '../../lib/types'

/**
 * Lombada na estante (HANDOFF.md): 38px que abre para 214px mostrando a capa.
 * Hover sobe 8px; a selecionada sobe 18px com sombra impressa.
 * A cor vem da capa (já escurecida para o texto creme ter 4,5:1).
 */
export function ShelfSpine({ disc, open, onSelect }: { disc: Disc; open: boolean; onSelect: () => void }) {
  const reduceMotion = useReducedMotion()
  const color = useDominantColor(disc.cover_url)

  return (
    <div role="listitem" className="shrink-0">
    <motion.button
      type="button"
      aria-label={`${disc.title} — ${disc.artist}`}
      aria-pressed={open}
      onClick={onSelect}
      initial={false}
      animate={{ width: open ? 214 : 38, y: open ? -18 : 0 }}
      whileHover={open || reduceMotion ? undefined : { y: -8 }}
      whileFocus={open || reduceMotion ? undefined : { y: -8 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
      className={`relative h-[214px] shrink-0 overflow-hidden rounded-xs border-2 border-cafe-900 text-left ${open ? 'shadow-print' : ''}`}
      style={{ backgroundColor: color }}
    >
      {/* capa aparece quando abre */}
      {disc.cover_url && (
        <img
          src={disc.cover_url}
          alt=""
          crossOrigin="anonymous"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      {/* título na vertical, como na lombada de um disco */}
      <span
        aria-hidden
        className={`absolute inset-0 flex items-center justify-start gap-2 overflow-hidden px-2 py-3 font-mono text-[11px] font-bold tracking-[0.12em] whitespace-nowrap text-creme-50 uppercase [writing-mode:vertical-rl] rotate-180 transition-opacity ${open ? 'opacity-0' : 'opacity-100'}`}
      >
        {disc.favorite && <span className="text-mostarda-300">♥</span>}
        <span className="truncate">{disc.title}</span>
        <span className="text-creme-200/80">· {disc.artist}</span>
      </span>
    </motion.button>
    </div>
  )
}
