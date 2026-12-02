import { createApp } from './app.js';
import { config } from './config.js';
import { migrate, pool } from './db.js';
import { seedDemo } from './seed.js';

async function main() {
  await migrate();
  if (config.seedDemo) await seedDemo();

  const server = createApp().listen(config.port, () => {
    console.log(`[ms-social] pronto na porta ${config.port}`);
  });

  const shutdown = () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('[ms-social] falha ao iniciar:', err);
  process.exit(1);
});
