export interface AuthCredentials {
  email: string
  password: string
}

export interface RegisterCredentials extends AuthCredentials {
  username: string
}

export interface VerifyOtpRequest {
  otpCode: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
  confirmNewPassword: string
}

export type AuthErrorCode =
  | 'InvalidCredentials'
  | 'InvalidOtpCode'
  | 'InvalidCurrentPassword'

export interface ApiErrorPayload {
  code: string
  message: string
}

export interface ValidationProblemDetailsPayload {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string[]>
}

export type AuthState =
  | 'loading'
  | 'unauthenticated'
  | 'requires_verification'
  | 'requires_2fa'
  | 'authenticated'

export type ServerAuthState = Exclude<AuthState, 'loading'>

export interface AuthStateResponse {
  state: ServerAuthState
}
