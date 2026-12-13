import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { isSupportedLanguage } from '../../shared/constants/languages'
import { i18n } from '../../shared/i18n'
import { profileApi } from './api/profileApi'
import type {
  AppSettings,
  CompleteOnboardingRequest,
  LanguagePair,
  LanguagePairsResponse,
  SupportedLanguage,
  ThemeMode,
  UpdateSettingsRequest,
  UserSettings,
} from './types'

const storageKey = 'fenixa.app-settings'

interface AppSettingsContextValue {
  appSettings: AppSettings | null
  languagePairs: LanguagePair[]
  activeLanguagePair: string | null
  loadAppSettings: () => Promise<AppSettings>
  completeOnboarding: (data: CompleteOnboardingRequest) => Promise<void>
  updateSettings: (data: UpdateSettingsRequest) => Promise<void>
  updateTheme: (theme: ThemeMode) => Promise<void>
  updateAppLanguage: (appLanguage: SupportedLanguage) => Promise<void>
  setCurrentLanguagePair: (languagePairId: string) => Promise<void>
  createLanguagePair: (learningLanguage: SupportedLanguage, translationLanguage: SupportedLanguage) => Promise<void>
  clearAppSettings: () => void
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null)

function getLanguagePairValue(pair: LanguagePair | undefined) {
  return pair ? `${pair.learningLanguage}_${pair.translationLanguage}` : null
}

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

function applyTheme(theme: ThemeMode | undefined) {
  const isDark =
    theme === 'dark'
      ? true
      : theme === 'light'
        ? false
        : window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', isDark)
}

export function AppSettingsProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()
  const [appSettings, setAppSettings] = useState<AppSettings | null>(readCachedAppSettings)
  const [languagePairs, setLanguagePairs] = useState<LanguagePair[]>([])

  const saveAppSettings = useCallback((settings: AppSettings) => {
    setAppSettings(settings)
    if (settings.isOnboardingCompleted) {
      localStorage.setItem(storageKey, JSON.stringify(settings))
      if (isSupportedLanguage(settings.appLanguage) && i18n.language !== settings.appLanguage) {
        void i18n.changeLanguage(settings.appLanguage)
      }
    } else {
      localStorage.removeItem(storageKey)
    }
  }, [])

  const clearAppSettings = useCallback(() => {
    setAppSettings(null)
    setLanguagePairs([])
    localStorage.removeItem(storageKey)
    queryClient.removeQueries({ queryKey: ['userSettings'] })
  }, [queryClient])

  const applyLanguagePairs = useCallback((response: LanguagePairsResponse) => {
    setLanguagePairs(response.items)
    setAppSettings((current) => {
      if (!current) return current
      const next: AppSettings = {
        ...current,
        activeLanguagePair: response.activeLanguagePair || getLanguagePairValue(response.items[0]) || '',
        appLanguage: response.appLanguage,
      }
      if (next.isOnboardingCompleted) {
        localStorage.setItem(storageKey, JSON.stringify(next))
      }
      return next
    })
    if (isSupportedLanguage(response.appLanguage)) {
      void i18n.changeLanguage(response.appLanguage)
    }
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
    await queryClient.invalidateQueries({ queryKey: ['userSettings'] })
  }, [appSettings, applyLanguagePairs, queryClient, saveAppSettings])

  const updateSettings = useCallback(async (data: UpdateSettingsRequest) => {
    await profileApi.updateSettings(data)
    setAppSettings((current) => {
      if (!current) return current
      const next: AppSettings = { ...current, ...data }
      if (next.isOnboardingCompleted) {
        localStorage.setItem(storageKey, JSON.stringify(next))
      }
      return next
    })
    queryClient.setQueryData<UserSettings | undefined>(['userSettings'], (current) =>
      current ? { ...current, ...data } : current,
    )
    if (data.appLanguage && isSupportedLanguage(data.appLanguage)) {
      await i18n.changeLanguage(data.appLanguage)
    }
    await queryClient.invalidateQueries({ queryKey: ['userSettings'] })
  }, [queryClient])

  const updateTheme = useCallback(async (theme: ThemeMode) => {
    await updateSettings({ theme })
  }, [updateSettings])

  const updateAppLanguage = useCallback(async (appLanguage: SupportedLanguage) => {
    await updateSettings({ appLanguage })
  }, [updateSettings])

  const setCurrentLanguagePair = useCallback(async (languagePairId: string) => {
    applyLanguagePairs((await profileApi.setCurrentLanguagePair(languagePairId)).data)
    await queryClient.invalidateQueries({ queryKey: ['userSettings'] })
  }, [applyLanguagePairs, queryClient])

  const createLanguagePair = useCallback(
    async (learningLanguage: SupportedLanguage, translationLanguage: SupportedLanguage) => {
      applyLanguagePairs((await profileApi.createLanguagePair(learningLanguage, translationLanguage)).data)
      await queryClient.invalidateQueries({ queryKey: ['userSettings'] })
    },
    [applyLanguagePairs, queryClient],
  )

  useEffect(() => {
    applyTheme(appSettings?.theme)
    if ((appSettings?.theme ?? 'system') !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = () => applyTheme('system')
    media.addEventListener('change', updateSystemTheme)
    return () => media.removeEventListener('change', updateSystemTheme)
  }, [appSettings?.theme])

  // AppSettings is authoritative; the first owned pair only repairs data created before an active pair was stored.
  const activeLanguagePair = useMemo(
    () => appSettings?.activeLanguagePair || getLanguagePairValue(languagePairs[0]),
    [appSettings?.activeLanguagePair, languagePairs],
  )

  const value = useMemo(
    () => ({
      appSettings,
      languagePairs,
      activeLanguagePair,
      loadAppSettings,
      completeOnboarding,
      updateSettings,
      updateTheme,
      updateAppLanguage,
      setCurrentLanguagePair,
      createLanguagePair,
      clearAppSettings,
    }),
    [
      activeLanguagePair,
      appSettings,
      clearAppSettings,
      completeOnboarding,
      createLanguagePair,
      languagePairs,
      loadAppSettings,
      setCurrentLanguagePair,
      updateAppLanguage,
      updateSettings,
      updateTheme,
    ],
  )

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>
}

export function useAppSettings() {
  const context = useContext(AppSettingsContext)
  if (!context) throw new Error('useAppSettings must be used within AppSettingsProvider')
  return context
}
