import type {
  CardDirection,
  FillInTheBlankExercise,
  FlashcardExercise,
  MatchWordsExercise,
  ReviewRating,
  StudyCardDto,
  StudyExercise,
  StudyMode,
  WriteWordExercise,
} from './types'

export const STUDY_MODE_LABEL_KEYS = {
  blitz: 'study.modes.blitz',
  waves: 'study.modes.waves',
  memoryChallenge: 'study.modes.memoryChallenge',
  sprint: 'study.modes.sprint',
} as const satisfies Record<StudyMode, string>

export interface DynamicReinforcementSlot {
  triggerExerciseId: string
  targetExerciseIds: string[]
  candidateCards: StudyCardDto[]
  batchId: string
  mode: StudyMode
}

export interface GeneratedBatch {
  batchId: string
  mode: StudyMode
  exercises: StudyExercise[]
  dynamicSlots: DynamicReinforcementSlot[]
  totalFsrsTargets: number
}

const RATING_PRIORITY: Record<ReviewRating, number> = {
  Again: 0,
  Hard: 1,
  Good: 2,
  Easy: 3,
}

export function getCardRatingKey(cardId: string, direction: CardDirection): string {
  return `${cardId}:${direction}`
}

export function isFamiliarCard(card: StudyCardDto): boolean {
  return card.status !== 'New' && (card.stability ?? 0) >= 2.0
}

export function selectStudyMode(cards: StudyCardDto[], randomFn: () => number = Math.random): StudyMode {
  if (cards.length <= 3) return 'blitz'

  const familiarCount = cards.filter(isFamiliarCard).length
  const familiarRatio = familiarCount / cards.length

  if (familiarRatio < 0.4) {
    return randomFn() < 0.5 ? 'waves' : 'sprint'
  }

  const roll = randomFn()
  if (roll < 1 / 3) return 'waves'
  if (roll < 2 / 3) return 'memoryChallenge'
  return 'sprint'
}

export function canBuildFillInTheBlank(card: StudyCardDto): boolean {
  const front = card.frontText.trim()
  const context = card.contextExample.trim()
  return context.length > 0 && front.length > 0 && context.toLowerCase().includes(front.toLowerCase())
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function buildFlashcardExercise(
  card: StudyCardDto,
  batchId: string,
  mode: StudyMode,
  id: string,
  isFsrsTarget = true,
): FlashcardExercise {
  return {
    id,
    batchId,
    mode,
    type: 'flashcard',
    cardIds: [card.cardId],
    direction: card.direction,
    isFsrsTarget,
    frontText: card.frontText,
    backText: card.backText,
    contextExample: card.contextExample,
    audioUrl: card.audioUrl,
    imageUrl: card.imageUrl,
  }
}

export function buildFillInTheBlankExercise(
  card: StudyCardDto,
  batchId: string,
  mode: StudyMode,
  id: string,
  isFsrsTarget = false,
): FillInTheBlankExercise {
  const front = card.frontText.trim()
  const sentenceWithBlank = front.length > 0
    ? card.contextExample.replace(new RegExp(escapeRegExp(front), 'gi'), '___')
    : card.contextExample

  return {
    id,
    batchId,
    mode,
    type: 'fillInTheBlank',
    cardIds: [card.cardId],
    direction: card.direction,
    isFsrsTarget,
    sentenceWithBlank,
    wordToInsert: card.frontText,
    translation: card.backText,
    audioUrl: card.audioUrl,
    imageUrl: card.imageUrl,
  }
}

export function buildWriteWordExercise(
  card: StudyCardDto,
  batchId: string,
  mode: StudyMode,
  id: string,
  isFsrsTarget = false,
): WriteWordExercise {
  const isBackToFront = card.direction === 'BackToFront'
  return {
    id,
    batchId,
    mode,
    type: 'writeWord',
    cardIds: [card.cardId],
    direction: card.direction,
    isFsrsTarget,
    promptText: isBackToFront ? card.backText : card.frontText,
    targetWord: isBackToFront ? card.frontText : card.backText,
    audioUrl: isBackToFront ? '' : card.audioUrl,
    imageUrl: card.imageUrl,
  }
}

export function buildWrittenReinforcementExercise(
  card: StudyCardDto,
  batchId: string,
  mode: StudyMode,
  id: string,
  isFsrsTarget = false,
): FillInTheBlankExercise | WriteWordExercise {
  return canBuildFillInTheBlank(card)
    ? buildFillInTheBlankExercise(card, batchId, mode, id, isFsrsTarget)
    : buildWriteWordExercise(card, batchId, mode, id, isFsrsTarget)
}

function dedupeCardsById(cards: StudyCardDto[]): StudyCardDto[] {
  const seen = new Set<string>()
  const unique: StudyCardDto[] = []
  for (const card of cards) {
    if (seen.has(card.cardId)) continue
    seen.add(card.cardId)
    unique.push(card)
  }
  return unique
}

export function buildMatchWordsExercise(
  cards: StudyCardDto[],
  batchId: string,
  mode: StudyMode,
  id: string,
): MatchWordsExercise {
  const uniqueCards = dedupeCardsById(cards)
  return {
    id,
    batchId,
    mode,
    type: 'matchWords',
    cardIds: uniqueCards.map((card) => card.cardId),
    isFsrsTarget: false,
    prompts: uniqueCards.map((card) => ({ cardId: card.cardId, text: card.frontText })),
    targets: uniqueCards.map((card) => ({ cardId: card.cardId, text: card.backText })),
  }
}

export function sortCardsByDifficulty(
  cards: StudyCardDto[],
  ratings: ReadonlyMap<string, ReviewRating>,
): StudyCardDto[] {
  return cards
    .map((card, index) => ({ card, index }))
    .sort((left, right) => {
      const leftRating = ratings.get(getCardRatingKey(left.card.cardId, left.card.direction))
      const rightRating = ratings.get(getCardRatingKey(right.card.cardId, right.card.direction))
      const leftPriority = leftRating ? RATING_PRIORITY[leftRating] : 4
      const rightPriority = rightRating ? RATING_PRIORITY[rightRating] : 4
      if (leftPriority !== rightPriority) return leftPriority - rightPriority

      const stabilityDiff = (left.card.stability ?? 0) - (right.card.stability ?? 0)
      if (stabilityDiff !== 0) return stabilityDiff

      return left.index - right.index
    })
    .map((entry) => entry.card)
}

export function resolveDynamicReinforcement(
  slot: DynamicReinforcementSlot,
  ratings: ReadonlyMap<string, ReviewRating>,
): StudyExercise[] {
  const ranked = sortCardsByDifficulty(slot.candidateCards, ratings)
  return slot.targetExerciseIds.map((id, idx) => {
    const card = ranked[idx % ranked.length]
    return buildWrittenReinforcementExercise(card, slot.batchId, slot.mode, id, false)
  })
}

function partitionBalancedGroups(cards: StudyCardDto[], maxGroupSize: number): StudyCardDto[][] {
  if (cards.length <= maxGroupSize) return [cards]

  const groupCount = Math.ceil(cards.length / maxGroupSize)
  const baseSize = Math.floor(cards.length / groupCount)
  const remainder = cards.length % groupCount

  const groups: StudyCardDto[][] = []
  let offset = 0
  for (let i = 0; i < groupCount; i += 1) {
    const size = baseSize + (i < remainder ? 1 : 0)
    groups.push(cards.slice(offset, offset + size))
    offset += size
  }
  return groups
}

function partitionWavesGroups(cards: StudyCardDto[]): StudyCardDto[][] {
  if (cards.length === 5) {
    return [cards.slice(0, 3), cards.slice(3, 5)]
  }
  return partitionBalancedGroups(cards, 4)
}

function partitionSprintRuns(cards: StudyCardDto[]): StudyCardDto[][] {
  return partitionBalancedGroups(cards, 6)
}

function buildMemoryChallengePrimary(
  card: StudyCardDto,
  batchId: string,
  id: string,
): StudyExercise {
  const stability = card.stability ?? 0

  if (card.status === 'New' || stability < 2.0) {
    return buildFlashcardExercise(card, batchId, 'memoryChallenge', id, true)
  }

  if (stability < 7.0) {
    return canBuildFillInTheBlank(card)
      ? buildFillInTheBlankExercise(card, batchId, 'memoryChallenge', id, true)
      : buildFlashcardExercise(card, batchId, 'memoryChallenge', id, true)
  }

  return buildWriteWordExercise(card, batchId, 'memoryChallenge', id, true)
}

export function generateBatchSession(
  cards: StudyCardDto[],
  batchId: string,
  randomFn: () => number = Math.random,
): GeneratedBatch {
  if (cards.length === 0) {
    return {
      batchId,
      mode: 'blitz',
      exercises: [],
      dynamicSlots: [],
      totalFsrsTargets: 0,
    }
  }

  const mode = selectStudyMode(cards, randomFn)
  const exercises: StudyExercise[] = []
  const dynamicSlots: DynamicReinforcementSlot[] = []
  let seq = 0
  const nextId = () => {
    seq += 1
    return `${batchId}-ex-${seq}`
  }

  if (mode === 'blitz') {
    for (const card of cards) {
      exercises.push(buildFlashcardExercise(card, batchId, 'blitz', nextId(), true))
    }
    const uniqueCards = dedupeCardsById(cards)
    if (uniqueCards.length >= 2) {
      exercises.push(buildMatchWordsExercise(uniqueCards, batchId, 'blitz', nextId()))
    } else {
      exercises.push(buildWrittenReinforcementExercise(cards[0], batchId, 'blitz', nextId(), false))
    }
  } else if (mode === 'waves') {
    const groups = partitionWavesGroups(cards)
    const emptyRatings = new Map<string, ReviewRating>()

    for (const group of groups) {
      let lastFlashcardId = ''
      for (const card of group) {
        const flashcard = buildFlashcardExercise(card, batchId, 'waves', nextId(), true)
        exercises.push(flashcard)
        lastFlashcardId = flashcard.id
      }

      const uniqueGroup = dedupeCardsById(group)
      if (uniqueGroup.length >= 2) {
        exercises.push(buildMatchWordsExercise(uniqueGroup, batchId, 'waves', nextId()))
      }

      const initialTarget = sortCardsByDifficulty(group, emptyRatings)[0] ?? group[0]
      const slotId = nextId()
      exercises.push(buildWrittenReinforcementExercise(initialTarget, batchId, 'waves', slotId, false))
      dynamicSlots.push({
        triggerExerciseId: lastFlashcardId,
        targetExerciseIds: [slotId],
        candidateCards: group,
        batchId,
        mode: 'waves',
      })
    }
  } else if (mode === 'memoryChallenge') {
    for (let i = 0; i < cards.length; i += 4) {
      const chunk = cards.slice(i, i + 4)
      for (const card of chunk) {
        exercises.push(buildMemoryChallengePrimary(card, batchId, nextId()))
      }

      let matchCards = dedupeCardsById(chunk)
      if (matchCards.length === 1) {
        const earlierUnique = dedupeCardsById(cards.slice(0, i)).filter(
          (candidate) => candidate.cardId !== matchCards[0].cardId,
        )
        matchCards = [...earlierUnique.slice(0, 3), matchCards[0]]
      }

      if (matchCards.length >= 2) {
        exercises.push(buildMatchWordsExercise(matchCards, batchId, 'memoryChallenge', nextId()))
      } else {
        exercises.push(buildWrittenReinforcementExercise(chunk[0], batchId, 'memoryChallenge', nextId(), false))
      }
    }
  } else {
    const runs = partitionSprintRuns(cards)
    const emptyRatings = new Map<string, ReviewRating>()

    for (const run of runs) {
      let lastFlashcardId = ''
      for (const card of run) {
        const flashcard = buildFlashcardExercise(card, batchId, 'sprint', nextId(), true)
        exercises.push(flashcard)
        lastFlashcardId = flashcard.id
      }

      const uniqueRun = dedupeCardsById(run)
      if (uniqueRun.length >= 2) {
        exercises.push(buildMatchWordsExercise(uniqueRun, batchId, 'sprint', nextId()))
      }

      const writtenCount = Math.min(run.length <= 4 ? 2 : 3, run.length)
      const initialRanked = sortCardsByDifficulty(run, emptyRatings)
      const slotIds: string[] = []
      for (let i = 0; i < writtenCount; i += 1) {
        const slotId = nextId()
        slotIds.push(slotId)
        exercises.push(buildWrittenReinforcementExercise(initialRanked[i], batchId, 'sprint', slotId, false))
      }

      dynamicSlots.push({
        triggerExerciseId: lastFlashcardId,
        targetExerciseIds: slotIds,
        candidateCards: run,
        batchId,
        mode: 'sprint',
      })
    }
  }

  return {
    batchId,
    mode,
    exercises,
    dynamicSlots,
    totalFsrsTargets: exercises.filter((exercise) => exercise.isFsrsTarget).length,
  }
}
