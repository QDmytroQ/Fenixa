export interface LearningProgressSummary {
  toRepeatToday: number
  inLearning: number
  wellMastered: number
}

/** Values are serialized as strings by the Study API. */
export type CardDirection = 'FrontToBack' | 'BackToFront'
export type CardStatus = 'New' | 'Learning' | 'Review' | 'Relearning'
export type ReviewRating = 'Again' | 'Hard' | 'Good' | 'Easy'

/** Backend DTO returned by GET /api/v1/study/sessions. */
export interface StudyCardDto {
  cardId: string
  direction: CardDirection
  frontText: string
  backText: string
  contextExample: string
  audioUrl: string
  imageUrl: string
  status: CardStatus
  stability: number | null
}

export interface StudySessionResponse {
  cards: StudyCardDto[]
}

export interface CardReviewItem {
  cardId: string
  direction: CardDirection
  rating: ReviewRating
}

export interface ReviewCardsRequest {
  reviews: CardReviewItem[]
}

export interface CardReviewResultItem {
  cardId: string
  direction: CardDirection
  nextDue: string
}

export interface ReviewCardsResponse {
  results: CardReviewResultItem[]
}

/** Client-side study modes & generated exercise queue types. */
export type StudyMode = 'blitz' | 'waves' | 'memoryChallenge' | 'sprint'
export type ExerciseType = 'flashcard' | 'fillInTheBlank' | 'matchWords' | 'writeWord'

export interface BaseStudyExercise {
  id: string
  batchId: string
  mode: StudyMode
  type: ExerciseType
  cardIds: string[]
  direction?: CardDirection
  isFsrsTarget: boolean
}

export interface FlashcardExercise extends BaseStudyExercise {
  type: 'flashcard'
  direction: CardDirection
  frontText: string
  backText: string
  contextExample: string
  audioUrl: string
  imageUrl: string
}

export interface FillInTheBlankExercise extends BaseStudyExercise {
  type: 'fillInTheBlank'
  direction: CardDirection
  sentenceWithBlank: string
  wordToInsert: string
  translation: string
  audioUrl: string
  imageUrl: string
}

export interface MatchItem {
  cardId: string
  text: string
}

export interface MatchWordsExercise extends BaseStudyExercise {
  type: 'matchWords'
  isFsrsTarget: false
  prompts: MatchItem[]
  targets: MatchItem[]
}

export interface WriteWordExercise extends BaseStudyExercise {
  type: 'writeWord'
  direction: CardDirection
  promptText: string
  targetWord: string
  audioUrl: string
  imageUrl: string
}

export type StudyExercise =
  | FlashcardExercise
  | FillInTheBlankExercise
  | MatchWordsExercise
  | WriteWordExercise
