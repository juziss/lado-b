/** Regras puras do ms-pagamentos (sem banco nem HTTP), testadas em domain.test.ts. */

/** Situação da doação para a interface, a partir do status do Asaas. */
export type Situacao = 'pendente' | 'paga' | 'vencida' | 'estornada' | 'cancelada' | 'em_analise';

const PAGOS = new Set(['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH']);
const ESTORNADOS = new Set(['REFUNDED', 'REFUND_REQUESTED', 'REFUND_IN_PROGRESS', 'CHARGEBACK_REQUESTED', 'CHARGEBACK_DISPUTE']);

export function situacao(status: string): Situacao {
  if (status === 'PENDING') return 'pendente';
  if (PAGOS.has(status)) return 'paga';
  if (status === 'OVERDUE') return 'vencida';
  if (ESTORNADOS.has(status)) return 'estornada';
  if (status === 'DELETED') return 'cancelada';
  return 'em_analise';
}

export const isPaid = (status: string) => PAGOS.has(status);

/** Só dígitos. */
export const digits = (s: string) => s.replace(/\D/g, '');

/** CPF válido pelos dígitos verificadores (o Asaas recusa CPF inválido mesmo no sandbox). */
export function isValidCpf(raw: string): boolean {
  const cpf = digits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  return check(9) === Number(cpf[9]) && check(10) === Number(cpf[10]);
}

/** CNPJ válido pelos dígitos verificadores. */
export function isValidCnpj(raw: string): boolean {
  const cnpj = digits(raw);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const check = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, i) => acc + w * Number(cnpj[i]), 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  return check(12) === Number(cnpj[12]) && check(13) === Number(cnpj[13]);
}

/** Data de hoje no fuso informado, no formato do Asaas (YYYY-MM-DD). */
export function today(timeZone: string, now = new Date()): string {
  // en-CA formata como 2026-12-06
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Comparação de segredos em tempo constante (para o token do webhook). */
export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i]! ^ bb[i]!;
  return diff === 0;
}
