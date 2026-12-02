import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router'
import { Empty, ErrorMessage, Loading, PageHeader } from '../components/ui'
import type { JaccardResult } from '../lib/types'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

/** Compatibilidade de gosto (Jaccard) entre mim e outra pessoa: ?com=<id>. */
export default function Compatibility() {
  const [params, setParams] = useSearchParams()
  const other = Number(params.get('com')) || null

  const people = useApi(() => estanteApi.users(), [])
  const result = useApi(() => (other ? socialApi.compatibility(other) : Promise.resolve(null)), [other])

  return (
    <>
      <PageHeader title="Compatibilidade" subtitle="Quanto o seu gosto combina com o de outra pessoa." />

      <select
        className="input mb-6 max-w-sm"
        value={other ?? ''}
        onChange={(e) => setParams(e.target.value ? { com: e.target.value } : {})}
      >
        <option value="">Escolha alguém…</option>
        {people.data?.data.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>

      {!other && <Empty>Escolha uma pessoa para comparar as estantes.</Empty>}
      {result.loading && other && <Loading label="Comparando estantes…" />}
      <ErrorMessage message={result.error} />

      {result.data && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card flex flex-col items-center justify-center py-8 text-center">
            <motion.span
              key={result.data.score}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="font-display text-6xl font-bold text-accent"
            >
              {result.data.score}%
            </motion.span>
            <p className="mt-2 text-sm text-muted">
              {result.data.users[0]?.name} × {result.data.users[1]?.name}
            </p>
          </div>
          <Breakdown title="Artistas em comum" data={result.data.artists} weight={result.data.weights.artists} />
          <Breakdown title="Gêneros em comum" data={result.data.genres} weight={result.data.weights.genres} />
        </div>
      )}
    </>
  )
}

function Breakdown({ title, data, weight }: { title: string; data: JaccardResult; weight: number }) {
  return (
    <div className="card">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-3 text-xs text-muted">
        {data.common_count} de {data.union_count} · Jaccard {(data.index * 100).toFixed(0)}% · peso {weight * 100}%
      </p>
      {data.common.length ? (
        <ul className="flex flex-wrap gap-2">
          {data.common.map((name) => (
            <li key={name} className="rounded-control bg-surface-2 px-2 py-1 text-sm">{name}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nada em comum ainda.</p>
      )}
    </div>
  )
}
