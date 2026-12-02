import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Cover, Empty, ErrorMessage, formatDate, Loading, PageHeader } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Achar pessoas, seguir/deixar de seguir e ver o feed de opiniões de quem eu sigo. */
export default function Friends() {
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [error, setError] = useState<string | null>(null)

  const following = useApi(() => socialApi.following(), [])
  const people = useApi(() => estanteApi.users(term || undefined), [term])
  const feed = useApi(() => socialApi.feed(), [])

  const followingIds = new Set(following.data?.map((f) => f.user_id))
  // id da pessoa cujo seguir/deixar de seguir está em andamento
  const [busyId, setBusyId] = useState<number | null>(null)

  async function toggle(userId: number) {
    setError(null)
    setBusyId(userId)
    try {
      if (followingIds.has(userId)) await socialApi.unfollow(userId)
      else await socialApi.follow(userId)
      following.setData(await socialApi.following())
      feed.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  function onSearch(e: FormEvent) {
    e.preventDefault()
    setTerm(search.trim())
  }

  return (
    <>
      <PageHeader title="Amigos" subtitle={`Você segue ${following.data?.length ?? 0} pessoas.`} />
      <ErrorMessage message={error} />

      <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
        <section aria-labelledby="pessoas">
          <h2 id="pessoas" className="mb-3 text-lg font-semibold">Pessoas</h2>
          <form onSubmit={onSearch} className="mb-3 flex gap-2">
            <input className="input" placeholder="Buscar por nome…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="btn btn-ghost">Buscar</button>
          </form>
          {people.loading && <Loading />}
          <ul className="flex flex-col gap-2">
            {people.data?.data.map((p) => (
              <li key={p.id} className="card flex items-center justify-between py-3">
                <Link to={`/perfil/${p.id}`} className="hover:underline">
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-xs text-muted">{p.discs_count} discos</span>
                </Link>
                {/* Só mostra o botão quando já sabemos se segue ou não */}
                {following.data && (
                  <button
                    className={`btn ${followingIds.has(p.id) ? 'btn-ghost' : 'btn-primary'}`}
                    onClick={() => toggle(p.id)}
                    disabled={busyId === p.id}
                  >
                    {followingIds.has(p.id) ? 'Seguindo' : 'Seguir'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="feed">
          <h2 id="feed" className="mb-3 text-lg font-semibold">Feed de opiniões</h2>
          <ErrorMessage message={feed.error} />
          {feed.loading && <Loading />}
          {feed.data?.data.length === 0 && <Empty>Siga alguém para ver as opiniões aqui.</Empty>}
          <ul className="flex flex-col gap-3">
            {feed.data?.data.map((o) => (
              <li key={o.id} className="card flex gap-4">
                <Link to={`/album/${o.disc?.deezer_album_id}`} className="w-16 shrink-0">
                  <Cover src={o.disc?.cover_url} alt={o.disc?.title ?? ''} />
                </Link>
                <div className="min-w-0">
                  <p className="text-sm text-muted">
                    <Link to={`/perfil/${o.user_id}`} className="font-semibold text-text hover:underline">
                      {o.user?.name}
                    </Link>{' '}
                    sobre <span className="text-text">{o.disc?.title}</span> · {formatDate(o.created_at)}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{o.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
