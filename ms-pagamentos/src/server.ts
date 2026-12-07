import { createApp } from './app.js';
import { config } from './config.js';
import { migrate, pool } from './db.js';

async function main() {
  await migrate();

  if (!config.asaas.apiKey) {
    console.warn('[ms-pagamentos] ASAAS_API_KEY vazia: as doações respondem 503 até configurar a chave do sandbox.');
  }
  if (!config.asaas.sandbox) {
    console.warn(`[ms-pagamentos] ATENÇÃO: ASAAS_API_URL não é o sandbox (${config.asaas.url}). Cobranças serão reais.`);
  }

  const server = createApp().listen(config.port, () => {
    console.log(`[ms-pagamentos] pronto na porta ${config.port} (Asaas ${config.asaas.sandbox ? 'sandbox' : 'PRODUÇÃO'})`);
  });

  const shutdown = () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('[ms-pagamentos] falha ao iniciar:', err);
  process.exit(1);
});
