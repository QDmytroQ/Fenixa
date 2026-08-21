import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react'
import { useAppSettings } from '../profile/AppSettingsProvider'
import { authApi } from './api/authApi'
import type { AuthState, ServerAuthState } from './types'

interface AuthContextValue {
  status: AuthState
  restoreSession: () => Promise<ServerAuthState>
  applyAuthState: (state: ServerAuthState) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const { clearAppSettings, loadAppSettings } = useAppSettings()
  const [status, setStatus] = useState<AuthState>('loading')
  const didBootstrap = useRef(false)

  const clearLocalSession = useCallback(() => {
    clearAppSettings()
  }, [clearAppSettings])

  const hydrateAuthenticatedSession = useCallback(async () => {
    await loadAppSettings()
  }, [loadAppSettings])

  const applyAuthState = useCallback(async (state: ServerAuthState) => {
    if (state !== 'authenticated') {
      clearLocalSession()
      setStatus(state)
      return
    }

    try {
      await hydrateAuthenticatedSession()
    } catch { /* Auth state remains valid when profile data is temporarily unavailable. */ }

    setStatus('authenticated')
  }, [clearLocalSession, hydrateAuthenticatedSession])

  const restoreSession = useCallback(async () => {
    const response = await authApi.restore()
    await applyAuthState(response.data.state)
    return response.data.state
  }, [applyAuthState])

  const signOut = useCallback(async () => {
    try {
      const response = await authApi.logout()
      await applyAuthState(response.data.state)
    } catch {
      clearLocalSession()
      setStatus('unauthenticated')
    }
  }, [applyAuthState, clearLocalSession])

  useEffect(() => {
    if (didBootstrap.current) return
    didBootstrap.current = true
    void restoreSession().catch(() => {
      clearLocalSession()
      setStatus('unauthenticated')
    })
  }, [clearLocalSession, restoreSession])

  const value = useMemo(
    () => ({ status, restoreSession, applyAuthState, signOut }),
    [applyAuthState, restoreSession, signOut, status],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
