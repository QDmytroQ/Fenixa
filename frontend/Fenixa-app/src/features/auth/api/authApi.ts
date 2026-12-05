import { http } from '../../../shared/api/http'
import type { AuthCredentials, AuthStateResponse, ChangePasswordRequest, RegisterCredentials } from '../types'

const unauthenticatedRequest = { skipAuthRecovery: true }

export const authApi = {
  login: (data: AuthCredentials) => http.post<AuthStateResponse>('/identity/sessions', data, unauthenticatedRequest),
  register: (data: RegisterCredentials) => http.post<AuthStateResponse>('/identity/users', data, unauthenticatedRequest),
  confirmEmail: (otpCode: string) => http.post<AuthStateResponse>('/identity/email-verifications', { otpCode }, unauthenticatedRequest),
  verifyTwoFactor: (otpCode: string) => http.post<AuthStateResponse>('/identity/two-factor-verifications', { otpCode }, unauthenticatedRequest),
  logout: () => http.delete<AuthStateResponse>('/identity/sessions/current', unauthenticatedRequest),
  restore: () =>
    http.post<AuthStateResponse>('/identity/sessions/current/restore', undefined, {
      skipAuthRecovery: true,
      skipGlobalErrorToast: true,
    }),
  requestPasswordReset: (email: string) => http.post('/identity/email-verifications', { email }, unauthenticatedRequest),
  changePassword: (data: ChangePasswordRequest) =>
    http.put<AuthStateResponse>('/identity/users/me/password', data, { skipGlobalErrorToast: true }),
}
