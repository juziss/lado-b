import { api } from '../lib/api'
import type { Compatibility, FollowRow, FollowStatus, Opinion, Recommendation, RecommendationWeek } from '../lib/types'

const base = '/social'

/** Chamadas ao ms-social (Node). */
export const socialApi = {
  follow: (userId: number) => api.post(`${base}/follows/${userId}`),
  unfollow: (userId: number) => api.delete(`${base}/follows/${userId}`),
  following: () => api.get<{ data: FollowRow[] }>(`${base}/follows/following`).then((r) => r.data.data),
  followers: () => api.get<{ data: FollowRow[] }>(`${base}/follows/followers`).then((r) => r.data.data),
  followStatus: (userId: number) =>
    api.get<FollowStatus>(`${base}/follows/status/${userId}`).then((r) => r.data),

  feed: (limit = 30) =>
    api.get<{ data: Opinion[]; following_count: number }>(`${base}/feed`, { params: { limit } }).then((r) => r.data),

  recommend: (body: { deezer_album_id: number; note?: string }) =>
    api.post<Recommendation>(`${base}/recommendations`, body).then((r) => r.data),
  myCurrentRecommendation: () =>
    api
      .get<{ week_start: string; data: Recommendation | null }>(`${base}/recommendations/me/current`)
      .then((r) => r.data),
  removeMyCurrentRecommendation: () => api.delete(`${base}/recommendations/me/current`),
  friendsRecommendations: (week?: string) =>
    api
      .get<{ week_start: string; data: Recommendation[] }>(`${base}/recommendations/friends`, { params: { week } })
      .then((r) => r.data),
  /** Semanas anteriores (minhas e de quem eu sigo), agrupadas por semana. */
  recommendationsHistory: (weeks = 8) =>
    api
      .get<{ current_week: string; from_week: string; data: RecommendationWeek[] }>(`${base}/recommendations/history`, {
        params: { weeks },
      })
      .then((r) => r.data),
  userRecommendations: (userId: number) =>
    api.get<{ data: Recommendation[] }>(`${base}/recommendations/users/${userId}`).then((r) => r.data.data),

  compatibility: (userId: number) =>
    api.get<Compatibility>(`${base}/compatibility/${userId}`).then((r) => r.data),
}
