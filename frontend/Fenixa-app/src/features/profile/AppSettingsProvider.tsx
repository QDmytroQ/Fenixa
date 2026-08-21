import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { profileApi } from './api/profileApi'
import type { AppSettings, CompleteOnboardingRequest, LanguagePair, LanguagePairsResponse } from './types'

const storageKey = 'fenixa.app-settings'

interface AppSettingsContextValue {
  appSettings: AppSettings | null
  languagePairs: LanguagePair[]
  loadAppSettings: () => Promise<AppSettings>
  completeOnboarding: (data: CompleteOnboardingRequest) => Promise<void>
  setCurrentLanguagePair: (languagePairId: string) => Promise<void>
  createLanguagePair: (learningLanguage: string, translationLanguage: string) => Promise<void>
  clearAppSettings: () => void
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null)

function readCachedAppSettings() {
  try {
    const cached = localStorage.getItem(storageKey)
    if (!cached) return null

    const settings = JSON.parse(cached) as AppSettings
    if (!settings.userId || !settings.isOnboardingCompleted) {
      localStorage.removeItem(storageKey)
      return null
    }

    return settings
  } catch {
    localStorage.removeItem(storageKey)
    return null
  }
}

function applyTheme(theme: AppSettings['theme'] | undefined) {
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', theme === 'dark' || (theme ?? 'system') === 'system' && systemPrefersDark)
}

export function AppSettingsProvider({ children }: PropsWithChildren) {
  const [appSettings, setAppSettings] = useState<AppSettings | null>(readCachedAppSettings)
  const [languagePairs, setLanguagePairs] = useState<LanguagePair[]>([])

  const saveAppSettings = useCallback((settings: AppSettings) => {
    setAppSettings(settings)
    if (settings.isOnboardingCompleted) localStorage.setItem(storageKey, JSON.stringify(settings))
    else localStorage.removeItem(storageKey)
  }, [])

  const clearAppSettings = useCallback(() => {
    setAppSettings(null)
    setLanguagePairs([])
    localStorage.removeItem(storageKey)
  }, [])

  const applyLanguagePairs = useCallback((response: LanguagePairsResponse) => {
    setLanguagePairs(response.items)
    setAppSettings((current) => {
      if (!current) return current
      const next = { ...current, activeLanguagePair: response.activeLanguagePair }
      localStorage.setItem(storageKey, JSON.stringify(next))
      return next
    })
  }, [])

  const loadAppSettings = useCallback(async () => {
    const response = await profileApi.getAppSettings()
    saveAppSettings(response.data)
    if (response.data.isOnboardingCompleted) {
      applyLanguagePairs((await profileApi.getLanguagePairs()).data)
    } else {
      setLanguagePairs([])
    }
    return response.data
  }, [applyLanguagePairs, saveAppSettings])

  const completeOnboarding = useCallback(async (data: CompleteOnboardingRequest) => {
    if (!appSettings) throw new Error('App settings are not loaded')
    await profileApi.completeOnboarding(data)
    saveAppSettings({ ...appSettings, ...data, isOnboardingCompleted: true })
    applyLanguagePairs((await profileApi.getLanguagePairs()).data)
  }, [appSettings, applyLanguagePairs, saveAppSettings])

  const setCurrentLanguagePair = useCallback(async (languagePairId: string) => {
    applyLanguagePairs((await profileApi.setCurrentLanguagePair(languagePairId)).data)
  }, [applyLanguagePairs])

  const createLanguagePair = useCallback(async (learningLanguage: string, translationLanguage: string) => {
    applyLanguagePairs((await profileApi.createLanguagePair(learningLanguage, translationLanguage)).data)
  }, [applyLanguagePairs])

  useEffect(() => {
    applyTheme(appSettings?.theme)
    if (appSettings?.theme !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const updateTheme = () => applyTheme('system')
    media.addEventListener('change', updateTheme)
    return () => media.removeEventListener('change', updateTheme)
  }, [appSettings?.theme])

  const value = useMemo(
    () => ({ appSettings, languagePairs, loadAppSettings, completeOnboarding, setCurrentLanguagePair, createLanguagePair, clearAppSettings }),
    [appSettings, clearAppSettings, completeOnboarding, createLanguagePair, languagePairs, loadAppSettings, setCurrentLanguagePair],
  )

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>
}

export function useAppSettings() {
  const context = useContext(AppSettingsContext)
  if (!context) throw new Error('useAppSettings must be used within AppSettingsProvider')
  return context
}
