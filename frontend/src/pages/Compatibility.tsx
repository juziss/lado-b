import { useSearchParams } from 'react-router'
import { CompatVenn } from '../components/social/CompatVenn'
import { Empty, ErrorState, Loading, PageHeader } from '../components/ui'
import { useAuth } from '../lib/auth'
import type { JaccardResult } from '../lib/types'
import { useApi } from '../lib/useApi'
import { estanteApi } from '../services/estante'
import { socialApi } from '../services/social'

function verdict(score: number): string {
  if (score >= 70) return 'Mesma vitrola.'
  if (score >= 40) return 'Dá pra dividir um disco.'
  if (score >= 15) return 'Gostos vizinhos.'
  return 'Lados opostos do disco.'
}

/** Compatibilidade de gosto (Jaccard de artistas e gêneros) entre mim e outra pessoa: ?com=<id>. */
export default function Compatibility() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const other = Number(params.get('com')) || null

  const people = useApi(() => estanteApi.users(), [])
  const result = useApi(() => (other ? socialApi.compatibility(other) : Promise.resolve(null)), [other])

  return (
    <>
      <PageHeader kicker="Social" title="Compatibilidade" subtitle="Quanto a sua estante combina com a de outra pessoa." />

      <div className="field mb-8 max-w-sm">
        <label className="field-label" htmlFor="compat-pessoa">
          Comparar com
        </label>
        <select
          id="compat-pessoa"
          className="input"
          value={other ?? ''}
          onChange={(e) => setParams(e.target.value ? { com: e.target.value } : {})}
        >
          <option value="">Escolha alguém…</option>
          {people.data?.data
            .filter((p) => p.id !== user?.id)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </div>

      {!other && <Empty>Escolha uma pessoa para comparar as estantes.</Empty>}
      {other && result.loading && <Loading label="Comparando estantes…" />}
      {result.error && <ErrorState message={result.error} onRetry={result.reload} />}

      {result.data && (
        <>
          <section className="window mb-10 px-4 py-8 text-center">
            <CompatVenn data={result.data} />
            <p className="t-script mt-4 text-[40px] leading-none text-laranja-700">{verdict(result.data.score)}</p>
            <p className="t-label mt-3 text-ink-soft">
              {result.data.users[0]?.name} × {result.data.users[1]?.name}
            </p>
          </section>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
            <Breakdown title="Artistas em comum" data={result.data.artists} weight={result.data.weights.artists} />
            <Breakdown title="Gêneros em comum" data={result.data.genres} weight={result.data.weights.genres} />
          </div>
          <p className="field-hint mt-6">
            Cálculo: índice de Jaccard (itens em comum ÷ itens no total) de artistas, com peso{' '}
            {Math.round(result.data.weights.artists * 100)}%, e de gêneros, com peso {Math.round(result.data.weights.genres * 100)}%.
          </p>
        </>
      )}
    </>
  )
}

function Breakdown({ title, data, weight }: { title: string; data: JaccardResult; weight: number }) {
  return (
    <section className="card p-5">
      <h2 className="t-display text-h3">{title}</h2>
      <p className="t-label mt-1 mb-4 text-ink-soft">
        {data.common_count} de {data.union_count} · {Math.round(data.index * 100)}% · peso {Math.round(weight * 100)}%
      </p>
      {data.common.length ? (
        <ul className="flex flex-wrap gap-2">
          {data.common.map((name) => (
            <li key={name} className="rounded-pill border-2 border-cafe-700 bg-creme-50 px-3 py-1 font-mono text-label font-bold uppercase">
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-soft">Nada em comum ainda.</p>
      )}
    </section>
  )
}
