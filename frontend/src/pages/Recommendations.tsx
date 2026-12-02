import { useState } from 'react'
import { Link } from 'react-router'
import { RecommendationNote } from '../components/social/RecommendationNote'
import { Empty, ErrorMessage, ErrorState, formatDate, Loading, PageHeader, SuccessMessage } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

const TILTS = [-1.5, 1, -0.5, 1.5, -1, 0.5]

/** Recomendação da semana: a minha (escolhida da estante) e as dos amigos. */
export default function Recommendations() {
  const [selected, setSelected] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const mine = useApi(() => socialApi.myCurrentRecommendation(), [])
  const friends = useApi(() => socialApi.friendsRecommendations(), [])
  const shelf = useApi(() => estanteApi.discs({ per_page: 100, sort: 'title' }), [])

  async function save() {
    if (!selected) return
    setError(null)
    setMessage(null)
    setSaving(true)
    try {
      await socialApi.recommend({ deezer_album_id: Number(selected), note: note || undefined })
      setNote('')
      setSelected('')
      setMessage('Recomendação salva.')
      mine.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const current = mine.data?.data

  return (
    <>
      <PageHeader
        kicker={mine.data ? `Semana de ${formatDate(`${mine.data.week_start}T12:00:00`)}` : 'Toda segunda, um disco novo'}
        title="Recomendação da semana"
        subtitle="Um disco por semana, para quem segue você."
      />

      <section aria-labelledby="minha" className="window mb-12 grid gap-8 p-6 md:grid-cols-[220px_1fr] md:p-8">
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
            <select id="rec-disco" className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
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
          <button className="btn btn-accent self-start" onClick={save} disabled={!selected || saving}>
            {current ? 'Trocar' : 'Recomendar'}
          </button>
          <SuccessMessage message={message} />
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
    </>
  )
}
