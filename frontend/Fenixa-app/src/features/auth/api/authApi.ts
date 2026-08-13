import { http } from '../../../shared/api/http'
import type { AuthCredentials, RegisterCredentials } from '../types'

const unauthenticatedRequest = { skipAuthRecovery: true }

export const authApi = {
  login: (data: AuthCredentials) => http.post('/identity/sessions', data, unauthenticatedRequest),
  register: (data: RegisterCredentials) => http.post('/identity/users', data, unauthenticatedRequest),
  logout: () => http.delete('/identity/sessions/current', unauthenticatedRequest),
  refresh: () => http.post('/identity/sessions/current/refresh', undefined, unauthenticatedRequest),
  requestPasswordReset: (email: string) => http.post('/identity/email-verifications', { email }, unauthenticatedRequest),
}
