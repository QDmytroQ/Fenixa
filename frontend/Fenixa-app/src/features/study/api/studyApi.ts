import { http } from '../../../shared/api/http'
import type { LearningProgressSummary } from '../types'

// Temporary bootstrap language until it is supplied by the user's settings.
const bootstrapTargetLanguage = 'fr'

export const studyApi = {
  getLearningProgressSummary: () => http.get<LearningProgressSummary>(
    '/study/learning-progress-summary',
    { params: { targetLanguage: bootstrapTargetLanguage }, skipAuthRecovery: true },
  ),
}
