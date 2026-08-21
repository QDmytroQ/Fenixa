import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { useAppSettings } from '../profile/AppSettingsProvider'
import { studyApi } from './api/studyApi'
import type { LearningProgressSummary } from './types'

interface StudyContextValue {
  progressSummary: LearningProgressSummary | null
  refreshProgressSummary: (activeLanguagePair: string) => Promise<void>
}

const StudyContext = createContext<StudyContextValue | null>(null)

export function StudyProvider({ children }: PropsWithChildren) {
  const { status } = useAuth()
  const { appSettings } = useAppSettings()
  const [progressSummary, setProgressSummary] = useState<LearningProgressSummary | null>(null)

  const refreshProgressSummary = useCallback(async (activeLanguagePair: string) => {
    try {
      const response = await studyApi.getLearningProgressSummary(activeLanguagePair)
      setProgressSummary(response.data)
    } catch {
      setProgressSummary(null)
    }
  }, [])

  useEffect(() => {
    if (status !== 'authenticated' || !appSettings?.isOnboardingCompleted || !appSettings.activeLanguagePair) {
      setProgressSummary(null)
      return
    }

    void refreshProgressSummary(appSettings.activeLanguagePair)
  }, [appSettings?.activeLanguagePair, appSettings?.isOnboardingCompleted, refreshProgressSummary, status])

  const value = useMemo(
    () => ({ progressSummary, refreshProgressSummary }),
    [progressSummary, refreshProgressSummary],
  )

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
}

export function useStudy() {
  const context = useContext(StudyContext)
  if (!context) throw new Error('useStudy must be used within StudyProvider')
  return context
}
