import { http } from '../../../shared/api/http'
import type { LearningProgressSummary } from '../types'

export const studyApi = {
  getLearningProgressSummary: (activeLanguagePair: string) => http.get<LearningProgressSummary>(
    '/study/learning-progress-summary',
    { params: { activeLanguagePair } },
  ),
}
