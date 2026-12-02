import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Cover } from './ui'
import { Vinyl } from './vinyl/Vinyl'

interface Props {
  deezerId: number
  title: string
  artist: string
  cover: string | null | undefined
  children?: ReactNode
}

/** Capa (sleeve) com o disco saindo por trás no hover, título e artista. */
export function AlbumCard({ deezerId, title, artist, cover, children }: Props) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.article initial="rest" whileHover="hover" whileFocus="hover" animate="rest" className="group flex flex-col gap-3">
      <Link to={`/album/${deezerId}`} className="relative block rounded-sm focus-visible:outline-3 focus-visible:outline-focus">
        <motion.div
          aria-hidden
          className="absolute inset-y-[6%] right-0 w-[88%]"
          variants={{ rest: { x: 0 }, hover: { x: reduceMotion ? 0 : '22%' } }}
          transition={{ duration: 0.35, ease: [0.3, 0.7, 0.2, 1] }}
        >
          <Vinyl size={400} cover={cover} className="w-full!" />
        </motion.div>
        <Cover src={cover} alt={`Capa de ${title}`} className="relative" />
      </Link>
      <div className="min-w-0">
        <h3 className="truncate font-display text-h3 font-semibold text-ink-strong" title={title}>
          {title}
        </h3>
        <p className="t-label truncate text-ink-soft">{artist}</p>
      </div>
      {children}
    </motion.article>
  )
}
