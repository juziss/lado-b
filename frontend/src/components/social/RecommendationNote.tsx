import { Link } from 'react-router'
import type { Recommendation } from '../../lib/types'
import { Cover } from '../ui'
import { Vinyl } from '../vinyl/Vinyl'

/** Recomendação como um bilhete preso ao disco: capa, vinil saindo e o "por quê" em letra cursiva. */
export function RecommendationNote({ rec, showAuthor = true, tilt = 0 }: { rec: Recommendation; showAuthor?: boolean; tilt?: number }) {
  return (
    <article className="flex flex-col gap-4">
      <Link to={`/album/${rec.deezer_album_id}`} className="relative block pr-[18%]" tabIndex={-1} aria-hidden>
        <div aria-hidden className="absolute inset-y-[6%] right-0 w-[80%]">
          <Vinyl size={300} cover={rec.cover_url} className="w-full!" />
        </div>
        <Cover src={rec.cover_url} alt={`Capa de ${rec.title}`} className="relative" />
      </Link>

      <div className="paper-light relative rounded-xs border-2 border-cafe-700 px-4 py-3 shadow-print-sm" style={{ rotate: `${tilt}deg` }}>
        <h3 className="font-display text-h3 font-semibold text-ink-strong">
          <Link to={`/album/${rec.deezer_album_id}`} className="hover:underline">
            {rec.title}
          </Link>
        </h3>
        <p className="t-label text-ink-soft">{rec.artist}</p>
        {rec.note && <p className="t-script mt-2 text-[24px] leading-tight text-laranja-700">“{rec.note}”</p>}
        {showAuthor && rec.user && (
          <p className="mt-2 text-body-sm text-ink-soft">
            — <Link to={`/perfil/${rec.user_id}`} className="font-semibold text-ink-strong hover:underline">{rec.user.name}</Link>
          </p>
        )}
      </div>
    </article>
  )
}
