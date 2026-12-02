import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../lib/api'
import type { Opinion } from '../lib/types'
import { estanteApi } from '../services/estante'
import { ErrorMessage, formatDate } from './ui'

interface Props {
  opinion: Opinion
  /** id do usuário logado: o dono da opinião pode editar e apagar */
  meId: number | undefined
  onChanged: (updated: Opinion) => void
  onDeleted: (id: number) => void
}

/** Uma opinião, com edição e remoção quando é do usuário logado. */
export function OpinionItem({ opinion, meId, onChanged, onDeleted }: Props) {
  const isMine = opinion.user_id === meId
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(opinion.text)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onChanged(await estanteApi.updateOpinion(opinion.id, text))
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
      onDeleted(opinion.id)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card" data-testid="opinion">
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-muted">
          <Link
            to={isMine ? '/perfil' : `/perfil/${opinion.user_id}`}
            className="font-semibold text-text hover:underline"
          >
            {opinion.user?.name}
          </Link>{' '}
          · {formatDate(opinion.created_at)}
          {opinion.updated_at !== opinion.created_at && ' · editada'}
        </p>
        {isMine && !editing && (
          <div className="flex gap-3 text-sm">
            <button type="button" className="text-muted hover:text-text" onClick={() => setEditing(true)} disabled={busy}>
              Editar
            </button>
            <button type="button" className="text-muted hover:text-danger" onClick={remove} disabled={busy}>
              Apagar
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} className="mt-2 flex flex-col gap-2">
          <label className="sr-only" htmlFor={`opinion-${opinion.id}`}>Editar opinião</label>
          <textarea
            id={`opinion-${opinion.id}`}
            className="input min-h-24"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            minLength={2}
            maxLength={2000}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setText(opinion.text)
                setEditing(false)
              }}
            >
              Cancelar
            </button>
            <button className="btn btn-primary" disabled={busy}>
              Salvar
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-1 whitespace-pre-line">{opinion.text}</p>
      )}
      <ErrorMessage message={error} />
    </li>
  )
}
