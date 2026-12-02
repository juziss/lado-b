import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { AlbumCard } from '../components/AlbumCard'
import { Empty, ErrorMessage, Loading, PageHeader } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'

/** Busca de álbuns no Deezer (via ms-estante) e botão para adicionar à estante. */
export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [input, setInput] = useState(q)
  const [actionError, setActionError] = useState<string | null>(null)

  const results = useApi(() => (q ? estanteApi.searchAlbums(q) : Promise.resolve(null)), [q])
  // ids dos álbuns que já estão na estante, para marcar o botão
  const shelf = useApi(() => estanteApi.discs({ per_page: 100 }), [])
  const [added, setAdded] = useState<Set<number>>(new Set())
  const inShelf = (id: number) => added.has(id) || Boolean(shelf.data?.data.some((d) => d.deezer_album_id === id))

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setParams(input.trim() ? { q: input.trim() } : {})
  }

  async function add(id: number) {
    setActionError(null)
    try {
      await estanteApi.addDisc({ deezer_album_id: id })
      setAdded((s) => new Set(s).add(id))
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Buscar" subtitle="Encontre álbuns no catálogo do Deezer." />

      <form onSubmit={onSubmit} className="mb-6 flex gap-2">
        <input
          className="input"
          placeholder="Álbum ou artista…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
        />
        <button className="btn btn-primary">Buscar</button>
      </form>

      <ErrorMessage message={actionError ?? results.error} />

      {results.loading && q && <Loading label="Buscando no Deezer…" />}
      {!q && <Empty>Digite algo para buscar.</Empty>}
      {results.data && results.data.data.length === 0 && <Empty>Nada encontrado para “{q}”.</Empty>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {results.data?.data.map((album) => (
          <AlbumCard key={album.id} deezerId={album.id} title={album.title} artist={album.artist} cover={album.cover_big}>
            {inShelf(album.id) ? (
              <span className="text-center text-sm text-success">✓ Na estante</span>
            ) : (
              <button className="btn btn-ghost" onClick={() => add(album.id)}>
                + Adicionar
              </button>
            )}
          </AlbumCard>
        ))}
      </div>
    </>
  )
}
