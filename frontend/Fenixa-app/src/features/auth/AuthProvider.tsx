import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { studyApi } from '../study/api/studyApi'
import type { LearningProgressSummary } from '../study/types'
import { authApi } from './api/authApi'

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'
interface AuthContextValue {
  status: AuthStatus
  progressSummary: LearningProgressSummary | null
  authenticate: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const refreshBeforeExpiryMs = 14 * 60 * 1000

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [progressSummary, setProgressSummary] = useState<LearningProgressSummary | null>(null)

  const loadLearningProgressSummary = useCallback(async () => {
    const response = await studyApi.getLearningProgressSummary()
    setProgressSummary(response.data)
    setStatus('authenticated')
  }, [])

  const authenticate = useCallback(async () => {
    await loadLearningProgressSummary()
  }, [loadLearningProgressSummary])

  const signOut = useCallback(async () => {
    try { await authApi.logout() } finally { setProgressSummary(null); setStatus('unauthenticated') }
  }, [])

  useEffect(() => {
    let alive = true
    const bootstrap = async () => {
      try {
        await loadLearningProgressSummary()
      } catch {
        try {
          await authApi.refresh()
          await loadLearningProgressSummary()
        } catch {
          if (alive) { setProgressSummary(null); setStatus('unauthenticated') }
        }
      }
    }
    void bootstrap()
    return () => { alive = false }
  }, [loadLearningProgressSummary])

  useEffect(() => {
    if (status !== 'authenticated') return
    const timer = window.setInterval(() => {
      void authApi.refresh().catch(() => { setProgressSummary(null); setStatus('unauthenticated') })
    }, refreshBeforeExpiryMs)
    return () => window.clearInterval(timer)
  }, [status])

  const value = useMemo(
    () => ({ status, progressSummary, authenticate, signOut }),
    [authenticate, progressSummary, signOut, status],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
