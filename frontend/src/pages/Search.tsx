import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { AlbumCard } from '../components/AlbumCard'
import { Empty, ErrorMessage, ErrorState, PageHeader, SkeletonGrid } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'

const SUGGESTIONS = ['Clube da Esquina', 'Gal Costa', 'Novos Baianos', 'Radiohead', 'Tim Maia', 'Daft Punk']

/** Busca de álbuns no Deezer (via ms-estante) e botão para adicionar à estante. */
export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [input, setInput] = useState(q)
  const [actionError, setActionError] = useState<string | null>(null)
  const [adding, setAdding] = useState<number | null>(null)

  const results = useApi(() => (q ? estanteApi.searchAlbums(q) : Promise.resolve(null)), [q])
  // ids dos álbuns que já estão na estante, para marcar o botão
  const shelf = useApi(() => estanteApi.discs({ per_page: 100 }), [])
  const [added, setAdded] = useState<Set<number>>(new Set())
  const inShelf = (id: number) => added.has(id) || Boolean(shelf.data?.data.some((d) => d.deezer_album_id === id))

  function search(term: string) {
    setInput(term)
    setParams(term.trim() ? { q: term.trim() } : {})
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    search(input)
  }

  async function add(id: number) {
    setActionError(null)
    setAdding(id)
    try {
      await estanteApi.addDisc({ deezer_album_id: id })
      setAdded((s) => new Set(s).add(id))
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setAdding(null)
    }
  }

  return (
    <>
      <PageHeader kicker="Catálogo do Deezer" title="Buscar" subtitle="Encontre um disco e coloque na estante." />

      <form onSubmit={onSubmit} role="search" className="mb-6 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="busca" className="sr-only">
          Álbum ou artista
        </label>
        <input
          id="busca"
          type="search"
          className="input flex-1"
          placeholder="Álbum ou artista…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
        />
        <button className="btn btn-primary">Buscar</button>
      </form>

      <div className="mb-8 flex flex-wrap items-center gap-2">
        <span className="t-label text-ink-soft">Tente:</span>
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="chip" onClick={() => search(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="mb-6">
        <ErrorMessage message={actionError} />
      </div>

      {!q && <Empty>Digite um álbum ou artista para começar a garimpar.</Empty>}
      {q && results.loading && <SkeletonGrid />}
      {q && results.error && <ErrorState message={results.error} onRetry={results.reload} />}
      {results.data && results.data.data.length === 0 && <Empty>Nada encontrado para “{q}”. Que tal outro nome?</Empty>}

      {results.data && results.data.data.length > 0 && (
        <>
          <p className="t-label mb-4 text-ink-soft">{results.data.total} resultados</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {results.data.data.map((album) => (
              <AlbumCard key={album.id} deezerId={album.id} title={album.title} artist={album.artist} cover={album.cover_big}>
                {inShelf(album.id) ? (
                  <span className="t-label flex min-h-9 items-center text-oliva-700">✓ Na estante</span>
                ) : (
                  <button className="btn btn-sm btn-ghost self-start" onClick={() => add(album.id)} disabled={adding === album.id}>
                    + Adicionar
                  </button>
                )}
              </AlbumCard>
            ))}
          </div>
        </>
      )}
    </>
  )
}
