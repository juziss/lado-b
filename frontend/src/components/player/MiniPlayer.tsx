import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router'
import { usePlayer } from '../../lib/player'
import { Vinyl } from '../vinyl/Vinyl'

/**
 * Mini player enquanto há uma prévia carregada. Fica no fim do <main>, com
 * position: sticky no rodapé da janela: acompanha a rolagem, mas ocupa o próprio
 * espaço no fluxo, então no fim da página nada fica escondido atrás dele.
 */
export function MiniPlayer() {
  const { track, playing, progress, pause, resume, close } = usePlayer()

  return (
    <AnimatePresence>
      {track && (
        <motion.aside
          aria-label="Prévia tocando"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="window sticky bottom-4 z-30 mt-10 ml-auto flex w-full items-center gap-4 p-3 md:w-[26rem]"
        >
          <Link to={`/album/${track.albumId}`} className="shrink-0" aria-label={`Abrir ${track.albumTitle}`}>
            <Vinyl size={56} cover={track.cover} spinning={playing} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink-strong">{track.title}</p>
            <p className="t-label truncate text-ink-soft">{track.artist ?? track.albumTitle}</p>
            <div
              role="progressbar"
              aria-label="Progresso da prévia"
              aria-valuemin={0}
              aria-valuemax={30}
              aria-valuenow={Math.round(progress * 30)}
              className="mt-2 h-1.5 overflow-hidden rounded-pill bg-creme-200"
            >
              <div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-primary"
            onClick={playing ? pause : resume}
            aria-label={playing ? 'Pausar prévia' : 'Continuar prévia'}
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <button type="button" className="btn btn-icon btn-ghost border-0" onClick={close} aria-label="Fechar player">
            ✕
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
