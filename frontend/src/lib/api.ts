import axios from 'axios'

/**
 * Cliente HTTP único. Fala só com o gateway:
 *   /api/estante/* -> ms-estante
 *   /api/social/*  -> ms-social
 */

const TOKEN_KEY = 'ladob.token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Disparado quando a API responde 401: o AuthProvider escuta e desloga. */
export const LOGOUT_EVENT = 'ladob:logout'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: { Accept: 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && tokenStorage.get()) {
      tokenStorage.clear()
      window.dispatchEvent(new Event(LOGOUT_EVENT))
    }
    return Promise.reject(error)
  },
)

/** Mensagem legível a partir de um erro da API (Laravel ou Express). */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 429) return 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.'
    if (error.response?.status === 503) return 'Serviço temporariamente indisponível. Tente de novo em instantes.'

    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> | { message: string }[] }
      | undefined

    if (data?.errors) {
      const first = Array.isArray(data.errors)
        ? data.errors[0]?.message
        : Object.values(data.errors)[0]?.[0]
      if (first) return first
    }
    if (data?.message) return data.message
    if (!error.response) return 'Sem conexão com o servidor.'
  }
  return 'Algo deu errado. Tente novamente.'
}
