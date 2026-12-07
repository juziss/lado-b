function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

const databaseUrl = env('DATABASE_URL', 'postgres://ladob:ladob@localhost:5433/ladob_social');

/** Banco gerenciado no Supabase? (host *.supabase.co ou *.pooler.supabase.com) */
const isSupabase = /\.supabase\.(co|com)/i.test(databaseUrl);

export const config = {
  port: Number(env('PORT', '3000')),
  databaseUrl,
  /** 'supabase' quando o DATABASE_URL aponta para o Postgres do Supabase; senão 'local'. */
  databaseProvider: isSupabase ? 'supabase' : 'local',
  /** O Supabase exige TLS. Pode forçar com DATABASE_SSL=true/false. */
  databaseSsl: env('DATABASE_SSL', isSupabase ? 'true' : 'false') === 'true',
  /** O pooler gratuito do Supabase aceita poucas conexões: 5 por padrão lá, 10 no local. */
  databasePoolMax: Number(env('DATABASE_POOL_MAX', isSupabase ? '5' : '10')),
  estanteUrl: env('ESTANTE_URL', 'http://localhost:8000').replace(/\/$/, ''),
  internalToken: env('INTERNAL_API_TOKEN', 'dev-local-token'),
  /** Fuso usado para decidir em que semana estamos (semana começa na segunda). */
  timezone: env('WEEK_TIMEZONE', 'America/Sao_Paulo'),
  /** Quanto tempo (ms) um token validado fica em cache antes de consultar o ms-estante de novo. */
  authCacheMs: Number(env('AUTH_CACHE_MS', '60000')),
  seedDemo: env('SEED_DEMO', 'true') === 'true',
} as const;
