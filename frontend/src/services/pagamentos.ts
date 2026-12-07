import { api } from '../lib/api'
import type { Apoiador, Doacao, FormaPagamento } from '../lib/types'

const base = '/pagamentos'

/** Chamadas ao ms-pagamentos (Node), que fala com o Asaas. */
export const pagamentosApi = {
  doar: (body: { valor: number; cpf_cnpj: string; mensagem?: string; forma_pagamento: FormaPagamento }) =>
    api.post<Doacao>(`${base}/doacoes`, body, { timeout: 30000 }).then((r) => r.data),
  minhas: () => api.get<{ data: Doacao[] }>(`${base}/doacoes`).then((r) => r.data.data),
  doacao: (id: number) => api.get<Doacao>(`${base}/doacoes/${id}`).then((r) => r.data),
  simularPagamento: (id: number) =>
    api.post<Doacao>(`${base}/doacoes/${id}/simular-pagamento`).then((r) => r.data),
  apoiadores: () => api.get<{ data: Apoiador[] }>(`${base}/apoiadores`).then((r) => r.data.data),
}
