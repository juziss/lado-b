import { useApi } from '../lib/useApi'
import { api } from '../lib/api'
import { Loading, PageHeader } from '../components/ui'

type Health = Record<string, unknown>

/** Busca um endpoint de saúde sem estourar erro: 503 também tem corpo útil. */
const probe = (url: string) =>
  api
    .get<Health>(url, { timeout: 15000, validateStatus: () => true })
    .then((r) => ({ http: r.status, body: typeof r.data === 'object' && r.data ? r.data : {} }))
    .catch(() => ({ http: 0, body: {} as Health }))

const GOOD = new Set(['ok', 'configured'])

function Status({ value }: { value: unknown }) {
  const text = String(value ?? '—')
  const good = GOOD.has(text)
  const bad = ['down', 'not_configured', 'nao_configurado', 'chave_invalida', 'indisponivel'].includes(text)
  return (
    <span
      className={`rounded-pill border-2 border-cafe-800 px-2 py-0.5 font-mono text-label font-bold ${
        good ? 'bg-oliva-700 text-creme-50' : bad ? 'bg-vinho-700 text-creme-50' : 'bg-mostarda-300 text-cafe-900'
      }`}
    >
      {text}
    </span>
  )
}

function Row({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b-2 border-dotted border-line-strong py-2">
      <dt className="text-ink">{label}</dt>
      <dd>
        <Status value={value} />
      </dd>
    </div>
  )
}

/**
 * Painel das integrações: mostra, em tempo real, cada microsserviço e os serviços externos
 * (Supabase e Asaas) de que ele depende. Útil para a apresentação do trabalho.
 */
export default function Integracoes() {
  const data = useApi(
    () =>
      Promise.all([
        probe('/estante/health'),
        probe('/social/health'),
        probe('/pagamentos/health'),
        probe('/pagamentos/status'),
      ]),
    [],
  )

  const [estante, social, pagHealth, pagStatus] = data.data ?? []

  return (
    <>
      <PageHeader
        kicker="Arquitetura"
        title="Integrações"
        subtitle="Estado de cada microsserviço e dos serviços externos, consultado agora pelo gateway."
        actions={
          <button type="button" className="btn btn-sm btn-primary" onClick={data.reload}>
            Atualizar
          </button>
        }
      />

      {data.loading && <Loading label="Perguntando aos serviços…" />}

      {data.data && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <section className="window p-5">
            <h2 className="t-display text-h3">ms-estante</h2>
            <p className="field-hint mb-3">Laravel · MySQL · Deezer</p>
            <dl>
              <Row label="Serviço" value={estante?.body.status ?? (estante?.http ? `HTTP ${estante.http}` : 'down')} />
              <Row label="MySQL" value={estante?.body.database} />
              <Row label="Supabase Storage (fotos)" value={estante?.body.supabase_storage} />
            </dl>
          </section>

          <section className="window p-5">
            <h2 className="t-display text-h3">ms-social</h2>
            <p className="field-hint mb-3">Node · PostgreSQL</p>
            <dl>
              <Row label="Serviço" value={social?.body.status ?? (social?.http ? `HTTP ${social.http}` : 'down')} />
              <Row label="Banco" value={social?.body.database} />
              <Row label="Onde está o banco" value={social?.body.database_provider} />
              <Row label="ms-estante" value={social?.body.ms_estante} />
            </dl>
          </section>

          <section className="window p-5">
            <h2 className="t-display text-h3">ms-pagamentos</h2>
            <p className="field-hint mb-3">Node · PostgreSQL · Asaas</p>
            <dl>
              <Row label="Serviço" value={pagHealth?.body.status ?? (pagHealth?.http ? `HTTP ${pagHealth.http}` : 'down')} />
              <Row label="Banco" value={pagHealth?.body.database} />
              <Row label="Onde está o banco" value={pagHealth?.body.database_provider} />
              <Row label="Asaas (chave testada)" value={pagStatus?.body.asaas} />
              <Row label="Ambiente Asaas" value={pagStatus?.body.asaas_env} />
              <Row label="Webhook" value={pagStatus?.body.webhook} />
            </dl>
          </section>
        </div>
      )}
    </>
  )
}
