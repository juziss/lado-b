import { config } from '../config.js';
import { HttpError } from '../errors.js';

/** Cliente HTTP do ms-estante (dono dos usuários). Mesmo padrão do ms-social. */

export interface EstanteUser {
  id: number;
  name: string;
  email?: string;
  avatar_url?: string | null;
}

type RequestOptions = { token?: string; internal?: boolean };

async function request<T>(path: string, { token, internal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (internal) headers['X-Internal-Token'] = config.internalToken;

  let res: Response;
  try {
    res = await fetch(`${config.estanteUrl}/api${path}`, { headers, signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new HttpError(502, 'ms-estante indisponível.');
  }

  if (res.status === 401) throw new HttpError(401, 'Token inválido ou expirado.');
  if (!res.ok) throw new HttpError(502, 'Erro no ms-estante.');

  return (await res.json()) as T;
}

export const estante = {
  /** Valida o token do usuário e devolve quem é (com e-mail, que vai para o cadastro no Asaas). */
  me: (token: string) => request<EstanteUser>('/auth/me', { token }),

  async users(userIds: number[]): Promise<EstanteUser[]> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return [];
    const res = await request<{ data: EstanteUser[] }>(`/internal/users?ids=${ids.join(',')}`, { internal: true });
    return res.data;
  },

  async health(): Promise<boolean> {
    try {
      const res = await fetch(`${config.estanteUrl}/health`, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch {
      return false;
    }
  },
};
