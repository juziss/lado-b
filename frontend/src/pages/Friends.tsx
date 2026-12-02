import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { OpinionCard } from '../components/social/OpinionCard'
import { Chip, Empty, ErrorMessage, ErrorState, Loading, PageHeader } from '../components/ui'
import { Vinyl } from '../components/vinyl/Vinyl'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Cores dos "selos" dos avatares, escolhidas pelo id da pessoa. */
const AVATAR = ['#C44C18', '#7A1F2B', '#4C5028', '#562915', '#5E1621', '#3A3D1E']

/** Achar pessoas, seguir/deixar de seguir e ver o feed de opiniões de quem eu sigo. */
export default function Friends() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [error, setError] = useState<string | null>(null)
  // id da pessoa cujo seguir/deixar de seguir está em andamento
  const [busyId, setBusyId] = useState<number | null>(null)

  const following = useApi(() => socialApi.following(), [])
  const people = useApi(() => estanteApi.users(term || undefined), [term])
  const feed = useApi(() => socialApi.feed(), [])

  const followingIds = new Set(following.data?.map((f) => f.user_id))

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

  const count = following.data?.length ?? 0

  return (
    <>
      <PageHeader
        kicker="Social"
        title="Amigos"
        subtitle={following.data ? `Você segue ${count} ${count === 1 ? 'pessoa' : 'pessoas'}.` : undefined}
      />
      <div className="mb-6">
        <ErrorMessage message={error} />
      </div>

      <div className="grid gap-12 lg:grid-cols-[22rem_1fr]">
        <section aria-labelledby="pessoas">
          <h2 id="pessoas" className="t-display mb-4 text-h2">
            Pessoas
          </h2>
          <form onSubmit={onSearch} role="search" className="mb-4 flex gap-2">
            <label htmlFor="busca-pessoas" className="sr-only">
              Buscar por nome
            </label>
            <input
              id="busca-pessoas"
              className="input min-w-0 flex-1"
              placeholder="Buscar por nome…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn btn-primary">Buscar</button>
          </form>

          {people.loading && <Loading />}
          {people.error && <ErrorState message={people.error} onRetry={people.reload} />}
          <ul className="flex flex-col gap-3">
            {people.data?.data.map((p) => (
              <li key={p.id} className="card flex items-center gap-3 px-4 py-3">
                <span
                  aria-hidden
                  className="flex size-11 shrink-0 items-center justify-center rounded-full font-display text-h3 text-creme-50 shadow-print-sm"
                  style={{ backgroundColor: AVATAR[p.id % AVATAR.length] }}
                >
                  {p.name.charAt(0)}
                </span>
                <Link to={`/perfil/${p.id}`} className="min-w-0 flex-1 hover:underline">
                  <span className="block truncate font-semibold text-ink-strong">{p.name}</span>
                  <span className="t-label block text-ink-soft">{p.discs_count} discos</span>
                </Link>
                {/* só mostra o botão quando já sabemos se segue ou não */}
                {following.data && (
                  <Chip on={followingIds.has(p.id)} onClick={() => toggle(p.id)} disabled={busyId === p.id}>
                    {followingIds.has(p.id) ? 'Seguindo' : 'Seguir'}
                  </Chip>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="feed">
          <h2 id="feed" className="t-display mb-4 text-h2">
            Feed de opiniões
          </h2>
          {feed.loading && <Loading />}
          {feed.error && <ErrorState message={feed.error} onRetry={feed.reload} />}
          {feed.data?.data.length === 0 && <Empty>Siga alguém para ver as opiniões aqui.</Empty>}
          <ul className="flex flex-col gap-4">
            {feed.data?.data.map((o) => (
              <OpinionCard key={o.id} opinion={o} meId={user?.id} showAlbum />
            ))}
          </ul>
          {feed.data && feed.data.data.length > 0 && (
            <div aria-hidden className="mt-10 flex justify-center opacity-70">
              <Vinyl size={80} material="splatter" texture="/textures/splatter-olive.jpg" />
            </div>
          )}
        </section>
      </div>
    </>
  )
}
