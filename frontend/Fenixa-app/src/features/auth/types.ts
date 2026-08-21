export interface AuthCredentials { email: string; password: string }
export interface RegisterCredentials extends AuthCredentials { username: string }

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
