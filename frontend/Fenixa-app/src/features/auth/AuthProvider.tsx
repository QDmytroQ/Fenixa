import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { authApi } from './api/authApi'
import type { CurrentSession } from './types'

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'
interface AuthContextValue { status: AuthStatus; session: CurrentSession | null; authenticate: () => Promise<void>; signOut: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | null>(null)
const refreshBeforeExpiryMs = 14 * 60 * 1000

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [session, setSession] = useState<CurrentSession | null>(null)

  const loadCurrentSession = useCallback(async () => {
    const response = await authApi.currentSession()
    setSession(response.data)
    setStatus('authenticated')
  }, [])

  const authenticate = useCallback(async () => {
    await loadCurrentSession()
  }, [loadCurrentSession])

  const signOut = useCallback(async () => {
    try { await authApi.logout() } finally { setSession(null); setStatus('unauthenticated') }
  }, [])

  useEffect(() => {
    let alive = true
    const bootstrap = async () => {
      try {
        await loadCurrentSession()
      } catch {
        try {
          await authApi.refresh()
          await loadCurrentSession()
        } catch {
          if (alive) { setSession(null); setStatus('unauthenticated') }
        }
      }
    }
    void bootstrap()
    return () => { alive = false }
  }, [loadCurrentSession])

  useEffect(() => {
    if (status !== 'authenticated') return
    const timer = window.setInterval(() => {
      void authApi.refresh().catch(() => { setSession(null); setStatus('unauthenticated') })
    }, refreshBeforeExpiryMs)
    return () => window.clearInterval(timer)
  }, [status])

  const value = useMemo(() => ({ status, session, authenticate, signOut }), [authenticate, session, signOut, status])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
