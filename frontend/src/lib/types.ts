// Formatos devolvidos pelos microsserviços (via gateway).

export interface User {
  id: number
  name: string
  email?: string
  /** Foto de perfil no Supabase Storage */
  avatar_url?: string | null
  discs_count?: number
  opinions_count?: number
  created_at?: string
}

export interface AuthResponse {
  token: string
  token_type: 'Bearer'
  user: User
}

export interface Paginated<T> {
  data: T[]
  meta?: { current_page: number; last_page: number; total: number; per_page: number }
}

// ---------- Deezer (via ms-estante) ----------
export interface DeezerAlbumSummary {
  id: number
  title: string
  artist: string
  artist_id: number
  cover: string | null
  cover_big: string | null
  nb_tracks: number | null
  record_type: string | null
  explicit: boolean
}

export interface Track {
  id: number
  title: string
  duration: number
  track_position: number | null
  preview: string | null
  artist: string | null
}

export interface DeezerAlbum extends DeezerAlbumSummary {
  genres: string[]
  release_date: string | null
  label: string | null
  duration: number | null
  tracks: Track[]
}

// ---------- Estante ----------
export interface Disc {
  id: number
  user_id: number
  deezer_album_id: number
  title: string
  artist: string
  genre: string | null
  cover_url: string | null
  rating: number | null
  favorite: boolean
  opinions_count?: number
  user?: User
  created_at: string
  updated_at: string
}

export interface Opinion {
  id: number
  user_id: number
  disc_id: number
  text: string
  user?: User
  disc?: Disc
  created_at: string
  updated_at: string
}

// ---------- Social ----------
export interface FollowRow {
  user_id: number
  since: string
  user: User | null
}

export interface FollowStatus {
  user_id: number
  followers: number
  following: number
  i_follow: boolean
  follows_me: boolean
}

export interface Recommendation {
  id: number
  user_id: number
  deezer_album_id: number
  title: string
  artist: string
  cover_url: string | null
  note: string | null
  week_start: string
  user?: User | null
}

export interface RecommendationWeek {
  week_start: string
  recommendations: Recommendation[]
}

export interface JaccardResult {
  common: string[]
  common_count: number
  union_count: number
  index: number
}

// ---------- Pagamentos (ms-pagamentos + Asaas) ----------
export type FormaPagamento = 'PIX' | 'CREDIT_CARD'

export type SituacaoDoacao = 'pendente' | 'paga' | 'vencida' | 'estornada' | 'cancelada' | 'em_analise'

export interface Doacao {
  id: number
  valor: number
  mensagem: string | null
  /** status cru do Asaas: PENDING, RECEIVED, RECEIVED_IN_CASH... */
  status: string
  situacao: SituacaoDoacao
  forma_pagamento: FormaPagamento
  asaas_payment_id: string
  invoice_url: string | null
  pago_em: string | null
  created_at: string
  pix: { payload: string; qrcode_base64: string | null; expira_em: string | null } | null
  sandbox: boolean
  aviso?: string | null
}

export interface Apoiador {
  user_id: number
  total: number
  doacoes: number
  ultima_mensagem: string | null
  user: User | null
}

export interface Compatibility {
  users: { id: number; name: string; discs_count: number }[]
  score: number
  artists: JaccardResult
  genres: JaccardResult
  weights: { artists: number; genres: number }
  method: string
}
