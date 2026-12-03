import { useState } from 'react'
import { Link } from 'react-router'
import { RecommendationNote } from '../components/social/RecommendationNote'
import { Cover, Empty, ErrorMessage, ErrorState, formatDate, Loading, PageHeader, SuccessMessage } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Recommendation } from '../lib/types'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

const TILTS = [-1.5, 1, -0.5, 1.5, -1, 0.5]

/** '2026-11-23' -> '23/11' */
const shortDate = (week: string) => week.split('-').reverse().slice(0, 2).join('/')

/** Uma recomendação antiga, compacta: capa pequena, disco, bilhete e quem recomendou. */
function PastRecommendation({ rec, mine }: { rec: Recommendation; mine: boolean }) {
  return (
    <li className={`card flex gap-3 p-3 ${mine ? 'bg-mostarda-300/25' : ''}`}>
      <Link to={`/album/${rec.deezer_album_id}`} className="w-16 shrink-0" tabIndex={-1} aria-hidden>
        <Cover src={rec.cover_url} alt="" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-body-lg font-semibold text-ink-strong">
          <Link to={`/album/${rec.deezer_album_id}`} className="hover:underline">
            {rec.title}
          </Link>
        </p>
        <p className="t-label truncate text-ink-soft">{rec.artist}</p>
        {rec.note && <p className="t-script mt-1 text-[19px] leading-tight text-laranja-700">“{rec.note}”</p>}
        <p className="mt-1 text-body-sm text-ink-soft">
          {mine ? (
            <span className="font-semibold text-ink-strong">Sua recomendação</span>
          ) : (
            <>
              —{' '}
              <Link to={`/perfil/${rec.user_id}`} className="font-semibold text-ink-strong hover:underline">
                {rec.user?.name ?? 'alguém'}
              </Link>
            </>
          )}
        </p>
      </div>
    </li>
  )
}

/** Recomendação da semana: a minha (escolhida da estante) e as dos amigos. */
export default function Recommendations() {
  const { user } = useAuth()
  const [selected, setSelected] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const mine = useApi(() => socialApi.myCurrentRecommendation(), [])
  const friends = useApi(() => socialApi.friendsRecommendations(), [])
  const history = useApi(() => socialApi.recommendationsHistory(8), [])
  const shelf = useApi(() => estanteApi.discs({ per_page: 100, sort: 'title' }), [])

  const current = mine.data?.data

  /** Retira a minha recomendação desta semana (DELETE /recommendations/me/current). */
  async function remove() {
    if (!window.confirm('Retirar sua recomendação desta semana?')) return
    setError(null)
    setMessage(null)
    setSaving(true)
    try {
      await socialApi.removeMyCurrentRecommendation()
      setMessage('Recomendação retirada.')
      mine.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function save() {
    if (!selected) return
    setError(null)
    setMessage(null)
    setSaving(true)
    try {
      await socialApi.recommend({ deezer_album_id: Number(selected), note: note || undefined })
      setNote('')
      setSelected('')
      setMessage(current ? 'Recomendação trocada.' : 'Recomendação salva.')
      mine.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        kicker={mine.data ? `Semana de ${formatDate(`${mine.data.week_start}T12:00:00`)}` : 'Toda segunda, um disco novo'}
        title="Recomendação da semana"
        subtitle="Um disco por semana, para quem segue você."
      />

      <section aria-labelledby="minha" className="window mb-12 grid grid-cols-[minmax(0,1fr)] gap-8 p-6 md:grid-cols-[220px_minmax(0,1fr)] md:p-8">
        <div>
          {mine.loading && <Loading />}
          {current ? (
            <RecommendationNote rec={current} showAuthor={false} tilt={-1} />
          ) : (
            !mine.loading && (
              <div className="flex aspect-square items-center justify-center rounded-sm border-2 border-dashed border-line-strong p-4 text-center text-ink-soft">
                Nada recomendado ainda esta semana.
              </div>
            )
          )}
        </div>

        <div className="flex flex-col gap-4">
          <h2 id="minha" className="t-display text-h2">
            {current ? 'Trocar a minha recomendação' : 'Minha recomendação'}
          </h2>
          <div className="field">
            <label className="field-label" htmlFor="rec-disco">
              Disco da sua estante
            </label>
            <select
              id="rec-disco"
              className="input"
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value)
                setMessage(null)
              }}
            >
              <option value="">Escolha um disco da sua estante…</option>
              {shelf.data?.data.map((d) => (
                <option key={d.id} value={d.deezer_album_id}>
                  {d.title} — {d.artist}
                </option>
              ))}
            </select>
            {shelf.data?.data.length === 0 && (
              <p className="field-hint">
                Sua estante está vazia. <Link to="/buscar" className="underline">Busque um disco</Link> primeiro.
              </p>
            )}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rec-nota">
              Bilhete
            </label>
            <input
              id="rec-nota"
              className="input"
              placeholder="Por quê? (opcional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn btn-accent" onClick={save} disabled={!selected || saving}>
              {current ? 'Trocar' : 'Recomendar'}
            </button>
            {current && (
              <button type="button" className="btn btn-ghost" onClick={remove} disabled={saving}>
                Retirar
              </button>
            )}
            <SuccessMessage message={message} />
          </div>
          <ErrorMessage message={error} />
          {mine.error && <ErrorState message={mine.error} onRetry={mine.reload} />}
        </div>
      </section>

      <section aria-labelledby="dos-amigos">
        <h2 id="dos-amigos" className="t-display mb-6 text-h2">
          O que seus amigos recomendam
        </h2>
        {friends.loading && <Loading />}
        {friends.error && <ErrorState message={friends.error} onRetry={friends.reload} />}
        {friends.data?.data.length === 0 && (
          <Empty
            action={
              <Link to="/amigos" className="btn btn-primary">
                Encontrar amigos
              </Link>
            }
          >
            Nenhum amigo recomendou nada esta semana.
          </Empty>
        )}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {friends.data?.data.map((r, i) => (
            <RecommendationNote key={r.id} rec={r} tilt={TILTS[i % TILTS.length]} />
          ))}
        </div>
      </section>

      <section aria-labelledby="anteriores" className="mt-16">
        <h2 id="anteriores" className="t-display mb-2 text-h2">
          Semanas anteriores
        </h2>
        <p className="mb-6 text-ink-soft">As suas recomendações e as de quem você segue nas últimas 8 semanas.</p>
        {history.loading && <Loading />}
        {history.error && <ErrorState message={history.error} onRetry={history.reload} />}
        {history.data?.data.length === 0 && (
          <p className="rounded-md border-2 border-dashed border-line-strong px-4 py-6 text-center text-ink-soft">
            Ainda não há recomendações de semanas passadas.
          </p>
        )}
        <ol className="flex flex-col gap-8">
          {history.data?.data.map((week) => (
            <li key={week.week_start} className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-6">
              <h3 className="t-label pt-1 text-accent md:border-r-2 md:border-dotted md:border-line-strong">
                Semana de {shortDate(week.week_start)}
              </h3>
              <ul aria-label={`Recomendações da semana de ${shortDate(week.week_start)}`} className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {week.recommendations.map((r) => (
                  <PastRecommendation key={r.id} rec={r} mine={r.user_id === user?.id} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
