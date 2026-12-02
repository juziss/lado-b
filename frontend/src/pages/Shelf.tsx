import { useState } from 'react'
import { Link } from 'react-router'
import { AlbumCard } from '../components/AlbumCard'
import { Empty, ErrorMessage, Loading, PageHeader, Rating } from '../components/ui'
import { errorMessage } from '../lib/api'
import type { Disc } from '../lib/types'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'

const SORTS = [
  { value: 'recent', label: 'Mais recentes' },
  { value: 'rating', label: 'Maior nota' },
  { value: 'title', label: 'Título' },
  { value: 'artist', label: 'Artista' },
]

export default function Shelf() {
  const [sort, setSort] = useState('recent')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const discs = useApi(
    () => estanteApi.discs({ sort, per_page: 100, ...(onlyFavorites ? { favorite: true } : {}) }),
    [sort, onlyFavorites],
  )

  async function update(disc: Disc, changes: { rating?: number | null; favorite?: boolean }) {
    setActionError(null)
    try {
      const updated = await estanteApi.updateDisc(disc.id, changes)
      discs.setData({ ...discs.data!, data: discs.data!.data.map((d) => (d.id === disc.id ? { ...d, ...updated } : d)) })
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  async function remove(disc: Disc) {
    if (!window.confirm(`Tirar "${disc.title}" da estante?`)) return
    try {
      await estanteApi.removeDisc(disc.id)
      discs.reload()
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Minha estante"
        subtitle={discs.data ? `${discs.data.meta?.total ?? discs.data.data.length} discos` : undefined}
        actions={
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={onlyFavorites} onChange={(e) => setOnlyFavorites(e.target.checked)} />
              Só favoritos
            </label>
            <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        }
      />

      <ErrorMessage message={actionError ?? discs.error} />
      {discs.loading && !discs.data && <Loading />}
      {discs.data?.data.length === 0 && (
        <Empty>
          Sua estante está vazia. <Link to="/buscar" className="text-accent hover:underline">Buscar álbuns</Link>
        </Empty>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {discs.data?.data.map((disc) => (
          <AlbumCard key={disc.id} deezerId={disc.deezer_album_id} title={disc.title} artist={disc.artist} cover={disc.cover_url}>
            <div className="flex items-center justify-between">
              <Rating value={disc.rating} onChange={(rating) => update(disc, { rating })} />
              <button
                onClick={() => update(disc, { favorite: !disc.favorite })}
                className={disc.favorite ? 'text-accent' : 'text-muted hover:text-accent'}
                aria-label={disc.favorite ? 'Remover dos favoritos' : 'Favoritar'}
              >
                {disc.favorite ? '♥' : '♡'}
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{disc.genre ?? 'sem gênero'}</span>
              <button onClick={() => remove(disc)} className="hover:text-danger">remover</button>
            </div>
          </AlbumCard>
        ))}
      </div>
    </>
  )
}
