import { http } from '../../../shared/api/http'
import type {
  CardReviewItem,
  LearningProgressSummary,
  ReviewCardsResponse,
  StudySessionResponse,
} from '../types'

export const studyApi = {
  getLearningProgressSummary: (activeLanguagePair: string) => http.get<LearningProgressSummary>(
    '/study/learning-progress-summary',
    { params: { activeLanguagePair } },
  ),
  getStudySession: (activeLanguagePair: string, maxCards = 12) => http.get<StudySessionResponse>(
    '/study/sessions',
    { params: { activeLanguagePair, maxCards } },
  ),
  reviewCards: (reviews: CardReviewItem[]) => http.post<ReviewCardsResponse>('/study/reviews', { reviews }),
}
