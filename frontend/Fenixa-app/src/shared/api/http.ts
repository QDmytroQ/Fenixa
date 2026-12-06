import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { AuthRequestQueue } from './authRequestQueue'
import { showToast } from '../ui/toastStore'
import { extractApiErrorMessage } from '../utils/apiError'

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
  return extractApiErrorMessage(error)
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
