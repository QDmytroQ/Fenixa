export interface AppSettings {
  userId: string
  timezone: string
  theme: 'system' | 'dark'
  appLanguage: string
  activeLanguagePair: string
  dailyReminderTime: string
  isOnboardingCompleted: boolean
}

export interface CompleteOnboardingRequest {
  activeLanguagePair: string
  appLanguage: string
  theme: 'system' | 'dark'
  timezone: string
  dailyReminderTime: string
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
