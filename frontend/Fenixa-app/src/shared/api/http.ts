import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { AuthRequestQueue } from './authRequestQueue'

declare module 'axios' {
  export interface AxiosRequestConfig { skipAuthRecovery?: boolean; _retriedAfterRefresh?: boolean }
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api/v1',
  withCredentials: true,
})

const authQueue = new AuthRequestQueue()
let redirectingToLogin = false

function redirectToLogin() {
  if (redirectingToLogin || window.location.pathname === '/login') return
  redirectingToLogin = true
  window.location.assign('/login')
}

async function refreshAccessToken() {
  await http.post('/identity/sessions/current/refresh', undefined, { skipAuthRecovery: true })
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

http.interceptors.request.use((config: InternalAxiosRequestConfig) => config)

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)

    logApiError(error)
    if (error.response?.status !== 401 || !error.config) return Promise.reject(error)

    const config = error.config
    if (config.skipAuthRecovery || config._retriedAfterRefresh) return Promise.reject(error)

    config._retriedAfterRefresh = true
    try {
      return await authQueue.retry(config, http.request, refreshAccessToken)
    } catch (refreshError) {
      redirectToLogin()
      return Promise.reject(refreshError)
    }
  },
)
