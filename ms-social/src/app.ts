import express from 'express';
import { estante } from './clients/estante.js';
import { config } from './config.js';
import { pool } from './db.js';
import { errorHandler, notFound } from './errors.js';
import { requireAuth } from './middleware/auth.js';
import { compatibilityRouter } from './routes/compatibility.js';
import { feedRouter } from './routes/feed.js';
import { followsRouter } from './routes/follows.js';
import { recommendationsRouter } from './routes/recommendations.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '100kb' }));

  // Log simples de cada requisição
  app.use((req, res, next) => {
    const start = performance.now();
    res.on('finish', () => {
      if (req.path === '/health') return;
      const ms = (performance.now() - start).toFixed(0);
      console.log(`[ms-social] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
    });
    next();
  });

  app.get('/', (_req, res) => {
    res.json({ service: 'ms-social', docs: 'Veja o README na raiz do repositório.' });
  });

  app.get('/health', async (_req, res) => {
    let database = 'ok';
    try {
      await pool.query('SELECT 1');
    } catch {
      database = 'down';
    }
    const estanteOk = await estante.health();
    const ok = database === 'ok';

    res.status(ok ? 200 : 503).json({
      status: ok ? (estanteOk ? 'ok' : 'degraded') : 'down',
      service: 'ms-social',
      database,
      database_provider: config.databaseProvider,
      ms_estante: estanteOk ? 'ok' : 'down',
      time: new Date().toISOString(),
    });
  });

  // Daqui para baixo, tudo exige token
  app.use('/follows', requireAuth, followsRouter);
  app.use('/feed', requireAuth, feedRouter);
  app.use('/recommendations', requireAuth, recommendationsRouter);
  app.use('/compatibility', requireAuth, compatibilityRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
