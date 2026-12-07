import { Router } from 'express';
import { config } from '../config.js';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { safeEqual } from '../services/domain.js';
import { updateStatus } from './doacoes.js';

export const webhooksRouter = Router();

interface AsaasWebhook {
  id?: string; // evt_...
  event?: string; // PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE...
  payment?: { id?: string; status?: string };
}

/**
 * POST /webhooks/asaas — o Asaas avisa quando a cobrança muda (ex.: PIX pago).
 *
 * - Autenticação: cabeçalho "asaas-access-token" igual ao ASAAS_WEBHOOK_TOKEN
 *   (o mesmo valor cadastrado no painel do Asaas, em Integrações > Webhooks).
 * - Idempotente: cada evento (id evt_...) é gravado uma vez; reenvios só recebem 200.
 * - Responde rápido com 200, como o Asaas pede (senão ele reenvia e pode pausar a fila).
 */
webhooksRouter.post('/asaas', async (req, res) => {
  if (!config.asaas.webhookToken) {
    throw new HttpError(503, 'Webhook desativado: defina ASAAS_WEBHOOK_TOKEN.');
  }
  const token = req.header('asaas-access-token') ?? '';
  if (!safeEqual(token, config.asaas.webhookToken)) {
    throw new HttpError(401, 'Token do webhook inválido.');
  }

  const body = req.body as AsaasWebhook;
  if (!body?.id || !body.event) throw new HttpError(400, 'Evento sem id ou tipo.');

  const { rowCount: seen } = await pool.query('SELECT 1 FROM pagamentos.webhook_eventos WHERE id = $1', [body.id]);
  if (seen) {
    res.json({ received: true, duplicate: true });
    return;
  }

  // Primeiro aplica, depois registra: se a atualização falhar, respondemos 500 e o
  // Asaas reenvia o mesmo evento, que ainda não estará marcado como processado.
  const paymentId = body.payment?.id ?? null;
  if (paymentId && body.event.startsWith('PAYMENT_')) {
    const status = body.event === 'PAYMENT_DELETED' ? 'DELETED' : body.payment?.status;
    if (status) {
      const row = await updateStatus(paymentId, status);
      console.log(`[ms-pagamentos] webhook ${body.event} ${paymentId} -> ${status}${row ? '' : ' (sem mudança ou cobrança de fora do Lado B)'}`);
    }
  }

  await pool.query(
    `INSERT INTO pagamentos.webhook_eventos (id, evento, asaas_payment_id, payload)
     VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
    [body.id, body.event, paymentId, JSON.stringify(body)],
  );

  res.json({ received: true });
});
