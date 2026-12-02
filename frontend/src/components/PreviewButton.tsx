import { usePlayer, type PlayerTrack } from '../lib/player'

/** Toca/pausa a prévia de 30s de uma faixa (player único do app). */
export function PreviewButton({ track }: { track: PlayerTrack | null }) {
  const player = usePlayer()

  if (!track) return <span className="t-label w-24 text-right text-cafe-300">sem prévia</span>

  const playing = player.isPlaying(track.id)

  return (
    <button
      type="button"
      onClick={() => player.toggle(track)}
      aria-pressed={playing}
      aria-label={`${playing ? 'pausar' : 'ouvir'} ${track.title}`}
      className={`btn btn-sm min-w-24 ${playing ? 'btn-accent' : 'btn-ghost'}`}
    >
      {playing ? (
        <>
          <span className="eq" aria-hidden>
            <i /><i /><i /><i />
          </span>
          pausar
        </>
      ) : (
        <>▶ ouvir</>
      )}
    </button>
  )
}
