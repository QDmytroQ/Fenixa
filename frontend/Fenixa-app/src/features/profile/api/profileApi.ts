import { http } from '../../../shared/api/http'
import type { AppSettings, CompleteOnboardingRequest, LanguagePairsResponse } from '../types'

export const profileApi = {
  getAppSettings: () => http.get<AppSettings>('/profile/app-settings'),
  completeOnboarding: (data: CompleteOnboardingRequest) => http.post('/profile/onboarding/complete', data),
  getLanguagePairs: () => http.get<LanguagePairsResponse>('/profile/language-pairs'),
  createLanguagePair: (learningLanguage: string, translationLanguage: string) => http.post<LanguagePairsResponse>('/profile/language-pairs', { learningLanguage, translationLanguage }),
  setCurrentLanguagePair: (languagePairId: string) => http.patch<LanguagePairsResponse>('/profile/language-pairs/current', { languagePairId }),
}
