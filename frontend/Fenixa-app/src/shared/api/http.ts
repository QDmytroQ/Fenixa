import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { AuthRequestQueue } from './authRequestQueue'
import { showToast } from '../ui/toastStore'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuthRecovery?: boolean
    skipGlobalErrorToast?: boolean
    _retriedAfterRestore?: boolean
  }
}

type ServerAuthState = 'unauthenticated' | 'requires_verification' | 'requires_2fa' | 'authenticated'
type AuthStateResponse = { state: ServerAuthState }

class SessionStateError extends Error {}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api/v1',
  withCredentials: true,
})

const authQueue = new AuthRequestQueue()
let redirecting = false
let redirectingToServerError = false

function redirectToAuthState(state: Exclude<ServerAuthState, 'authenticated'>) {
  if (redirecting) return

  const path = state === 'requires_verification'
    ? '/confirm-email'
    : state === 'requires_2fa'
      ? '/two-factor'
      : '/login'

  if (window.location.pathname === path) return
  redirecting = true
  window.location.assign(path)
}

function redirectToServerError() {
  if (redirectingToServerError || window.location.pathname === '/server-error') return
  redirectingToServerError = true
  window.location.assign('/server-error')
}

async function restoreAccessToken() {
  const response = await http.post<AuthStateResponse>('/identity/sessions/current/restore', undefined, {
    skipAuthRecovery: true,
    skipGlobalErrorToast: true,
  })

  if (response.data.state === 'authenticated') return

  redirectToAuthState(response.data.state)
  throw new SessionStateError(`Session is ${response.data.state}`)
}

function logApiError(error: AxiosError) {
  console.error('API request failed', {
    method: error.config?.method?.toUpperCase(),
    url: error.config?.url,
    status: error.response?.status,
    data: error.response?.data,
    headers: error.response?.headers,
    error,
  })
}

function getErrorMessage(error: AxiosError) {
  const data: unknown = error.response?.data

  if (typeof data === 'string' && data.trim()) return data
  if (data && typeof data === 'object') {
    const payload = data as Record<string, unknown>
    if (typeof payload.message === 'string' && payload.message.trim()) return payload.message
    if (typeof payload.detail === 'string' && payload.detail.trim()) return payload.detail
    if (typeof payload.title === 'string' && payload.title.trim()) return payload.title
  }

  switch (error.response?.status) {
    case 400: return 'Некоректний запит. Перевірте введені дані.'
    case 401: return 'Не вдалося авторизуватися. Перевірте введені дані.'
    case 403: return 'У вас немає доступу до цієї дії.'
    case 404: return 'Запитуваний ресурс не знайдено.'
    case 409: return 'Не вдалося виконати дію через конфлікт даних.'
    case 422: return 'Перевірте правильність введених даних.'
    case 429: return 'Забагато запитів. Спробуйте трохи пізніше.'
    default: return error.response ? 'Не вдалося виконати запит. Спробуйте ще раз.' : 'Не вдалося з’єднатися із сервером. Перевірте інтернет-з’єднання.'
  }
}

function isServerError(error: AxiosError) {
  const status = error.response?.status
  return status !== undefined && status >= 500 && status <= 599
}

function isStructuredAuthError(error: AxiosError): boolean {
  if (error.response?.status !== 401) return false
  const data: unknown = error.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  return 'code' in data && typeof data.code === 'string' && data.code.trim().length > 0
}

http.interceptors.request.use((config: InternalAxiosRequestConfig) => config)

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)

    logApiError(error)
    if (isServerError(error)) {
      redirectToServerError()
      return Promise.reject(error)
    }

    if (error.response?.status !== 401 || !error.config) {
      if (!error.config?.skipGlobalErrorToast) showToast(getErrorMessage(error))
      return Promise.reject(error)
    }

    const config = error.config
    if (config.skipAuthRecovery || isStructuredAuthError(error)) {
      if (!config.skipGlobalErrorToast) showToast(getErrorMessage(error))
      return Promise.reject(error)
    }

    if (config._retriedAfterRestore) {
      redirectToAuthState('unauthenticated')
      return Promise.reject(error)
    }

    config._retriedAfterRestore = true
    try {
      return await authQueue.retry(config, http.request, restoreAccessToken)
    } catch (restoreError) {
      if (!(restoreError instanceof SessionStateError) && (!axios.isAxiosError(restoreError) || !isServerError(restoreError))) {
        redirectToAuthState('unauthenticated')
      }
      return Promise.reject(restoreError)
    }
  },
)
