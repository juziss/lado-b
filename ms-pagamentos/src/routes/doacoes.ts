import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { asaas, type AsaasPixQrCode, type FormaPagamento } from '../clients/asaas.js';
import { estante } from '../clients/estante.js';
import { config } from '../config.js';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { digits, isPaid, isValidCnpj, isValidCpf, situacao, today } from '../services/domain.js';

export const doacoesRouter = Router();
export const apoiadoresRouter = Router();

interface DoacaoRow {
  id: number;
  user_id: number;
  asaas_payment_id: string;
  valor: number;
  mensagem: string | null;
  status: string;
  forma_pagamento: FormaPagamento;
  invoice_url: string | null;
  pix_payload: string | null;
  pix_qrcode_base64: string | null;
  pix_expira_em: string | null;
  pago_em: string | null;
  created_at: string;
  updated_at: string;
}

/** Formato devolvido para o frontend. O QR Code só vai no detalhe (é uma imagem base64). */
function present(row: DoacaoRow, withQrCode = false) {
  return {
    id: row.id,
    valor: row.valor,
    mensagem: row.mensagem,
    status: row.status,
    situacao: situacao(row.status),
    forma_pagamento: row.forma_pagamento,
    asaas_payment_id: row.asaas_payment_id,
    invoice_url: row.invoice_url,
    pago_em: row.pago_em,
    created_at: row.created_at,
    pix:
      withQrCode && row.pix_payload
        ? { payload: row.pix_payload, qrcode_base64: row.pix_qrcode_base64, expira_em: row.pix_expira_em }
        : null,
    sandbox: config.asaas.sandbox,
  };
}

const novaDoacao = z.object({
  valor: z.coerce
    .number()
    .min(config.minValue, `O valor mínimo é R$ ${config.minValue.toFixed(2)}.`)
    .max(config.maxValue, `O valor máximo é R$ ${config.maxValue.toFixed(2)}.`)
    .transform((v) => Math.round(v * 100) / 100),
  cpf_cnpj: z
    .string()
    .transform(digits)
    .refine((d) => (d.length === 11 ? isValidCpf(d) : isValidCnpj(d)), 'CPF ou CNPJ inválido.'),
  mensagem: z.string().trim().max(140, 'A mensagem pode ter até 140 caracteres.').optional().nullable(),
  /** PIX (QR Code aqui no app) ou CREDIT_CARD (o cartão é digitado no checkout do Asaas). */
  forma_pagamento: z.enum(['PIX', 'CREDIT_CARD']).default('PIX'),
});

const idParam = z.object({ id: z.coerce.number().int().positive() });

/** Cliente do Asaas do usuário: cria na primeira doação e reaproveita nas próximas. */
async function asaasCustomerFor(user: { id: number; name: string; email?: string }, cpfCnpj: string): Promise<string> {
  const { rows } = await pool.query<{ asaas_customer_id: string }>(
    'SELECT asaas_customer_id FROM pagamentos.clientes WHERE user_id = $1',
    [user.id],
  );
  if (rows[0]) return rows[0].asaas_customer_id;

  const customer = await asaas.createCustomer({
    name: user.name,
    cpfCnpj,
    email: user.email,
    externalReference: `ladob-user-${user.id}`,
    notificationDisabled: true, // nada de e-mail/SMS do Asaas na demonstração
  });

  await pool.query(
    `INSERT INTO pagamentos.clientes (user_id, asaas_customer_id, cpf_cnpj) VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO NOTHING`,
    [user.id, customer.id, cpfCnpj],
  );
  return customer.id;
}

async function findMine(id: number, userId: number): Promise<DoacaoRow> {
  const { rows } = await pool.query<DoacaoRow>('SELECT * FROM pagamentos.doacoes WHERE id = $1 AND user_id = $2', [
    id,
    userId,
  ]);
  if (!rows[0]) throw new HttpError(404, 'Doação não encontrada.');
  return rows[0];
}

/**
 * Grava o status vindo do Asaas (consulta ou webhook).
 * Webhooks podem chegar fora de ordem: um PAYMENT_CREATED atrasado não "despaga" a doação.
 */
export async function updateStatus(asaasPaymentId: string, status: string): Promise<DoacaoRow | undefined> {
  const { rows } = await pool.query<DoacaoRow>(
    `UPDATE pagamentos.doacoes
        SET status = $2,
            pago_em = CASE WHEN $3::boolean AND pago_em IS NULL THEN now() ELSE pago_em END,
            updated_at = now()
      WHERE asaas_payment_id = $1
        AND NOT ($2 = 'PENDING' AND status IN ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'))
      RETURNING *`,
    [asaasPaymentId, status, isPaid(status)],
  );
  return rows[0];
}

/**
 * Criar doação: cliente no Asaas (se preciso) -> cobrança -> QR Code (só no PIX).
 * Body: { valor, cpf_cnpj, mensagem?, forma_pagamento?: 'PIX' | 'CREDIT_CARD' }
 *
 * No cartão, o app NÃO recebe o número do cartão: devolve a invoiceUrl do Asaas e a pessoa
 * paga no checkout dele. Assim os dados do cartão nunca passam pelo nosso servidor.
 */
doacoesRouter.post('/', async (req, res) => {
  const body = novaDoacao.parse(req.body);
  const customerId = await asaasCustomerFor(req.user, body.cpf_cnpj);

  const payment = await asaas.createPayment({
    customer: customerId,
    billingType: body.forma_pagamento,
    value: body.valor,
    dueDate: today(config.timezone),
    description: `Doação para o Lado B${body.mensagem ? `: ${body.mensagem}` : ''}`.slice(0, 500),
    externalReference: `ladob-doacao-${randomUUID()}`,
  });

  // Sem chave Pix cadastrada na conta do sandbox, o QR Code pode falhar. A cobrança
  // continua válida (tem invoiceUrl) e dá para simular o pagamento mesmo assim.
  let pix: AsaasPixQrCode | null = null;
  let aviso: string | null = null;
  if (body.forma_pagamento === 'PIX') {
    try {
      pix = await asaas.pixQrCode(payment.id);
    } catch (err) {
      console.warn('[ms-pagamentos] QR Code PIX não gerado:', (err as Error).message);
      aviso = 'Não foi possível gerar o QR Code agora. Use "Ver fatura" para concluir o pagamento.';
    }
  }

  const { rows } = await pool.query<DoacaoRow>(
    `INSERT INTO pagamentos.doacoes
       (user_id, asaas_payment_id, valor, mensagem, status, forma_pagamento, invoice_url, pix_payload, pix_qrcode_base64, pix_expira_em)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      req.user.id,
      payment.id,
      body.valor,
      body.mensagem || null,
      payment.status,
      body.forma_pagamento,
      payment.invoiceUrl ?? null,
      pix?.payload ?? null,
      pix?.encodedImage ?? null,
      pix?.expirationDate ?? null,
    ],
  );

  res.status(201).json({ ...present(rows[0]!, true), aviso });
});

/** Minhas doações (mais novas primeiro). */
doacoesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query<DoacaoRow>(
    'SELECT * FROM pagamentos.doacoes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
    [req.user.id],
  );
  res.json({ data: rows.map((r) => present(r)) });
});

/**
 * Detalhe de uma doação. Se ainda está pendente, consulta o Asaas (polling): assim o
 * status atualiza mesmo sem webhook, que precisa de uma URL pública para chegar.
 */
doacoesRouter.get('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params);
  let row = await findMine(id, req.user.id);

  // Cartão pode passar por análise de risco antes de confirmar.
  if (row.status === 'PENDING' || row.status === 'AWAITING_RISK_ANALYSIS') {
    try {
      const payment = await asaas.getPayment(row.asaas_payment_id);
      if (payment.status !== row.status) row = (await updateStatus(row.asaas_payment_id, payment.status)) ?? row;
    } catch (err) {
      console.warn('[ms-pagamentos] não deu para consultar o Asaas agora:', (err as Error).message);
    }
  }

  res.json(present(row, true));
});

/** Só no sandbox: simula o pagamento da cobrança (para a demonstração). */
doacoesRouter.post('/:id/simular-pagamento', async (req, res) => {
  if (!config.asaas.sandbox) throw new HttpError(403, 'Simulação disponível apenas no ambiente de testes.');

  const { id } = idParam.parse(req.params);
  const row = await findMine(id, req.user.id);
  if (isPaid(row.status)) throw new HttpError(409, 'Esta doação já está paga.');

  const payment = await asaas.receiveInCash(row.asaas_payment_id, {
    paymentDate: today(config.timezone),
    value: row.valor,
    notifyCustomer: false,
  });

  const updated = (await updateStatus(row.asaas_payment_id, payment.status)) ?? row;
  res.json(present(updated, true));
});

/** Mural de apoiadores: quem já doou (pago), somado por pessoa. */
apoiadoresRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query<{ user_id: number; total: number; doacoes: number; ultima_mensagem: string | null }>(
    `SELECT user_id,
            sum(valor)::numeric(10,2) AS total,
            count(*)::int             AS doacoes,
            (array_agg(mensagem ORDER BY pago_em DESC) FILTER (WHERE mensagem IS NOT NULL))[1] AS ultima_mensagem
       FROM pagamentos.doacoes
      WHERE status IN ('RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH')
      GROUP BY user_id
      ORDER BY total DESC
      LIMIT 30`,
  );

  const users = await estante.users(rows.map((r) => r.user_id)).catch(() => []);
  const byId = new Map(users.map((u) => [u.id, u]));
  res.json({ data: rows.map((r) => ({ ...r, user: byId.get(r.user_id) ?? null })) });
});
