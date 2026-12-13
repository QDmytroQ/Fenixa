export type ThemeMode = 'system' | 'light' | 'dark'

export type SupportedLanguage = 'en' | 'fr' | 'uk'

export interface AppSettings {
  userId: string
  timezone: string
  theme: ThemeMode
  appLanguage: SupportedLanguage | ''
  activeLanguagePair: string
  dailyReminderTime: string
  isOnboardingCompleted: boolean
}

export interface UserSettings extends AppSettings {
  username: string | null
  email: string | null
}

export interface CompleteOnboardingRequest {
  activeLanguagePair: string
  appLanguage: SupportedLanguage
  theme: ThemeMode
  timezone: string
  dailyReminderTime: string
}

export interface UpdateSettingsRequest {
  timezone?: string
  theme?: ThemeMode
  appLanguage?: SupportedLanguage
  activeLanguagePair?: string
  dailyReminderTime?: string
}

export interface LanguagePair {
  id: string
  learningLanguage: SupportedLanguage
  translationLanguage: SupportedLanguage
}

export interface LanguagePairsResponse {
  activeLanguagePair: string
  appLanguage: SupportedLanguage
  items: LanguagePair[]
}

export interface CreateLanguagePairRequest {
  learningLanguage: SupportedLanguage
  translationLanguage: SupportedLanguage
}

export interface SetCurrentLanguagePairRequest {
  languagePairId: string
}
