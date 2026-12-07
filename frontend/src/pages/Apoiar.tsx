import { useEffect, useState, type FormEvent } from 'react'
import { Avatar, Empty, ErrorMessage, ErrorState, Loading, PageHeader, SuccessMessage, formatDate, formatMoney } from '../components/ui'
import { errorMessage } from '../lib/api'
import type { Doacao, FormaPagamento, SituacaoDoacao } from '../lib/types'
import { useApi } from '../lib/useApi'
import { pagamentosApi } from '../services/pagamentos'

const VALORES = [5, 10, 20, 50]

const SITUACAO: Record<SituacaoDoacao, { label: string; className: string }> = {
  pendente: { label: 'Aguardando pagamento', className: 'bg-mostarda-300 text-cafe-900' },
  paga: { label: 'Paga', className: 'bg-oliva-700 text-creme-50' },
  vencida: { label: 'Vencida', className: 'bg-cafe-300 text-cafe-900' },
  estornada: { label: 'Estornada', className: 'bg-vinho-700 text-creme-50' },
  cancelada: { label: 'Cancelada', className: 'bg-cafe-300 text-cafe-900' },
  em_analise: { label: 'Em análise', className: 'bg-rosa-300 text-cafe-900' },
}

function Badge({ situacao }: { situacao: SituacaoDoacao }) {
  const s = SITUACAO[situacao]
  return <span className={`rounded-pill border-2 border-cafe-800 px-3 py-0.5 font-mono text-label font-bold uppercase ${s.className}`}>{s.label}</span>
}

/** "2027-12-06 23:59:59" -> "06/12/2027 às 23:59" */
function formatExpiracao(raw: string): string {
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/)
  if (!m) return raw
  return `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` às ${m[4]}:${m[5]}` : ''}`
}

/** Apoiar o Lado B: doação via PIX (ms-pagamentos → Asaas sandbox). */
export default function Apoiar() {
  const [valor, setValor] = useState('10')
  const [cpf, setCpf] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [atual, setAtual] = useState<Doacao | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [simulando, setSimulando] = useState(false)
  const [forma, setForma] = useState<FormaPagamento>('PIX')

  const minhas = useApi(() => pagamentosApi.minhas(), [])
  const apoiadores = useApi(() => pagamentosApi.apoiadores(), [])

  // Enquanto não é paga, consulta o status a cada 5 s (o ms-pagamentos pergunta ao Asaas).
  // Serve para PIX e para cartão (pago no checkout do Asaas, em outra aba).
  const aguardando = (s: SituacaoDoacao) => s === 'pendente' || s === 'em_analise'
  useEffect(() => {
    if (!atual || !aguardando(atual.situacao)) return
    const timer = setInterval(async () => {
      try {
        const d = await pagamentosApi.doacao(atual.id)
        setAtual((prev) => (prev ? { ...prev, ...d, aviso: prev.aviso } : d))
        if (!aguardando(d.situacao)) {
          minhas.reload()
          apoiadores.reload()
        }
      } catch {
        // tenta de novo no próximo ciclo
      }
    }, 5000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual?.id, atual?.situacao])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    setCopiado(false)
    try {
      const d = await pagamentosApi.doar({
        valor: Number(valor.replace(',', '.')),
        cpf_cnpj: cpf,
        mensagem: mensagem.trim() || undefined,
        forma_pagamento: forma,
      })
      setAtual(d)
      minhas.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  async function simular() {
    if (!atual) return
    setSimulando(true)
    setError(null)
    try {
      setAtual({ ...(await pagamentosApi.simularPagamento(atual.id)), aviso: atual.aviso })
      minhas.reload()
      apoiadores.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSimulando(false)
    }
  }

  async function abrir(id: number) {
    setError(null)
    try {
      setAtual(await pagamentosApi.doacao(id))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function copiar() {
    if (!atual?.pix) return
    await navigator.clipboard.writeText(atual.pix.payload).catch(() => undefined)
    setCopiado(true)
  }

  return (
    <>
      <PageHeader
        kicker="Apoie o projeto"
        title="Apoiar o Lado B"
        subtitle="Contribua por PIX ou cartão de crédito e ajude a manter o Lado B tocando."
      />

      <p className="mb-6 max-w-2xl text-ink-soft">
        Cada contribuição ajuda a manter o projeto no ar e a trazer novidades para a comunidade. Obrigado por fazer parte! ♥
      </p>

      <div className="mb-12 grid gap-8 lg:grid-cols-2">
        <form onSubmit={onSubmit} className="window flex flex-col gap-5 p-6">
          <div className="field">
            <span className="field-label">Forma de pagamento</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['PIX', 'PIX'],
                  ['CREDIT_CARD', 'Cartão de crédito'],
                ] as const
              ).map(([value, label]) => (
                <button key={value} type="button" className={`chip ${forma === value ? 'is-on' : ''}`} aria-pressed={forma === value} onClick={() => setForma(value)}>
                  {label}
                </button>
              ))}
            </div>
            {forma === 'CREDIT_CARD' && (
              <span className="field-hint">Você conclui o pagamento em uma página segura. O Lado B não armazena os dados do seu cartão.</span>
            )}
          </div>

          <div className="field">
            <span className="field-label">Valor</span>
            <div className="flex flex-wrap gap-2">
              {VALORES.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`chip ${Number(valor) === v ? 'is-on' : ''}`}
                  aria-pressed={Number(valor) === v}
                  onClick={() => setValor(String(v))}
                >
                  {formatMoney(v)}
                </button>
              ))}
            </div>
            <input
              className="input mt-2"
              inputMode="decimal"
              aria-label="Outro valor em reais"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />
            <span className="field-hint">Mínimo R$ 5,00.</span>
          </div>

          <div className="field">
            <label htmlFor="cpf" className="field-label">
              CPF ou CNPJ
            </label>
            <input id="cpf" className="input" inputMode="numeric" value={cpf} onChange={(e) => setCpf(e.target.value)} required placeholder="000.000.000-00" />
            <span className="field-hint">Usado apenas para identificar o seu pagamento, com segurança.</span>
          </div>

          <div className="field">
            <label htmlFor="mensagem" className="field-label">
              Recado (opcional)
            </label>
            <textarea
              id="mensagem"
              className="input h-24 py-3"
              maxLength={140}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              placeholder="Aparece no mural de apoiadores"
            />
          </div>

          <ErrorMessage message={error} />
          <button className="btn btn-accent" disabled={sending}>
            {sending ? 'Preparando pagamento…' : forma === 'PIX' ? 'Gerar PIX' : 'Continuar para o cartão'}
          </button>
        </form>

        <section aria-labelledby="pix" className="window flex flex-col items-center gap-4 p-6 text-center">
          <h2 id="pix" className="t-display text-h2">
            {atual
              ? `Doação de ${formatMoney(atual.valor)} · ${atual.forma_pagamento === 'CREDIT_CARD' ? 'cartão' : 'PIX'}`
              : 'Seu pagamento aparece aqui'}
          </h2>

          {!atual && <p className="text-ink-soft">Escolha a forma de pagamento e o valor para continuar.</p>}

          {atual && atual.forma_pagamento === 'CREDIT_CARD' && aguardando(atual.situacao) && atual.invoice_url && (
            <div className="flex flex-col items-center gap-3">
              <a href={atual.invoice_url} target="_blank" rel="noreferrer" className="btn btn-primary">
                Pagar com cartão ↗
              </a>
              <p className="field-hint max-w-sm">O pagamento abre em uma nova aba. Esta tela é atualizada assim que ele for aprovado.</p>
              {atual.sandbox && (
                <p className="field-hint max-w-sm">
                  Cartão de teste: <strong className="font-mono">4444 4444 4444 4444</strong>, qualquer validade futura e qualquer CVV.
                </p>
              )}
            </div>
          )}

          {atual && (
            <>
              <Badge situacao={atual.situacao} />
              {atual.aviso && <p className="field-error">{atual.aviso}</p>}

              {atual.situacao === 'paga' ? (
                <p className="t-script text-[28px] text-oliva-700">Obrigado por apoiar o Lado B!</p>
              ) : (
                atual.pix && (
                  <>
                    {atual.pix.qrcode_base64 && (
                      <img
                        src={`data:image/png;base64,${atual.pix.qrcode_base64}`}
                        alt="QR Code PIX"
                        className="h-56 w-56 rounded-sm border-2 border-cafe-800 bg-white p-2"
                      />
                    )}
                    <textarea readOnly aria-label="PIX copia e cola" className="input h-24 w-full py-2 font-mono text-body-sm" value={atual.pix.payload} />
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => void copiar()}>
                      {copiado ? 'Copiado!' : 'Copiar código PIX'}
                    </button>
                    {atual.pix.expira_em && <p className="field-hint">Válido até {formatExpiracao(atual.pix.expira_em)}</p>}
                  </>
                )
              )}

              {aguardando(atual.situacao) && (
                <p className="t-label text-ink-soft">Aguardando a confirmação do pagamento…</p>
              )}

              <div className="flex flex-wrap justify-center gap-2">
                {atual.sandbox && aguardando(atual.situacao) && (
                  <button type="button" className="btn btn-sm btn-accent" onClick={() => void simular()} disabled={simulando}>
                    {simulando ? 'Simulando…' : 'Simular pagamento'}
                  </button>
                )}
                {atual.invoice_url && (
                  <a href={atual.invoice_url} target="_blank" rel="noreferrer" className="btn btn-sm btn-ghost">
                    Ver fatura
                  </a>
                )}
              </div>
              <p className="field-hint">Código da cobrança: {atual.asaas_payment_id}</p>
              <SuccessMessage message={atual.situacao === 'paga' && atual.pago_em ? `Confirmado em ${formatDate(atual.pago_em)}.` : null} />
            </>
          )}
        </section>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="mural">
          <h2 id="mural" className="t-display mb-4 text-h2">
            Mural de apoiadores
          </h2>
          {apoiadores.loading && <Loading />}
          {apoiadores.error && <ErrorState message={apoiadores.error} onRetry={apoiadores.reload} />}
          {apoiadores.data?.length === 0 && <Empty>Ninguém apoiou ainda. Que tal ser o primeiro?</Empty>}
          <ol className="flex flex-col gap-3">
            {apoiadores.data?.map((a) => (
              <li key={a.user_id} className="flex items-center gap-3 border-b-2 border-dotted border-line-strong pb-3">
                <Avatar src={a.user?.avatar_url} name={a.user?.name ?? '?'} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-strong">{a.user?.name ?? `Usuário ${a.user_id}`}</p>
                  {a.ultima_mensagem && <p className="t-script truncate text-[20px] text-laranja-700">“{a.ultima_mensagem}”</p>}
                </div>
                <span className="font-display text-h3 font-semibold text-ink-strong">{formatMoney(a.total)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="minhas">
          <h2 id="minhas" className="t-display mb-4 text-h2">
            Minhas doações
          </h2>
          {minhas.loading && <Loading />}
          {minhas.error && <ErrorState message={minhas.error} onRetry={minhas.reload} />}
          {minhas.data?.length === 0 && <p className="text-ink-soft">Você ainda não fez nenhuma doação.</p>}
          <ul className="flex flex-col gap-2">
            {minhas.data?.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => void abrir(d.id)}
                  className="flex w-full flex-wrap items-center gap-3 border-b-2 border-dotted border-line-strong pb-2 text-left hover:bg-cafe-700/5"
                >
                  <span className="t-label text-cafe-500">{formatDate(d.created_at)}</span>
                  <span className="font-semibold text-ink-strong">{formatMoney(d.valor)}</span>
                  <span className="t-label text-ink-soft">{d.forma_pagamento === 'CREDIT_CARD' ? 'cartão' : 'PIX'}</span>
                  <Badge situacao={d.situacao} />
                  {d.mensagem && <span className="truncate text-ink-soft">{d.mensagem}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
