import { config } from '../config.js';
import { HttpError } from '../errors.js';

/**
 * Cliente da API v3 do Asaas (https://docs.asaas.com).
 *
 * Sandbox: https://api-sandbox.asaas.com/v3 — dinheiro de mentira, chave própria do sandbox.
 * Autenticação: cabeçalho "access_token" com a chave da conta ($aact_...).
 */

/** Formas de pagamento que o Lado B oferece. */
export type FormaPagamento = 'PIX' | 'CREDIT_CARD';

export interface AsaasCustomer {
  id: string; // cus_...
  name: string;
  cpfCnpj: string;
}

export interface AsaasPayment {
  id: string; // pay_...
  customer: string;
  value: number;
  netValue?: number;
  status: string; // PENDING, RECEIVED, CONFIRMED, RECEIVED_IN_CASH, OVERDUE, REFUNDED...
  billingType: string;
  dueDate: string;
  invoiceUrl?: string;
  externalReference?: string | null;
  description?: string | null;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
}

export interface AsaasPixQrCode {
  encodedImage: string; // PNG em base64
  payload: string; // "Pix copia e cola"
  expirationDate: string; // "YYYY-MM-DD HH:MM:SS"
}

/** 401 do Asaas: chave errada. A mensagem para o usuário é genérica; o detalhe vai para o log. */
class ChaveRecusadaError extends HttpError {
  constructor() {
    super(502, 'Pagamentos indisponíveis no momento. Tente novamente mais tarde.');
  }
}

interface AsaasErrorBody {
  errors?: { code?: string; description?: string }[];
}

type Method = 'GET' | 'POST' | 'DELETE';

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  if (!config.asaas.apiKey) {
    console.error('[ms-pagamentos] ASAAS_API_KEY não definida.');
    throw new HttpError(503, 'Pagamentos indisponíveis no momento. Tente novamente mais tarde.');
  }

  let res: Response;
  try {
    res = await fetch(`${config.asaas.url}${path}`, {
      method,
      headers: {
        access_token: config.asaas.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'lado-b-ms-pagamentos/1.0',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    console.error('[ms-pagamentos] Asaas sem resposta:', (err as Error).message);
    throw new HttpError(502, 'O serviço de pagamentos não respondeu. Tente novamente em instantes.');
  }

  if (res.status === 401) {
    console.error('[ms-pagamentos] Asaas recusou a chave (ASAAS_API_KEY inválida ou de outro ambiente).');
    throw new ChaveRecusadaError();
  }

  const data = (await res.json().catch(() => ({}))) as T & AsaasErrorBody;

  if (!res.ok) {
    // Erros de validação do Asaas: {"errors":[{"code":"invalid_cpfCnpj","description":"..."}]}
    const description = data.errors?.map((e) => e.description).filter(Boolean).join(' ');
    const status = res.status === 400 ? 422 : res.status === 404 ? 404 : 502;
    console.warn(`[ms-pagamentos] Asaas HTTP ${res.status}:`, JSON.stringify(data.errors ?? data));
    // Erros de validação (400) trazem uma descrição útil para quem paga; o resto fica genérico.
    throw new HttpError(
      status,
      (status === 422 && description) || 'Não foi possível processar o pagamento agora. Tente novamente.',
    );
  }

  return data;
}

export const asaas = {
  createCustomer: (body: {
    name: string;
    cpfCnpj: string;
    email?: string;
    externalReference?: string;
    notificationDisabled?: boolean;
  }) => request<AsaasCustomer>('POST', '/customers', body),

  /** Cria uma cobrança. No cartão, quem paga digita o cartão no checkout do Asaas (invoiceUrl). */
  createPayment: (body: {
    customer: string;
    billingType: FormaPagamento;
    value: number;
    dueDate: string;
    description?: string;
    externalReference?: string;
  }) => request<AsaasPayment>('POST', '/payments', body),

  getPayment: (id: string) => request<AsaasPayment>('GET', `/payments/${encodeURIComponent(id)}`),

  pixQrCode: (id: string) => request<AsaasPixQrCode>('GET', `/payments/${encodeURIComponent(id)}/pixQrCode`),

  /**
   * Marca a cobrança como recebida "em dinheiro". No sandbox serve para simular o pagamento
   * na demonstração: o Asaas muda o status para RECEIVED_IN_CASH e dispara o webhook
   * PAYMENT_RECEIVED, igual a um PIX pago.
   */
  receiveInCash: (id: string, body: { paymentDate: string; value: number; notifyCustomer?: boolean }) =>
    request<AsaasPayment>('POST', `/payments/${encodeURIComponent(id)}/receiveInCash`, body),

  /** Teste leve da chave: lista 1 cliente. */
  async ping(): Promise<'ok' | 'chave_invalida' | 'indisponivel' | 'nao_configurado'> {
    if (!config.asaas.apiKey) return 'nao_configurado';
    try {
      await request('GET', '/customers?limit=1');
      return 'ok';
    } catch (err) {
      return err instanceof ChaveRecusadaError ? 'chave_invalida' : 'indisponivel';
    }
  },
};
