export interface LearningProgressSummary {
  toRepeatToday: number
  inLearning: number
  wellMastered: number
}

/** Values are serialized as strings by the Study API. */
export type CardDirection = 'FrontToBack' | 'BackToFront'
export type ReviewRating = 'Again' | 'Hard' | 'Good' | 'Easy'
export type ExerciseType = 'flashcard' | 'fillInTheBlank' | 'matchWords' | 'writeWord'

export interface BaseExerciseDto {
  type: ExerciseType
  cardIds: string[]
  direction?: CardDirection
  isFsrsTarget: boolean
}

export interface FlashcardExerciseDto extends BaseExerciseDto {
  type: 'flashcard'
  frontText: string
  backText: string
  contextExample: string
  direction: CardDirection
  audioUrl: string
  imageUrl: string
}

export interface FillInTheBlankExerciseDto extends BaseExerciseDto {
  type: 'fillInTheBlank'
  sentenceWithBlank: string
  wordToInsert: string
  translation: string
  imageUrl: string
}

export interface MatchItemDto {
  cardId: string
  text: string
}

export interface MatchWordsExerciseDto extends BaseExerciseDto {
  type: 'matchWords'
  prompts: MatchItemDto[]
  targets: MatchItemDto[]
}

export interface WriteWordExerciseDto extends BaseExerciseDto {
  type: 'writeWord'
  promptText: string
  targetWord: string
  audioUrl: string
  imageUrl: string
}

export type StudyExercise =
  | FlashcardExerciseDto
  | FillInTheBlankExerciseDto
  | MatchWordsExerciseDto
  | WriteWordExerciseDto

export interface StudySessionResponse {
  cards: StudyExercise[]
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
