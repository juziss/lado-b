import { useState } from 'react'
import { Link } from 'react-router'
import { AlbumCard } from '../components/AlbumCard'
import { Empty, ErrorMessage, formatDate, Loading, PageHeader } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Recomendação da semana: a minha (escolhida da estante) e a dos amigos. */
export default function Recommendations() {
  const [selected, setSelected] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const mine = useApi(() => socialApi.myCurrentRecommendation(), [])
  const friends = useApi(() => socialApi.friendsRecommendations(), [])
  const shelf = useApi(() => estanteApi.discs({ per_page: 100, sort: 'title' }), [])

  async function save() {
    if (!selected) return
    setError(null)
    try {
      await socialApi.recommend({ deezer_album_id: Number(selected), note: note || undefined })
      setNote('')
      mine.reload()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const current = mine.data?.data

  return (
    <>
      <PageHeader
        title="Recomendações da semana"
        subtitle={mine.data ? `Semana de ${formatDate(`${mine.data.week_start}T12:00:00`)}` : undefined}
      />
      <ErrorMessage message={error ?? mine.error} />

      <section className="card mb-8">
        <h2 className="mb-3 font-semibold">Minha recomendação</h2>
        {current ? (
          <p className="mb-4">
            <Link to={`/album/${current.deezer_album_id}`} className="font-semibold text-accent hover:underline">
              {current.title}
            </Link>{' '}
            <span className="text-muted">— {current.artist}</span>
            {current.note && <span className="block text-sm text-muted">“{current.note}”</span>}
          </p>
        ) : (
          <p className="mb-4 text-muted">Você ainda não recomendou nada esta semana.</p>
        )}

        <div className="flex flex-wrap gap-2">
          <select className="input w-auto flex-1" value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">Escolha um disco da sua estante…</option>
            {shelf.data?.data.map((d) => (
              <option key={d.id} value={d.deezer_album_id}>
                {d.title} — {d.artist}
              </option>
            ))}
          </select>
          <input className="input flex-1" placeholder="Por quê? (opcional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          <button className="btn btn-primary" onClick={save} disabled={!selected}>
            {current ? 'Trocar' : 'Recomendar'}
          </button>
        </div>
      </section>

      <h2 className="mb-3 text-lg font-semibold">O que seus amigos recomendam</h2>
      <ErrorMessage message={friends.error} />
      {friends.loading && <Loading />}
      {friends.data?.data.length === 0 && <Empty>Nenhum amigo recomendou nada esta semana.</Empty>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {friends.data?.data.map((r) => (
          <AlbumCard key={r.id} deezerId={r.deezer_album_id} title={r.title} artist={r.artist} cover={r.cover_url}>
            <p className="text-xs text-muted">
              por <Link to={`/perfil/${r.user_id}`} className="text-text hover:underline">{r.user?.name}</Link>
              {r.note && <span className="mt-1 block">“{r.note}”</span>}
            </p>
          </AlbumCard>
        ))}
      </div>
    </>
  )
}
