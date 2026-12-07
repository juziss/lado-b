import { api } from '../lib/api'
import type {
  AuthResponse,
  DeezerAlbum,
  DeezerAlbumSummary,
  Disc,
  Opinion,
  Paginated,
  Track,
  User,
} from '../lib/types'

const base = '/estante'

/** Chamadas ao ms-estante (Laravel). */
export const estanteApi = {
  // Autenticação
  register: (body: { name: string; email: string; password: string; password_confirmation: string }) =>
    api.post<AuthResponse>(`${base}/auth/register`, body).then((r) => r.data),
  login: (body: { email: string; password: string }) =>
    api.post<AuthResponse>(`${base}/auth/login`, body).then((r) => r.data),
  logout: () => api.post(`${base}/auth/logout`),
  me: () => api.get<User>(`${base}/auth/me`).then((r) => r.data),

  // Foto de perfil (o ms-estante guarda no Supabase Storage)
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('avatar', file)
    return api.post<User>(`${base}/me/avatar`, form, { timeout: 30000 }).then((r) => r.data)
  },
  removeAvatar: () => api.delete<User>(`${base}/me/avatar`).then((r) => r.data),

  // Deezer
  searchAlbums: (q: string, limit = 24) =>
    api
      .get<{ total: number; data: DeezerAlbumSummary[] }>(`${base}/deezer/search`, { params: { q, limit } })
      .then((r) => r.data),
  album: (id: number) => api.get<DeezerAlbum>(`${base}/deezer/albums/${id}`).then((r) => r.data),
  tracks: (id: number) =>
    api.get<{ data: Track[] }>(`${base}/deezer/albums/${id}/tracks`).then((r) => r.data.data),

  // Estante
  discs: (
    params: { search?: string; favorite?: boolean; sort?: string; per_page?: number; deezer_album_id?: number } = {},
  ) =>
    api
      .get<Paginated<Disc>>(`${base}/discs`, {
        // na query string o Laravel aceita booleanos como 1/0, não "true"/"false"
        params: { ...params, favorite: params.favorite === undefined ? undefined : Number(params.favorite) },
      })
      .then((r) => r.data),
  addDisc: (body: { deezer_album_id: number; rating?: number; favorite?: boolean }) =>
    api.post<Disc>(`${base}/discs`, body).then((r) => r.data),
  updateDisc: (id: number, body: { rating?: number | null; favorite?: boolean; genre?: string | null }) =>
    api.patch<Disc>(`${base}/discs/${id}`, body).then((r) => r.data),
  removeDisc: (id: number) => api.delete(`${base}/discs/${id}`),

  // Opiniões
  opinions: (params: { disc_id?: number; user_id?: number; deezer_album_id?: number } = {}) =>
    api.get<Paginated<Opinion>>(`${base}/opinions`, { params }).then((r) => r.data),
  addOpinion: (body: { disc_id: number; text: string }) =>
    api.post<Opinion>(`${base}/opinions`, body).then((r) => r.data),
  updateOpinion: (id: number, text: string) =>
    api.patch<Opinion>(`${base}/opinions/${id}`, { text }).then((r) => r.data),
  removeOpinion: (id: number) => api.delete(`${base}/opinions/${id}`),

  // Perfis
  users: (search?: string) =>
    api.get<Paginated<User>>(`${base}/users`, { params: { search } }).then((r) => r.data),
  user: (id: number) => api.get<User>(`${base}/users/${id}`).then((r) => r.data),
  userDiscs: (id: number) => api.get<Paginated<Disc>>(`${base}/users/${id}/discs`).then((r) => r.data),
}
