import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { OpinionItem } from '../components/OpinionItem'
import { PreviewButton } from '../components/PreviewButton'
import { Cover, Empty, ErrorMessage, formatDuration, Loading, Rating } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Detalhe de um álbum do Deezer: faixas com prévia, minha nota, opiniões e recomendação. */
export default function AlbumDetail() {
  const id = Number(useParams().id)
  const { user } = useAuth()
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState('')

  const album = useApi(() => estanteApi.album(id), [id])
  const myDisc = useApi(() => estanteApi.discs({ deezer_album_id: id }).then((r) => r.data[0] ?? null), [id])
  const opinions = useApi(() => estanteApi.opinions({ deezer_album_id: id }), [id])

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
  if (album.error || !album.data) return <ErrorMessage message={album.error ?? 'Álbum não encontrado.'} />

  const a = album.data
  const disc = myDisc.data

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <section className="flex flex-col gap-4">
        <Cover src={a.cover_big} alt={`Capa de ${a.title}`} />
        <div>
          <h1 className="font-display text-2xl font-bold">{a.title}</h1>
          <p className="text-muted">{a.artist}</p>
          <p className="mt-1 text-sm text-muted">
            {[a.genres.join(', '), a.release_date?.slice(0, 4), a.label].filter(Boolean).join(' · ')}
          </p>
        </div>

        {disc ? (
          <div className="card flex items-center justify-between">
            <span className="text-sm text-muted">Sua nota</span>
            <Rating value={disc.rating} onChange={rate} />
          </div>
        ) : (
          <button className="btn btn-primary" onClick={addToShelf} disabled={myDisc.loading}>
            + Adicionar à estante
          </button>
        )}
        <button className="btn btn-ghost" onClick={recommend}>
          Recomendar nesta semana
        </button>

        {message && <p className="text-sm text-success">{message}</p>}
        <ErrorMessage message={error} />
      </section>

      <section className="flex flex-col gap-8">
        <div>
          <h2 className="mb-3 text-lg font-semibold">Faixas</h2>
          <ol className="card divide-y divide-border p-0">
            {a.tracks.map((t, i) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className="w-6 text-right text-muted">{t.track_position ?? i + 1}</span>
                <span className="flex-1 truncate">{t.title}</span>
                <span className="text-muted">{formatDuration(t.duration)}</span>
                <PreviewButton url={t.preview} />
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold">Opiniões</h2>

          {disc ? (
            <form onSubmit={sendOpinion} className="mb-4 flex flex-col gap-2">
              <textarea
                aria-label="Nova opinião"
                className="input min-h-24"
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
            <p className="mb-4 text-sm text-muted">Adicione o disco à estante para escrever uma opinião.</p>
          )}

          {opinions.loading && <Loading />}
          {opinions.data?.data.length === 0 && <Empty>Ninguém opinou sobre esse disco ainda.</Empty>}
          <ul className="flex flex-col gap-3">
            {opinions.data?.data.map((o) => (
              <OpinionItem
                key={o.id}
                opinion={o}
                meId={user?.id}
                onChanged={(updated) =>
                  opinions.setData({
                    ...opinions.data!,
                    data: opinions.data!.data.map((x) => (x.id === updated.id ? updated : x)),
                  })
                }
                onDeleted={(id) =>
                  opinions.setData({ ...opinions.data!, data: opinions.data!.data.filter((x) => x.id !== id) })
                }
              />
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
