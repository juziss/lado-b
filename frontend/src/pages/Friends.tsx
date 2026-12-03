import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { OpinionCard } from '../components/social/OpinionCard'
import { Chip, Empty, ErrorState, Loading, PageHeader } from '../components/ui'
import { Vinyl } from '../components/vinyl/Vinyl'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import type { FollowRow } from '../lib/types'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Cores dos "selos" dos avatares, escolhidas pelo id da pessoa. */
const AVATAR = ['#C44C18', '#7A1F2B', '#4C5028', '#562915', '#5E1621', '#3A3D1E']

type Tab = 'following' | 'followers'

/** Uma pessoa numa lista: selo com a inicial, nome (link para o perfil), detalhe e ação. */
function PersonRow({ id, name, detail, action }: { id: number; name: string; detail: ReactNode; action?: ReactNode }) {
  return (
    <li className="card flex items-center gap-3 px-4 py-3">
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-full font-display text-h3 text-creme-50 shadow-print-sm"
        style={{ backgroundColor: AVATAR[id % AVATAR.length] }}
      >
        {name.charAt(0)}
      </span>
      <Link to={`/perfil/${id}`} className="min-w-0 flex-1 hover:underline">
        <span className="block truncate font-semibold text-ink-strong">{name}</span>
        <span className="t-label block truncate text-ink-soft">{detail}</span>
      </Link>
      {action}
    </li>
  )
}

const since = (row: FollowRow) =>
  `desde ${new Date(row.since).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`

/** Quem eu sigo, quem me segue, achar pessoas e o feed de opiniões de quem eu sigo. */
export default function Friends() {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('following')
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  // id da pessoa cujo seguir/deixar de seguir está em andamento
  const [busyId, setBusyId] = useState<number | null>(null)

  const following = useApi(() => socialApi.following(), [])
  const followers = useApi(() => socialApi.followers(), [])
  const people = useApi(() => estanteApi.users(term || undefined), [term])
  const feed = useApi(() => socialApi.feed(), [])

  const followingIds = new Set(following.data?.map((f) => f.user_id))

  async function toggle(userId: number, name: string) {
    setBusyId(userId)
    const wasFollowing = followingIds.has(userId)
    try {
      if (wasFollowing) await socialApi.unfollow(userId)
      else await socialApi.follow(userId)
      following.setData(await socialApi.following())
      feed.reload()
      toast.success(wasFollowing ? `Você deixou de seguir ${name}.` : `Agora você segue ${name}.`)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  function onSearch(e: FormEvent) {
    e.preventDefault()
    setTerm(search.trim())
  }

  /** Botão seguir/seguindo; só aparece quando já sabemos quem eu sigo. */
  const followChip = (id: number, name: string, followLabel = 'Seguir') =>
    following.data && (
      <Chip on={followingIds.has(id)} onClick={() => toggle(id, name)} disabled={busyId === id}>
        {followingIds.has(id) ? 'Seguindo' : followLabel}
      </Chip>
    )

  const nFollowing = following.data?.length ?? 0
  const nFollowers = followers.data?.length ?? 0
  const current = tab === 'following' ? following : followers

  return (
    <>
      <PageHeader
        kicker="Social"
        title="Amigos"
        subtitle={
          following.data && followers.data
            ? `Você segue ${nFollowing} ${nFollowing === 1 ? 'pessoa' : 'pessoas'} e tem ${nFollowers} ${nFollowers === 1 ? 'seguidor' : 'seguidores'}.`
            : undefined
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-12">
          <section aria-labelledby="conexoes">
            <h2 id="conexoes" className="t-display mb-4 text-h2">
              Conexões
            </h2>
            <div role="group" aria-label="Mostrar" className="mb-4 flex flex-wrap gap-2">
              <Chip on={tab === 'following'} onClick={() => setTab('following')}>
                Quem eu sigo · {following.data ? nFollowing : '…'}
              </Chip>
              <Chip on={tab === 'followers'} onClick={() => setTab('followers')}>
                Quem me segue · {followers.data ? nFollowers : '…'}
              </Chip>
            </div>

            {current.loading && <Loading />}
            {current.error && <ErrorState message={current.error} onRetry={current.reload} />}
            {current.data?.length === 0 && (
              <p className="rounded-md border-2 border-dashed border-line-strong px-4 py-6 text-center text-ink-soft">
                {tab === 'following' ? 'Você ainda não segue ninguém.' : 'Ninguém segue você ainda.'}
              </p>
            )}
            <ul aria-label={tab === 'following' ? 'Quem eu sigo' : 'Quem me segue'} className="flex flex-col gap-3">
              {current.data?.map((row) => {
                const name = row.user?.name ?? `Usuário ${row.user_id}`
                return (
                  <PersonRow
                    key={row.user_id}
                    id={row.user_id}
                    name={name}
                    detail={since(row)}
                    action={followChip(row.user_id, name, tab === 'followers' ? 'Seguir de volta' : 'Seguir')}
                  />
                )
              })}
            </ul>
          </section>

          <section aria-labelledby="pessoas">
            <h2 id="pessoas" className="t-display mb-4 text-h2">
              Encontrar pessoas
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
            {people.data?.data.length === 0 && <p className="text-ink-soft">Ninguém encontrado com esse nome.</p>}
            <ul aria-label="Pessoas" className="flex flex-col gap-3">
              {people.data?.data.map((p) => (
                <PersonRow key={p.id} id={p.id} name={p.name} detail={`${p.discs_count} discos`} action={followChip(p.id, p.name)} />
              ))}
            </ul>
          </section>
        </div>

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
