import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { errorMessage } from '../lib/api'
import { AlbumCard } from '../components/AlbumCard'
import { Empty, ErrorMessage, Loading, PageHeader, Rating } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Perfil: /perfil (eu) ou /perfil/:userId (outra pessoa). */
export default function Profile() {
  const { user: me, logout } = useAuth()
  const paramId = Number(useParams().userId) || null
  const userId = paramId ?? me!.id
  const isMe = userId === me?.id

  const profile = useApi(() => estanteApi.user(userId), [userId])
  const status = useApi(() => socialApi.followStatus(userId), [userId])
  const discs = useApi(() => estanteApi.userDiscs(userId), [userId])
  const recs = useApi(() => socialApi.userRecommendations(userId), [userId])

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggleFollow() {
    if (!status.data) return
    setBusy(true)
    setError(null)
    try {
      if (status.data.i_follow) await socialApi.unfollow(userId)
      else await socialApi.follow(userId)
      status.setData(await socialApi.followStatus(userId))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (profile.loading) return <Loading />
  if (profile.error) return <ErrorMessage message={profile.error} />

  const p = profile.data!

  return (
    <>
      <PageHeader
        title={p.name}
        subtitle={[
          `${p.discs_count ?? 0} discos`,
          `${p.opinions_count ?? 0} opiniões`,
          status.data && `${status.data.followers} seguidores`,
          status.data && `segue ${status.data.following}`,
          status.data?.follows_me && 'segue você',
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          isMe ? (
            <button className="btn btn-ghost" onClick={logout}>Sair</button>
          ) : (
            <div className="flex gap-2">
              <Link to={`/compatibilidade?com=${userId}`} className="btn btn-ghost">Compatibilidade</Link>
              {status.data && (
                <button
                  className={`btn ${status.data.i_follow ? 'btn-ghost' : 'btn-primary'}`}
                  onClick={toggleFollow}
                  disabled={busy}
                >
                  {status.data.i_follow ? 'Seguindo' : 'Seguir'}
                </button>
              )}
            </div>
          )
        }
      />

      {isMe && me?.email && <p className="-mt-4 mb-6 text-sm text-muted">{me.email}</p>}
      <ErrorMessage message={error} />

      <h2 className="mb-3 text-lg font-semibold">Recomendações recentes</h2>
      {recs.data?.length === 0 && <p className="mb-6 text-sm text-muted">Nenhuma recomendação ainda.</p>}
      <ul className="mb-8 flex flex-col gap-1 text-sm">
        {recs.data?.slice(0, 5).map((r) => (
          <li key={r.id}>
            <span className="text-muted">{r.week_start.split('-').reverse().join('/')}:</span>{' '}
            <Link to={`/album/${r.deezer_album_id}`} className="hover:underline">{r.title}</Link>{' '}
            <span className="text-muted">— {r.artist}</span>
          </li>
        ))}
      </ul>

      <h2 className="mb-3 text-lg font-semibold">Estante</h2>
      {discs.loading && <Loading />}
      {discs.data?.data.length === 0 && <Empty>Estante vazia.</Empty>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {discs.data?.data.map((d) => (
          <AlbumCard key={d.id} deezerId={d.deezer_album_id} title={d.title} artist={d.artist} cover={d.cover_url}>
            <div className="flex items-center justify-between">
              <Rating value={d.rating} />
              {d.favorite && <span className="text-accent">♥</span>}
            </div>
          </AlbumCard>
        ))}
      </div>
    </>
  )
}
