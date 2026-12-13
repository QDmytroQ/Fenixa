import { http } from '../../../shared/api/http'
import type {
  AppSettings,
  CompleteOnboardingRequest,
  LanguagePairsResponse,
  SupportedLanguage,
  UpdateSettingsRequest,
  UserSettings,
} from '../types'

export const profileApi = {
  getAppSettings: () => http.get<AppSettings>('/profile/app-settings'),
  getUserSettings: () => http.get<UserSettings>('/profile/settings'),
  updateSettings: (data: UpdateSettingsRequest) => http.put('/profile/settings', data),
  completeOnboarding: (data: CompleteOnboardingRequest) =>
    http.post('/profile/onboarding/complete', data, { skipGlobalErrorToast: true }),
  getLanguagePairs: () => http.get<LanguagePairsResponse>('/profile/language-pairs'),
  createLanguagePair: (learningLanguage: SupportedLanguage, translationLanguage: SupportedLanguage) =>
    http.post<LanguagePairsResponse>('/profile/language-pairs', { learningLanguage, translationLanguage }),
  setCurrentLanguagePair: (languagePairId: string) =>
    http.patch<LanguagePairsResponse>('/profile/language-pairs/current', { languagePairId }),
}
