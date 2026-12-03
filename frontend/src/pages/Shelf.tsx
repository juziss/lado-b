import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ShelfSpine } from '../components/album/ShelfSpine'
import { Chip, Cover, Empty, ErrorState, Loading, PageHeader, Rating } from '../components/ui'
import { errorMessage } from '../lib/api'
import type { Disc } from '../lib/types'
import { useToast } from '../lib/toast'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'

const SORTS = [
  { value: 'recent', label: 'Mais recentes' },
  { value: 'rating', label: 'Maior nota' },
  { value: 'title', label: 'Título' },
  { value: 'artist', label: 'Artista' },
]

/** Prateleiras: uma tábua a cada fileira de lombadas (lombada 214px + respiro). */
const SHELF_BG = {
  backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0 238px, #562915 238px 248px)',
}

/** Corrigir o gênero do disco (vem do Deezer, mas entra no cálculo de compatibilidade). */
function GenreForm({ disc, busy, onSave }: { disc: Disc; busy: boolean; onSave: (genre: string | null) => void }) {
  const [genre, setGenre] = useState(disc.genre ?? '')
  const changed = genre.trim() !== (disc.genre ?? '')

  function submit(e: FormEvent) {
    e.preventDefault()
    onSave(genre.trim() || null)
  }

  return (
    <form onSubmit={submit} className="mt-4 flex items-end gap-2">
      <div className="field min-w-0 flex-1">
        <label className="field-label" htmlFor={`genero-${disc.id}`}>
          Gênero
        </label>
        <input
          id={`genero-${disc.id}`}
          className="input h-11"
          value={genre}
          maxLength={100}
          placeholder="Ex.: MPB"
          onChange={(e) => setGenre(e.target.value)}
        />
      </div>
      <button className="btn btn-sm btn-primary mb-1" disabled={busy || !changed}>
        Salvar
      </button>
    </form>
  )
}

export default function Shelf() {
  const [sort, setSort] = useState('recent')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const discs = useApi(
    () => estanteApi.discs({ sort, per_page: 100, ...(onlyFavorites ? { favorite: true } : {}) }),
    [sort, onlyFavorites],
  )
  const list = discs.data?.data ?? []
  const selected = list.find((d) => d.id === selectedId) ?? list[0] ?? null

  // mantém uma seleção válida quando a lista muda
  useEffect(() => {
    if (list.length && !list.some((d) => d.id === selectedId)) setSelectedId(list[0]!.id)
  }, [list, selectedId])

  async function update(disc: Disc, changes: { rating?: number | null; favorite?: boolean; genre?: string | null }) {
    setBusy(true)
    try {
      const updated = await estanteApi.updateDisc(disc.id, changes)
      discs.setData({ ...discs.data!, data: list.map((d) => (d.id === disc.id ? { ...d, ...updated } : d)) })
      if ('favorite' in changes) toast.success(changes.favorite ? 'Favoritado.' : 'Removido dos favoritos.')
      else if ('genre' in changes) toast.success('Gênero salvo.')
      else toast.success(changes.rating ? 'Nota salva.' : 'Nota removida.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove(disc: Disc) {
    if (!window.confirm(`Tirar "${disc.title}" da estante?`)) return
    try {
      await estanteApi.removeDisc(disc.id)
      discs.reload()
      toast.success(`"${disc.title}" saiu da estante.`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const total = discs.data?.meta?.total ?? list.length

  return (
    <>
      <PageHeader
        kicker="Coleção"
        title="Minha estante"
        subtitle={discs.data ? `${total} ${total === 1 ? 'disco' : 'discos'}` : undefined}
      />

      <div className="mb-8 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filtros da estante">
        <Chip on={onlyFavorites} onClick={() => setOnlyFavorites((v) => !v)}>
          ♥ Só favoritos
        </Chip>
        <span aria-hidden className="mx-2 h-6 border-l-2 border-dotted border-line-strong" />
        {SORTS.map((s) => (
          <Chip key={s.value} on={sort === s.value} onClick={() => setSort(s.value)}>
            {s.label}
          </Chip>
        ))}
      </div>

      {discs.loading && !discs.data && <Loading />}
      {discs.error && <ErrorState message={discs.error} onRetry={discs.reload} />}

      {discs.data && list.length === 0 && (
        <Empty
          action={
            <Link to="/buscar" className="btn btn-accent">
              Buscar álbuns
            </Link>
          }
        >
          {onlyFavorites ? 'Nenhum favorito ainda. Toque no ♥ de um disco.' : 'Sua estante está vazia. Que tal o primeiro disco?'}
        </Empty>
      )}

      {list.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div
            role="list"
            aria-label="Discos na estante"
            className="flex flex-wrap content-start items-end self-start gap-x-1.5 gap-y-[34px] pt-6"
            style={SHELF_BG}
          >
            {list.map((disc) => (
              <ShelfSpine key={disc.id} disc={disc} open={disc.id === selected?.id} onSelect={() => setSelectedId(disc.id)} />
            ))}
          </div>

          {selected && (
            <aside aria-label="Disco selecionado" className="card h-fit p-5 lg:sticky lg:top-8">
              <Cover src={selected.cover_url} alt={`Capa de ${selected.title}`} />
              <h2 className="t-display mt-4 text-h2">{selected.title}</h2>
              <p className="t-label mt-1 text-ink-soft">
                {selected.artist}
                {selected.genre && ` · ${selected.genre}`}
              </p>

              <div className="mt-4 flex items-center justify-between">
                <Rating value={selected.rating} onChange={(rating) => update(selected, { rating })} />
                <button
                  type="button"
                  aria-pressed={selected.favorite}
                  aria-label={selected.favorite ? 'Remover dos favoritos' : 'Favoritar'}
                  onClick={() => update(selected, { favorite: !selected.favorite })}
                  disabled={busy}
                  className={`btn btn-icon btn-ghost text-h3 ${selected.favorite ? 'bg-vinho-700 text-creme-50 hover:bg-vinho-800' : ''}`}
                >
                  {selected.favorite ? '♥' : '♡'}
                </button>
              </div>

              <GenreForm key={selected.id} disc={selected} busy={busy} onSave={(genre) => update(selected, { genre })} />

              <div className="mt-5 flex flex-col gap-2">
                <Link to={`/album/${selected.deezer_album_id}`} className="btn btn-primary">
                  Abrir álbum
                </Link>
                <button type="button" className="btn btn-ghost" onClick={() => remove(selected)}>
                  Remover da estante
                </button>
              </div>
            </aside>
          )}
        </div>
      )}
    </>
  )
}
