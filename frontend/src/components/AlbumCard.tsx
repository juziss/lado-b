import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Cover } from './ui'

interface Props {
  deezerId: number
  title: string
  artist: string
  cover: string | null | undefined
  children?: ReactNode
}

/** Capa + título + artista, com link para o detalhe do álbum. */
export function AlbumCard({ deezerId, title, artist, cover, children }: Props) {
  return (
    <motion.article whileHover={{ y: -3 }} className="card flex flex-col gap-3 p-3">
      <Link to={`/album/${deezerId}`} className="block">
        <Cover src={cover} alt={`Capa de ${title}`} />
        <h3 className="mt-2 truncate font-semibold" title={title}>
          {title}
        </h3>
        <p className="truncate text-sm text-muted">{artist}</p>
      </Link>
      {children}
    </motion.article>
  )
}
