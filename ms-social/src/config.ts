function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(env('PORT', '3000')),
  databaseUrl: env('DATABASE_URL', 'postgres://ladob:ladob@localhost:5433/ladob_social'),
  estanteUrl: env('ESTANTE_URL', 'http://localhost:8000').replace(/\/$/, ''),
  internalToken: env('INTERNAL_API_TOKEN', 'dev-local-token'),
  /** Fuso usado para decidir em que semana estamos (semana começa na segunda). */
  timezone: env('WEEK_TIMEZONE', 'America/Sao_Paulo'),
  /** Quanto tempo (ms) um token validado fica em cache antes de consultar o ms-estante de novo. */
  authCacheMs: Number(env('AUTH_CACHE_MS', '60000')),
  seedDemo: env('SEED_DEMO', 'true') === 'true',
} as const;
