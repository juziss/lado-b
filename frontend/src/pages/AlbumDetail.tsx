import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { PreviewButton } from '../components/PreviewButton'
import { OpinionCard } from '../components/social/OpinionCard'
import { Cover, Empty, ErrorMessage, ErrorState, formatDuration, Loading, Rating, SuccessMessage } from '../components/ui'
import { Tonearm } from '../components/vinyl/Tonearm'
import { Vinyl } from '../components/vinyl/Vinyl'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useDominantColor } from '../lib/color'
import { usePlayer, type PlayerTrack } from '../lib/player'
import type { DeezerAlbum, Track } from '../lib/types'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

const toPlayerTrack = (t: Track, a: DeezerAlbum): PlayerTrack | null =>
  t.preview
    ? { id: t.id, title: t.title, artist: t.artist ?? a.artist, preview: t.preview, albumId: a.id, albumTitle: a.title, cover: a.cover_big }
    : null

/** Detalhe de um álbum do Deezer: vinil, faixas com prévia, nota, favorito, opiniões e recomendação. */
export default function AlbumDetail() {
  const id = Number(useParams().id)
  const { user } = useAuth()
  const player = usePlayer()
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState('')

  const album = useApi(() => estanteApi.album(id), [id])
  const myDisc = useApi(() => estanteApi.discs({ deezer_album_id: id }).then((r) => r.data[0] ?? null), [id])
  const opinions = useApi(() => estanteApi.opinions({ deezer_album_id: id }), [id])
  const color = useDominantColor(album.data?.cover_big)

  async function run(action: () => Promise<unknown>, success: string) {
    setError(null)
    setMessage(null)
    try {
      await action()
      setMessage(success)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const addToShelf = () =>
    run(async () => myDisc.setData(await estanteApi.addDisc({ deezer_album_id: id })), 'Adicionado à estante.')
  const rate = (rating: number | null) =>
    run(async () => myDisc.setData(await estanteApi.updateDisc(myDisc.data!.id, { rating })), 'Nota salva.')
  const toggleFavorite = () =>
    run(
      async () => myDisc.setData(await estanteApi.updateDisc(myDisc.data!.id, { favorite: !myDisc.data!.favorite })),
      myDisc.data!.favorite ? 'Removido dos favoritos.' : 'Favoritado.',
    )
  const recommend = () =>
    run(() => socialApi.recommend({ deezer_album_id: id }), 'Definido como sua recomendação da semana.')

  async function sendOpinion(e: FormEvent) {
    e.preventDefault()
    await run(async () => {
      await estanteApi.addOpinion({ disc_id: myDisc.data!.id, text })
      setText('')
      opinions.reload()
    }, 'Opinião publicada.')
  }

  if (album.loading) return <Loading />
  if (album.error || !album.data) return <ErrorState message={album.error ?? 'Álbum não encontrado.'} onRetry={album.reload} />

  const a = album.data
  const disc = myDisc.data
  const playingHere = player.playing && player.track?.albumId === a.id

  return (
    <>
      {/* faixa colorida com a cor dominante da capa (texto creme com contraste 4,5:1) */}
      <section
        className="-mx-4 mb-10 grid items-center gap-10 border-y-2 border-cafe-900 px-6 py-10 text-creme-50 md:mx-0 md:rounded-lg md:border-2 md:px-10 lg:grid-cols-[minmax(0,420px)_1fr]"
        style={{ backgroundColor: color }}
      >
        <div className="relative mx-auto w-full max-w-[420px] pr-[22%]">
          <div className="absolute inset-y-[5%] right-0 w-[78%]">
            <Vinyl size={400} cover={a.cover_big} spinning={playingHere} interactiveSheen className="w-full!" />
          </div>
          <Cover src={a.cover_big} alt={`Capa de ${a.title}`} className="relative" />
          <Tonearm down={playingHere} size={190} className="absolute -top-6 -right-6" />
        </div>

        <div className="min-w-0">
          <p className="t-label text-creme-200">
            {[a.genres.join(' · '), a.release_date?.slice(0, 4), a.label].filter(Boolean).join(' · ')}
          </p>
          <h1 className="t-display mt-3 text-display-lg text-creme-50 md:text-display-xl">{a.title}</h1>
          <p className="t-display-i mt-2 text-h2 text-creme-100">{a.artist}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {disc ? (
              <>
                <div className="rounded-pill bg-creme-50 px-3 text-cafe-700">
                  <Rating value={disc.rating} onChange={rate} />
                </div>
                <button
                  type="button"
                  aria-pressed={disc.favorite}
                  onClick={toggleFavorite}
                  className={`btn border-creme-50 ${disc.favorite ? 'bg-creme-50 text-vinho-700' : 'text-creme-50 hover:bg-creme-50/10'}`}
                >
                  {disc.favorite ? '♥ Favorito' : '♡ Favoritar'}
                </button>
              </>
            ) : (
              <button className="btn btn-accent border-creme-50" onClick={addToShelf} disabled={myDisc.loading}>
                + Adicionar à estante
              </button>
            )}
            <button className="btn border-creme-50 text-creme-50 hover:bg-creme-50/10" onClick={recommend}>
              Recomendar nesta semana
            </button>
          </div>

          <div className="mt-4 [&_[role=status]]:text-creme-50 [&_[role=alert]]:bg-creme-50">
            <SuccessMessage message={message} />
            <ErrorMessage message={error} />
          </div>
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
        <section aria-labelledby="faixas">
          <h2 id="faixas" className="t-display mb-4 text-h2">
            Faixas
          </h2>
          <ol className="card divide-y-2 divide-dotted divide-line-strong p-0">
            {a.tracks.map((t, i) => {
              const pt = toPlayerTrack(t, a)
              const playing = pt ? player.isPlaying(pt.id) : false
              return (
                <li key={t.id} className={`flex items-center gap-3 px-4 py-2 ${playing ? 'bg-mostarda-300/40' : ''}`}>
                  <span className="t-label w-6 text-right text-cafe-500">{t.track_position ?? i + 1}</span>
                  <span className={`flex-1 truncate ${playing ? 'font-semibold text-ink-strong' : ''}`}>{t.title}</span>
                  <span className="t-label text-cafe-500">{formatDuration(t.duration)}</span>
                  <PreviewButton track={pt} />
                </li>
              )
            })}
          </ol>
        </section>

        <section aria-labelledby="opinioes">
          <h2 id="opinioes" className="t-display mb-4 text-h2">
            Opiniões
          </h2>

          {disc ? (
            <form onSubmit={sendOpinion} className="mb-6 flex flex-col gap-3">
              <textarea
                aria-label="Nova opinião"
                className="input h-auto min-h-28 py-3"
                placeholder="O que você achou desse disco?"
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
                minLength={2}
                maxLength={2000}
              />
              <button className="btn btn-primary self-end">Publicar</button>
            </form>
          ) : (
            <p className="field-hint mb-6">Adicione o disco à estante para escrever uma opinião.</p>
          )}

          {opinions.loading && <Loading />}
          {opinions.error && <ErrorState message={opinions.error} onRetry={opinions.reload} />}
          {opinions.data?.data.length === 0 && <Empty cover={a.cover_big ?? undefined}>Ninguém opinou sobre esse disco ainda.</Empty>}
          <ul className="flex flex-col gap-4">
            {opinions.data?.data.map((o) => (
              <OpinionCard
                key={o.id}
                opinion={o}
                meId={user?.id}
                onChanged={(updated) =>
                  opinions.setData({ ...opinions.data!, data: opinions.data!.data.map((x) => (x.id === updated.id ? updated : x)) })
                }
                onDeleted={(oid) =>
                  opinions.setData({ ...opinions.data!, data: opinions.data!.data.filter((x) => x.id !== oid) })
                }
              />
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
