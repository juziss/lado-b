import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { AlbumCard } from '../components/AlbumCard'
import { Avatar, Chip, Empty, ErrorMessage, ErrorState, Loading, Rating } from '../components/ui'
import { Vinyl } from '../components/vinyl/Vinyl'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Perfil: /perfil (eu) ou /perfil/:userId (outra pessoa). */
export default function Profile() {
  const { user: me, refresh } = useAuth()
  const paramId = Number(useParams().userId) || null
  const userId = paramId ?? me!.id
  const isMe = userId === me?.id

  const profile = useApi(() => estanteApi.user(userId), [userId])
  const status = useApi(() => socialApi.followStatus(userId), [userId])
  const discs = useApi(() => estanteApi.userDiscs(userId), [userId])
  const recs = useApi(() => socialApi.userRecommendations(userId), [userId])

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  /** Envia a foto para o ms-estante, que guarda no Supabase Storage. */
  async function changeAvatar(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const updated = await estanteApi.uploadAvatar(file)
      profile.setData({ ...profile.data!, ...updated })
      await refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function removeAvatar() {
    setUploading(true)
    setError(null)
    try {
      const updated = await estanteApi.removeAvatar()
      profile.setData({ ...profile.data!, ...updated })
      await refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setUploading(false)
    }
  }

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
  if (profile.error || !profile.data) return <ErrorState message={profile.error} onRetry={profile.reload} />

  const p = profile.data
  const favorite = discs.data?.data.find((d) => d.favorite) ?? discs.data?.data[0]
  const stats = [
    [p.discs_count ?? 0, 'discos'],
    [p.opinions_count ?? 0, 'opiniões'],
    [status.data?.followers, 'seguidores'],
    [status.data?.following, 'seguindo'],
  ] as const

  return (
    <>
      <header className="window mb-10 grid grid-cols-[minmax(0,1fr)] items-center gap-8 p-6 md:grid-cols-[auto_minmax(0,1fr)] md:p-8">
        <div className="mx-auto">
          <Vinyl size={170} material="splatter" texture="/textures/splatter-red.jpg" cover={favorite?.cover_url} label={favorite ? `Disco favorito: ${favorite.title}` : undefined} />
        </div>
        <div className="min-w-0">
          <p className="t-label text-accent">{isMe ? 'Seu perfil' : 'Perfil'}</p>
          <div className="mt-1 flex items-center gap-4">
            <Avatar src={p.avatar_url} name={p.name} size={64} />
            <h1 className="t-display min-w-0 text-display-lg">{p.name}</h1>
          </div>
          {isMe && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                id="avatar-input"
                onChange={(e) => void changeAvatar(e.target.files?.[0])}
              />
              <label htmlFor="avatar-input" className={`btn btn-sm btn-ghost ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
                {uploading ? 'Enviando…' : p.avatar_url ? 'Trocar foto' : 'Adicionar foto'}
              </label>
              {p.avatar_url && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => void removeAvatar()} disabled={uploading}>
                  Remover foto
                </button>
              )}
              <span className="field-hint">JPG, PNG ou WebP até 2 MB</span>
            </div>
          )}
          {isMe && me?.email && <p className="mt-1 text-ink-soft">{me.email}</p>}
          {status.data?.follows_me && <p className="t-label mt-2 text-oliva-700">segue você</p>}

          <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:flex-wrap">
            {stats.map(([n, label]) => (
              <div key={label}>
                <dt className="t-label text-ink-soft">{label}</dt>
                <dd className="font-display text-h2 font-semibold text-ink-strong">{n ?? '–'}</dd>
              </div>
            ))}
          </dl>

          {!isMe && (
            <div className="mt-6 flex flex-wrap gap-3">
              {status.data && (
                <Chip on={status.data.i_follow} onClick={toggleFollow} disabled={busy}>
                  {status.data.i_follow ? 'Seguindo' : 'Seguir'}
                </Chip>
              )}
              <Link to={`/compatibilidade?com=${userId}`} className="btn btn-sm btn-ghost">
                Ver compatibilidade
              </Link>
            </div>
          )}
          <div className="mt-3">
            <ErrorMessage message={error} />
          </div>
        </div>
      </header>

      <section aria-labelledby="recs" className="mb-12">
        <h2 id="recs" className="t-display mb-4 text-h2">
          Recomendações recentes
        </h2>
        {recs.data?.length === 0 && <p className="text-ink-soft">Nenhuma recomendação ainda.</p>}
        <ol className="flex flex-col gap-2">
          {recs.data?.slice(0, 5).map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 border-b-2 border-dotted border-line-strong pb-2">
              <span className="t-label text-cafe-500">{r.week_start.split('-').reverse().join('/')}</span>
              <Link to={`/album/${r.deezer_album_id}`} className="font-display text-h3 font-semibold text-ink-strong hover:underline">
                {r.title}
              </Link>
              <span className="text-ink-soft">{r.artist}</span>
              {r.note && <span className="t-script text-[20px] text-laranja-700">“{r.note}”</span>}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="estante-perfil">
        <h2 id="estante-perfil" className="t-display mb-4 text-h2">
          Estante
        </h2>
        {discs.loading && <Loading />}
        {discs.error && <ErrorState message={discs.error} onRetry={discs.reload} />}
        {discs.data?.data.length === 0 && <Empty>Estante vazia por enquanto.</Empty>}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {discs.data?.data.map((d) => (
            <AlbumCard key={d.id} deezerId={d.deezer_album_id} title={d.title} artist={d.artist} cover={d.cover_url}>
              <div className="flex items-center justify-between">
                <Rating value={d.rating} size="sm" />
                {d.favorite && (
                  <span className="text-vinho-700" aria-label="favorito">
                    ♥
                  </span>
                )}
              </div>
            </AlbumCard>
          ))}
        </div>
      </section>
    </>
  )
}
