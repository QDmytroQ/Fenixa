import axios, { type InternalAxiosRequestConfig } from 'axios'
import { AuthRequestQueue } from './authRequestQueue'

declare module 'axios' {
  export interface AxiosRequestConfig { skipAuthRecovery?: boolean; _retriedAfterRefresh?: boolean }
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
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

http.interceptors.request.use((config: InternalAxiosRequestConfig) => config)

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) return Promise.reject(error)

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
