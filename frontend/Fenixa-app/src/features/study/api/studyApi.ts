import { http } from '../../../shared/api/http'
import type { CardReviewItem, LearningProgressSummary, StudySessionResponse } from '../types'

export const studyApi = {
  getLearningProgressSummary: (activeLanguagePair: string) => http.get<LearningProgressSummary>(
    '/study/learning-progress-summary',
    { params: { activeLanguagePair } },
  ),
  getStudySession: (activeLanguagePair: string, maxCards = 20) => http.get<StudySessionResponse>(
    '/study/sessions',
    { params: { activeLanguagePair, maxCards } },
  ),
  reviewCards: (reviews: CardReviewItem[]) => http.post('/study/reviews', { reviews }),
}
