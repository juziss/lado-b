import express from 'express';
import { asaas } from './clients/asaas.js';
import { estante } from './clients/estante.js';
import { config } from './config.js';
import { pool } from './db.js';
import { errorHandler, notFound } from './errors.js';
import { requireAuth } from './middleware/auth.js';
import { apoiadoresRouter, doacoesRouter } from './routes/doacoes.js';
import { webhooksRouter } from './routes/webhooks.js';

/** Resultado do teste da chave do Asaas, guardado por 30 s para não martelar a API. */
let asaasStatus: { value: Awaited<ReturnType<typeof asaas.ping>>; at: number } | null = null;

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '200kb' }));

  app.use((req, res, next) => {
    const start = performance.now();
    res.on('finish', () => {
      if (req.path === '/health') return;
      const ms = (performance.now() - start).toFixed(0);
      console.log(`[ms-pagamentos] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
    });
    next();
  });

  app.get('/', (_req, res) => {
    res.json({ service: 'ms-pagamentos', docs: 'Veja ms-pagamentos/README.md.' });
  });

  /** Healthcheck do compose: só o banco (não chama o Asaas a cada 10 s). */
  app.get('/health', async (_req, res) => {
    let database = 'ok';
    try {
      await pool.query('SELECT 1');
    } catch {
      database = 'down';
    }
    const ok = database === 'ok';
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'down',
      service: 'ms-pagamentos',
      database,
      database_provider: config.databaseProvider,
      asaas: config.asaas.apiKey ? 'configured' : 'not_configured',
      asaas_env: config.asaas.sandbox ? 'sandbox' : 'production',
      time: new Date().toISOString(),
    });
  });

  /** Status das integrações externas (para a tela "Integrações" e para a apresentação). */
  app.get('/status', async (_req, res) => {
    if (!asaasStatus || Date.now() - asaasStatus.at > 30_000) {
      asaasStatus = { value: await asaas.ping(), at: Date.now() };
    }
    res.json({
      service: 'ms-pagamentos',
      asaas: asaasStatus.value,
      asaas_env: config.asaas.sandbox ? 'sandbox' : 'production',
      asaas_url: config.asaas.url,
      webhook: config.asaas.webhookToken ? 'configured' : 'not_configured',
      ms_estante: (await estante.health()) ? 'ok' : 'down',
    });
  });

  // Webhook do Asaas: sem token de usuário (autenticado pelo asaas-access-token).
  app.use('/webhooks', webhooksRouter);

  // Daqui para baixo, tudo exige o token do usuário (validado no ms-estante)
  app.use('/doacoes', requireAuth, doacoesRouter);
  app.use('/apoiadores', requireAuth, apoiadoresRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
