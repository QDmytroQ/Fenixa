import { http } from '../../../shared/api/http'
import type { AuthCredentials, AuthStateResponse, ChangePasswordRequest, RegisterCredentials } from '../types'

const inlineAuthRequest = { skipAuthRecovery: true, skipGlobalErrorToast: true }

export const authApi = {
  login: (data: AuthCredentials) =>
    http.post<AuthStateResponse>('/identity/sessions', data, inlineAuthRequest),
  register: (data: RegisterCredentials) =>
    http.post<AuthStateResponse>('/identity/users', data, inlineAuthRequest),
  confirmEmail: (otpCode: string) =>
    http.post<AuthStateResponse>('/identity/email-verifications', { otpCode }, inlineAuthRequest),
  verifyTwoFactor: (otpCode: string) =>
    http.post<AuthStateResponse>('/identity/two-factor-verifications', { otpCode }, inlineAuthRequest),
  logout: () =>
    http.delete<AuthStateResponse>('/identity/sessions/current', { skipAuthRecovery: true }),
  restore: () =>
    http.post<AuthStateResponse>('/identity/sessions/current/restore', undefined, {
      skipAuthRecovery: true,
      skipGlobalErrorToast: true,
    }),
  changePassword: (data: ChangePasswordRequest) =>
    http.put<AuthStateResponse>('/identity/users/me/password', data, { skipGlobalErrorToast: true }),
}
