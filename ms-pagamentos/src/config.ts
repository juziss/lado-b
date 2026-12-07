function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

function optional(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

/**
 * As chaves do Asaas começam com "$aact_". O docker compose trata "$" como variável,
 * então é comum a chave chegar sem o "$" (quando o .env tem '$$aact_...' ou o usuário
 * colou sem). Aqui devolvemos o "$" se ele faltar.
 */
export function normalizeAsaasKey(raw: string | null): string | null {
  if (!raw) return null;
  return raw.startsWith('aact_') ? `$${raw}` : raw;
}

const databaseUrl = env('DATABASE_URL', 'postgres://ladob:ladob@localhost:5433/ladob_social');
const isSupabase = /\.supabase\.(co|com)/i.test(databaseUrl);
const asaasUrl = env('ASAAS_API_URL', 'https://api-sandbox.asaas.com/v3').replace(/\/$/, '');

export const config = {
  port: Number(env('PORT', '3001')),

  databaseUrl,
  databaseProvider: isSupabase ? 'supabase' : 'local',
  databaseSsl: env('DATABASE_SSL', isSupabase ? 'true' : 'false') === 'true',
  databasePoolMax: Number(env('DATABASE_POOL_MAX', isSupabase ? '3' : '5')),

  estanteUrl: env('ESTANTE_URL', 'http://localhost:8000').replace(/\/$/, ''),
  internalToken: env('INTERNAL_API_TOKEN', 'dev-local-token'),
  authCacheMs: Number(env('AUTH_CACHE_MS', '60000')),

  asaas: {
    url: asaasUrl,
    apiKey: normalizeAsaasKey(optional('ASAAS_API_KEY')),
    /** Token que o Asaas manda no cabeçalho "asaas-access-token" de cada webhook. */
    webhookToken: optional('ASAAS_WEBHOOK_TOKEN'),
    /** Só no sandbox liberamos a rota que simula o pagamento. */
    sandbox: asaasUrl.includes('sandbox'),
  },

  /** Fuso usado para a data de vencimento (o Asaas trabalha com datas de Brasília). */
  timezone: env('TIMEZONE', 'America/Sao_Paulo'),
  /** Limites da doação, em reais. */
  minValue: Number(env('DOACAO_MIN', '5')),
  maxValue: Number(env('DOACAO_MAX', '1000')),
} as const;
