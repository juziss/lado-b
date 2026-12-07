import { config } from '../config.js';
import { HttpError } from '../errors.js';

/** Cliente HTTP do ms-estante (dono de usuários, discos e opiniões). */

export interface EstanteUser {
  id: number;
  name: string;
  email?: string;
  avatar_url?: string | null;
}

export interface Taste {
  user_id: number;
  name: string;
  discs_count: number;
  artists: string[];
  genres: string[];
}

export interface DeezerAlbum {
  id: number;
  title: string;
  artist: string;
  cover: string | null;
  cover_big: string | null;
}

export interface Opinion {
  id: number;
  user_id: number;
  disc_id: number;
  text: string;
  user?: EstanteUser;
  disc?: Record<string, unknown>;
  created_at: string;
}

type RequestOptions = { token?: string; internal?: boolean };

async function request<T>(path: string, { token, internal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (internal) headers['X-Internal-Token'] = config.internalToken;

  let res: Response;
  try {
    res = await fetch(`${config.estanteUrl}/api${path}`, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new HttpError(502, 'ms-estante indisponível.');
  }

  if (res.status === 401) throw new HttpError(401, 'Token inválido ou expirado.');
  if (res.status === 404) throw new HttpError(404, 'Recurso não encontrado no ms-estante.');
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new HttpError(res.status >= 500 ? 502 : res.status, body?.message ?? 'Erro no ms-estante.');
  }

  return (await res.json()) as T;
}

const ids = (list: number[]) => [...new Set(list)].join(',');

export const estante = {
  /** Valida o token do usuário e devolve quem é. */
  me: (token: string) => request<EstanteUser>('/auth/me', { token }),

  /** Busca o álbum no Deezer via ms-estante, usando o token do próprio usuário. */
  deezerAlbum: (albumId: number, token: string) => request<DeezerAlbum>(`/deezer/albums/${albumId}`, { token }),

  taste: (userId: number) => request<Taste>(`/internal/users/${userId}/taste`, { internal: true }),

  async users(userIds: number[]): Promise<EstanteUser[]> {
    if (userIds.length === 0) return [];
    const res = await request<{ data: EstanteUser[] }>(`/internal/users?ids=${ids(userIds)}`, { internal: true });
    return res.data;
  },

  async opinions(userIds: number[], limit: number): Promise<Opinion[]> {
    if (userIds.length === 0) return [];
    return request<Opinion[]>(`/internal/opinions?user_ids=${ids(userIds)}&limit=${limit}`, { internal: true });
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

/** Junta o nome dos usuários (vindo do ms-estante) a uma lista de ids. */
export async function withUsers<T extends { user_id: number }>(rows: T[]): Promise<(T & { user: EstanteUser | null })[]> {
  const users = await estante.users(rows.map((r) => r.user_id));
  const byId = new Map(users.map((u) => [u.id, u]));
  return rows.map((r) => ({ ...r, user: byId.get(r.user_id) ?? null }));
}
