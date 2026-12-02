import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../../lib/api'
import type { Opinion } from '../../lib/types'
import { estanteApi } from '../../services/estante'
import { Cover, ErrorMessage, formatDate } from '../ui'

interface Props {
  opinion: Opinion
  /** id do usuário logado: o dono pode editar e apagar */
  meId: number | undefined
  /** mostra a capa e o nome do disco (feed) */
  showAlbum?: boolean
  onChanged?: (updated: Opinion) => void
  onDeleted?: (id: number) => void
}

/** Opinião sobre um disco, como um recorte de papel. Editável pelo dono. */
export function OpinionCard({ opinion, meId, showAlbum = false, onChanged, onDeleted }: Props) {
  const isMine = opinion.user_id === meId && Boolean(onChanged && onDeleted)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(opinion.text)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onChanged?.(await estanteApi.updateOpinion(opinion.id, text))
      setEditing(false)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm('Apagar esta opinião?')) return
    setBusy(true)
    setError(null)
    try {
      await estanteApi.removeOpinion(opinion.id)
      onDeleted?.(opinion.id)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const author = (
    <Link
      to={opinion.user_id === meId ? '/perfil' : `/perfil/${opinion.user_id}`}
      className="font-semibold text-ink-strong underline-offset-4 hover:underline"
    >
      {opinion.user?.name}
    </Link>
  )

  return (
    <li data-testid="opinion" className="card flex gap-4 p-5">
      {showAlbum && opinion.disc && (
        <Link to={`/album/${opinion.disc.deezer_album_id}`} className="w-20 shrink-0" aria-label={`Abrir ${opinion.disc.title}`}>
          <Cover src={opinion.disc.cover_url} alt="" />
        </Link>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-body-sm text-ink-soft">
            {author}
            {showAlbum && opinion.disc && (
              <>
                {' '}sobre <span className="font-display font-semibold text-ink">{opinion.disc.title}</span>
              </>
            )}
            <span className="t-label ml-2 text-cafe-500">{formatDate(opinion.created_at)}</span>
          </p>
          {isMine && !editing && (
            <div className="flex gap-1">
              <button type="button" className="btn btn-sm btn-ghost border-0" onClick={() => setEditing(true)} disabled={busy}>
                Editar
              </button>
              <button type="button" className="btn btn-sm btn-ghost border-0 text-danger" onClick={remove} disabled={busy}>
                Apagar
              </button>
            </div>
          )}
        </div>

        {editing ? (
          <form onSubmit={save} className="mt-3 flex flex-col gap-2">
            <label className="sr-only" htmlFor={`opinion-${opinion.id}`}>
              Editar opinião
            </label>
            <textarea
              id={`opinion-${opinion.id}`}
              className="input h-auto min-h-28 py-3"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              minLength={2}
              maxLength={2000}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  setText(opinion.text)
                  setEditing(false)
                }}
              >
                Cancelar
              </button>
              <button className="btn btn-sm btn-primary" disabled={busy}>
                Salvar
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-2 font-display text-body-lg whitespace-pre-line text-ink-strong italic">“{opinion.text}”</p>
        )}
        <div className="mt-2">
          <ErrorMessage message={error} />
        </div>
      </div>
    </li>
  )
}
