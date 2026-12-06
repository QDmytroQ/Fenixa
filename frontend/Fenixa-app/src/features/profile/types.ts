export type ThemeMode = 'system' | 'light' | 'dark'

export interface AppSettings {
  userId: string
  timezone: string
  theme: ThemeMode
  appLanguage: string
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
  appLanguage: string
  theme: ThemeMode
  timezone: string
  dailyReminderTime: string
}

export interface UpdateSettingsRequest {
  timezone?: string
  theme?: ThemeMode
  appLanguage?: string
  activeLanguagePair?: string
  dailyReminderTime?: string
}

export interface LanguagePair {
  id: string
  learningLanguage: string
  translationLanguage: string
}

export interface LanguagePairsResponse {
  activeLanguagePair: string
  items: LanguagePair[]
}

export interface CreateLanguagePairRequest {
  learningLanguage: string
  translationLanguage: string
}

export interface SetCurrentLanguagePairRequest {
  languagePairId: string
}
