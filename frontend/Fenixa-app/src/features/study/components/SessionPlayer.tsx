import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import {
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  Globe,
  RefreshCw,
  Trophy,
  Undo2,
  Volume2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import defaultWordImage from '../../../assets/default_word_image_icon.webp'
import { i18n } from '../../../shared/i18n'
import { Button } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { Input } from '../../../shared/ui/Input'
import { ThemeToggle } from '../../../shared/ui/ThemeToggle'
import { showToast } from '../../../shared/ui/toastStore'
import { useAppSettings } from '../../profile/AppSettingsProvider'
import { useStudy } from '../StudyProvider'
import { studyApi } from '../api/studyApi'
import type {
  CardReviewItem,
  FillInTheBlankExercise,
  FlashcardExercise as FlashcardExerciseType,
  MatchWordsExercise as MatchWordsExerciseType,
  ReviewRating,
  StudyExercise,
  WriteWordExercise as WriteWordExerciseType,
} from '../types'
import {
  STUDY_MODE_LABEL_KEYS,
  generateBatchSession,
  getCardRatingKey,
  resolveDynamicReinforcement,
  type DynamicReinforcementSlot,
  type GeneratedBatch,
} from '../utils'

const SWIPE_THRESHOLD = 100
const SESSION_BATCH_SIZE = 12

function deterministicWeight(seed: string): number {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function SessionPlayer() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { activeLanguagePair, appSettings, updateTheme } = useAppSettings()
  const { refreshProgressSummary } = useStudy()
  const [exercises, setExercises] = useState<StudyExercise[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [initialLoaded, setInitialLoaded] = useState(false)
  const [initialError, setInitialError] = useState(false)
  const [prefetching, setPrefetching] = useState(false)
  const [prefetchError, setPrefetchError] = useState(false)
  const [flushError, setFlushError] = useState(false)
  const [serverExhausted, setServerExhausted] = useState(false)
  const [reviewSaving, setReviewSaving] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [completed, setCompleted] = useState(0)

  const requestInFlightRef = useRef(false)
  const batchCounterRef = useRef(0)
  const pendingReviewsRef = useRef<CardReviewItem[]>([])
  const reviewPromiseRef = useRef<Promise<boolean> | null>(null)
  const submittedRatingKeysRef = useRef<Set<string>>(new Set())
  const completedExerciseIdsRef = useRef<Set<string>>(new Set())
  const batchRatingsRef = useRef<Map<string, Map<string, ReviewRating>>>(new Map())
  const batchTotalFsrsRef = useRef<Map<string, number>>(new Map())
  const batchCompletedFsrsRef = useRef<Map<string, number>>(new Map())
  const dynamicSlotsByTriggerRef = useRef<Map<string, DynamicReinforcementSlot>>(new Map())
  const pendingPrefetchBatchRef = useRef<string | null>(null)
  const prefetchedBatchIdsRef = useRef<Set<string>>(new Set())
  const serverExhaustedRef = useRef(false)
  const isExitingRef = useRef(false)

  const registerGeneratedBatch = useCallback((generated: GeneratedBatch) => {
    batchTotalFsrsRef.current.set(generated.batchId, generated.totalFsrsTargets)
    batchCompletedFsrsRef.current.set(generated.batchId, 0)
    if (!batchRatingsRef.current.has(generated.batchId)) {
      batchRatingsRef.current.set(generated.batchId, new Map())
    }
    for (const slot of generated.dynamicSlots) {
      dynamicSlotsByTriggerRef.current.set(slot.triggerExerciseId, slot)
    }
  }, [])

  const flushReviews = useCallback(async (force = false): Promise<boolean> => {
    if (reviewPromiseRef.current) {
      await reviewPromiseRef.current
    }
    if (!pendingReviewsRef.current.length) {
      setFlushError(false)
      return true
    }
    if (!force && pendingReviewsRef.current.length < 3) {
      return true
    }

    const run = (async (): Promise<boolean> => {
      let allSucceeded = true
      while (pendingReviewsRef.current.length > 0 && (force || pendingReviewsRef.current.length >= 3)) {
        const batch = pendingReviewsRef.current.splice(0, force ? pendingReviewsRef.current.length : 3)
        setReviewSaving(true)
        try {
          await studyApi.reviewCards(batch)
          setFlushError(false)
        } catch {
          pendingReviewsRef.current.unshift(...batch)
          allSucceeded = false
          setFlushError(true)
          showToast(i18n.t('study.toasts.reviewSaveFailed'))
          break
        } finally {
          setReviewSaving(false)
        }
      }
      return allSucceeded && (!force || pendingReviewsRef.current.length === 0)
    })()

    reviewPromiseRef.current = run
    try {
      return await run
    } finally {
      if (reviewPromiseRef.current === run) {
        reviewPromiseRef.current = null
      }
    }
  }, [])

  const loadInitialSession = useCallback(async () => {
    const pair = activeLanguagePair
    if (!pair || requestInFlightRef.current) return
    requestInFlightRef.current = true
    setLoading(true)
    setInitialError(false)
    try {
      const { data } = await studyApi.getStudySession(pair, SESSION_BATCH_SIZE)
      const cards = data.cards ?? []
      if (cards.length === 0) {
        serverExhaustedRef.current = true
        setServerExhausted(true)
        setExercises([])
      } else {
        batchCounterRef.current += 1
        const batchId = `batch-${batchCounterRef.current}`
        const generated = generateBatchSession(cards, batchId)
        registerGeneratedBatch(generated)
        setExercises(generated.exercises)
      }
    } catch {
      setInitialError(true)
      showToast(i18n.t('study.toasts.loadExercisesFailed'))
    } finally {
      requestInFlightRef.current = false
      setInitialLoaded(true)
      setLoading(false)
    }
  }, [activeLanguagePair, registerGeneratedBatch])

  const prefetchNextBatch = useCallback(async () => {
    const pair = activeLanguagePair
    if (!pair || requestInFlightRef.current || serverExhaustedRef.current) return
    requestInFlightRef.current = true
    setPrefetching(true)
    setPrefetchError(false)
    try {
      const { data } = await studyApi.getStudySession(pair, SESSION_BATCH_SIZE)
      const cards = data.cards ?? []
      if (cards.length === 0) {
        serverExhaustedRef.current = true
        setServerExhausted(true)
      } else {
        batchCounterRef.current += 1
        const batchId = `batch-${batchCounterRef.current}`
        const generated = generateBatchSession(cards, batchId)
        registerGeneratedBatch(generated)
        setExercises((current) => [...current, ...generated.exercises])
      }
    } catch {
      setPrefetchError(true)
      showToast(i18n.t('study.toasts.loadNextFailed'))
    } finally {
      requestInFlightRef.current = false
      setPrefetching(false)
    }
  }, [activeLanguagePair, registerGeneratedBatch])

  const flushAndPrefetchForBatch = useCallback(async (batchId: string) => {
    if (prefetchedBatchIdsRef.current.has(batchId) || serverExhaustedRef.current) {
      await flushReviews(true)
      return
    }

    pendingPrefetchBatchRef.current = batchId
    const flushed = await flushReviews(true)
    if (!flushed) {
      return
    }

    prefetchedBatchIdsRef.current.add(batchId)
    if (pendingPrefetchBatchRef.current === batchId) {
      pendingPrefetchBatchRef.current = null
    }
    await prefetchNextBatch()
  }, [flushReviews, prefetchNextBatch])

  const retryFlushOrPrefetch = useCallback(async () => {
    const pendingBatchId = pendingPrefetchBatchRef.current
    if (pendingBatchId) {
      await flushAndPrefetchForBatch(pendingBatchId)
      return
    }

    const flushed = await flushReviews(true)
    if (flushed && !serverExhaustedRef.current) {
      await prefetchNextBatch()
    }
  }, [flushAndPrefetchForBatch, flushReviews, prefetchNextBatch])

  useEffect(() => {
    if (activeLanguagePair && !initialLoaded) {
      void loadInitialSession()
    }
  }, [activeLanguagePair, initialLoaded, loadInitialSession])

  const finishExercise = useCallback((exercise: StudyExercise, rating: ReviewRating = 'Good') => {
    if (completedExerciseIdsRef.current.has(exercise.id)) return
    completedExerciseIdsRef.current.add(exercise.id)

    if (exercise.isFsrsTarget && exercise.direction && exercise.cardIds[0]) {
      const cardId = exercise.cardIds[0]
      const ratingKey = getCardRatingKey(cardId, exercise.direction)

      let batchRatings = batchRatingsRef.current.get(exercise.batchId)
      if (!batchRatings) {
        batchRatings = new Map()
        batchRatingsRef.current.set(exercise.batchId, batchRatings)
      }
      batchRatings.set(ratingKey, rating)

      const dedupeKey = `${exercise.batchId}:${ratingKey}`
      if (!submittedRatingKeysRef.current.has(dedupeKey)) {
        submittedRatingKeysRef.current.add(dedupeKey)
        pendingReviewsRef.current.push({ cardId, direction: exercise.direction, rating })
      }

      const dynamicSlot = dynamicSlotsByTriggerRef.current.get(exercise.id)
      if (dynamicSlot) {
        const resolved = resolveDynamicReinforcement(dynamicSlot, batchRatings)
        const replacementMap = new Map(resolved.map((item) => [item.id, item]))
        setExercises((prev) => prev.map((item) => replacementMap.get(item.id) ?? item))
      }

      const nextCompleted = (batchCompletedFsrsRef.current.get(exercise.batchId) ?? 0) + 1
      batchCompletedFsrsRef.current.set(exercise.batchId, nextCompleted)
      const totalForBatch = batchTotalFsrsRef.current.get(exercise.batchId) ?? 0

      if (totalForBatch > 0 && nextCompleted >= totalForBatch) {
        void flushAndPrefetchForBatch(exercise.batchId)
      } else if (pendingReviewsRef.current.length >= 3) {
        void flushReviews(false)
      }
    } else if (pendingPrefetchBatchRef.current) {
      void flushAndPrefetchForBatch(pendingPrefetchBatchRef.current)
    }

    setCompleted((value) => value + 1)
    setCurrentIndex((value) => value + 1)
  }, [flushAndPrefetchForBatch, flushReviews])

  const finished = initialLoaded && !initialError && serverExhausted && currentIndex >= exercises.length && !prefetching

  useEffect(() => {
    if (!finished) return
    let cancelled = false
    void (async () => {
      await flushReviews(true)
      if (!cancelled && activeLanguagePair) {
        await refreshProgressSummary(activeLanguagePair)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeLanguagePair, finished, flushReviews, refreshProgressSummary])

  const handleReturnToDashboard = useCallback(async () => {
    if (isExitingRef.current) return
    isExitingRef.current = true
    setIsExiting(true)
    try {
      await flushReviews(true)
      if (activeLanguagePair) {
        await refreshProgressSummary(activeLanguagePair)
      }
    } finally {
      navigate('/')
    }
  }, [activeLanguagePair, flushReviews, navigate, refreshProgressSummary])

  const current = exercises[currentIndex]
  const totalKnown = Math.max(exercises.length, 1)
  const progressPercent = finished
    ? 100
    : exercises.length > 0
      ? Math.min(100, Math.round((currentIndex / totalKnown) * 100))
      : 0

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-slate-50 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-slate-950 dark:bg-slate-950 dark:text-slate-100 sm:px-6">
      <header className="flex items-center gap-3">
        <button
          type="button"
          disabled={isExiting}
          onClick={() => void handleReturnToDashboard()}
          className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          aria-label={t('study.header.backAria')}
        >
          <ArrowLeft className="size-4.5" />
        </button>

        <div
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          role="progressbar"
          aria-label={t('study.header.progressAria')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-300 dark:bg-brand-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          title={t('study.header.completedTitle')}
        >
          <Check className="size-3.5 text-brand-600 dark:text-brand-400" />
          <span>{completed}</span>
        </div>

        {appSettings && (
          <ThemeToggle theme={appSettings.theme} onChange={(theme) => void updateTheme(theme)} />
        )}
      </header>

      <section className="relative flex min-h-0 flex-1 flex-col justify-center py-6 sm:py-8">
        {!activeLanguagePair ? (
          <MissingLanguagePair onBack={() => navigate('/')} />
        ) : loading ? (
          <LoadingCard />
        ) : initialError && exercises.length === 0 ? (
          <SessionRetryCard
            title={t('study.states.initialErrorTitle')}
            description={t('study.states.initialErrorDescription')}
            retrying={loading}
            onRetry={() => void loadInitialSession()}
            onBack={() => void handleReturnToDashboard()}
          />
        ) : finished && completed === 0 ? (
          <EmptySessionCard onBack={() => void handleReturnToDashboard()} />
        ) : finished ? (
          <ResultsCard
            completed={completed}
            saving={reviewSaving || isExiting}
            onBack={() => void handleReturnToDashboard()}
          />
        ) : current ? (
          <>
            <div className="mb-3 flex justify-center">
              <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-900/60 dark:bg-brand-950/60 dark:text-brand-300">
                {t(STUDY_MODE_LABEL_KEYS[current.mode])}
              </span>
            </div>
            <ExerciseRenderer
              key={current.id}
              exercise={current}
              onComplete={finishExercise}
            />
          </>
        ) : (flushError || prefetchError) && !prefetching ? (
          <SessionRetryCard
            title={flushError ? t('study.states.flushErrorTitle') : t('study.states.prefetchErrorTitle')}
            description={
              flushError
                ? t('study.states.flushErrorDescription')
                : t('study.states.prefetchErrorDescription')
            }
            retrying={reviewSaving || prefetching}
            onRetry={() => void retryFlushOrPrefetch()}
            onBack={() => void handleReturnToDashboard()}
          />
        ) : (
          <p className="self-center text-sm font-medium text-slate-500 dark:text-slate-400">
            {t('study.states.loadingNext')}
          </p>
        )}
      </section>
    </main>
  )
}

function ExerciseRenderer({
  exercise,
  onComplete,
}: {
  exercise: StudyExercise
  onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void
}) {
  if (exercise.type === 'flashcard') {
    return <FlashcardExercise exercise={exercise} onComplete={onComplete} />
  }
  if (exercise.type === 'fillInTheBlank') return <FillBlankExercise exercise={exercise} onComplete={onComplete} />
  if (exercise.type === 'matchWords') return <MatchWordsExercise exercise={exercise} onComplete={onComplete} />
  return <WriteWordExercise exercise={exercise} onComplete={onComplete} />
}

function FlashcardExercise({
  exercise,
  onComplete,
}: {
  exercise: FlashcardExerciseType
  onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void
}) {
  const { t } = useTranslation()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-300, 0, 300], [-10, 0, 10])
  const goodOpacity = useTransform(x, [0, SWIPE_THRESHOLD, 220], [0, 0.9, 1], { clamp: true })
  const againOpacity = useTransform(x, [-220, -SWIPE_THRESHOLD, 0], [1, 0.9, 0], { clamp: true })
  const hardOpacity = useTransform(y, [-220, -SWIPE_THRESHOLD, 0], [1, 0.9, 0], { clamp: true })
  const [revealed, setRevealed] = useState(false)
  const [exit, setExit] = useState<'again' | 'good' | 'hard' | null>(null)

  const complete = (action: 'again' | 'good' | 'hard') => {
    if (exit) return
    setExit(action)
    window.setTimeout(
      () => onComplete(exercise, action === 'good' ? 'Good' : action === 'hard' ? 'Hard' : 'Again'),
      175,
    )
  }

  const endDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x >= SWIPE_THRESHOLD) complete('good')
    else if (info.offset.x <= -SWIPE_THRESHOLD) complete('again')
    else if (info.offset.y <= -SWIPE_THRESHOLD) complete('hard')
  }

  const exitAnimation =
    exit === 'good'
      ? { x: 520, opacity: 0 }
      : exit === 'again'
        ? { x: -520, opacity: 0 }
        : exit === 'hard'
          ? { y: -420, opacity: 0 }
          : { x: 0, y: 0, opacity: 1 }

  return (
    <div className="relative mx-auto flex min-h-[28rem] w-full flex-col select-none sm:min-h-[30rem]">
      <StackedCardBackdrop className="inset-x-4 -bottom-2 top-4 opacity-60" />
      <StackedCardBackdrop className="inset-x-2 -bottom-1 top-2 opacity-80" />

      <motion.div
        style={{ opacity: againOpacity }}
        className="pointer-events-none absolute left-1/2 -top-6 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 shadow-sm dark:border-red-900/60 dark:bg-red-950 dark:text-red-300"
      >
        <Undo2 className="size-3.5" />
        <span>{t('study.flashcard.again')}</span>
      </motion.div>

      <motion.div
        style={{ opacity: goodOpacity }}
        className="pointer-events-none absolute left-1/2 -top-6 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm dark:border-emerald-900/60 dark:bg-emerald-950 dark:text-emerald-300"
      >
        <Check className="size-3.5" />
        <span>{t('study.flashcard.know')}</span>
      </motion.div>

      <motion.div
        style={{ opacity: hardOpacity }}
        className="pointer-events-none absolute left-1/2 -top-6 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-700 shadow-sm dark:border-amber-900/60 dark:bg-amber-950 dark:text-amber-300"
      >
        <ArrowUp className="size-3.5" />
        <span>{t('study.flashcard.almost')}</span>
      </motion.div>

      <motion.article
        drag={revealed && !exit}
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.55}
        onDragEnd={endDrag}
        style={{ x, y, rotate }}
        animate={exitAnimation}
        transition={{ type: 'spring', stiffness: 396, damping: 26 }}
        onClick={() => {
          if (!revealed) setRevealed(true)
        }}
        className={`relative z-20 flex flex-1 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8 ${
          revealed ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
        }`}
      >
        <FlashcardFace
          exercise={exercise}
          revealed={revealed}
          disabled={Boolean(exit)}
          onReveal={() => setRevealed(true)}
          onRate={complete}
        />
      </motion.article>
    </div>
  )
}

function StackedCardBackdrop({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${className}`}
    />
  )
}

function FlashcardFace({
  exercise,
  revealed,
  disabled,
  onReveal,
  onRate,
}: {
  exercise: FlashcardExerciseType
  revealed: boolean
  disabled: boolean
  onReveal: () => void
  onRate: (action: 'again' | 'hard' | 'good') => void
}) {
  const { t } = useTranslation()
  const isBackToFront = exercise.direction === 'BackToFront'
  const rawPrompt = isBackToFront ? exercise.backText : exercise.frontText
  const rawAnswer = isBackToFront ? exercise.frontText : exercise.backText
  const prompt = rawPrompt.trim() ? rawPrompt : (exercise.frontText || exercise.backText)
  const answer = rawAnswer.trim() ? rawAnswer : (exercise.backText || exercise.frontText)
  const hasContext = exercise.contextExample.trim().length > 0

  const play = (event: React.MouseEvent) => {
    event.stopPropagation()
    if (exercise.audioUrl) {
      void new Audio(exercise.audioUrl).play().catch(() => showToast(i18n.t('study.toasts.audioUnavailable')))
    }
  }

  if (!revealed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-between text-center">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
          {t('study.flashcard.cardBadge')}
        </span>

        <div className="my-auto space-y-5 py-8">
          <p className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-3xl">
            {prompt}
          </p>
          <div
            className="mx-auto h-6 w-40 rounded-full bg-slate-200/90 blur-sm dark:bg-slate-700/80"
            aria-hidden="true"
          />
        </div>

        <div className="w-full space-y-2">
          <Button
            variant="secondary"
            className="w-full"
            onClick={(event) => {
              event.stopPropagation()
              onReveal()
            }}
          >
            <Eye className="size-4" />
            <span>{t('study.flashcard.revealButton')}</span>
          </Button>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {t('study.flashcard.revealHint')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col text-center">
      <span className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
        {t('study.flashcard.answerBadge')}
      </span>

      <div className="my-auto py-5">
        <img
          src={exercise.imageUrl || defaultWordImage}
          alt=""
          className="mx-auto size-24 rounded-2xl border border-slate-100 bg-slate-50 object-contain p-2 dark:border-slate-800 dark:bg-slate-800/60 sm:size-28"
        />

        <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">{prompt}</p>

        <div className="mt-2 flex items-center justify-center gap-2">
          {exercise.audioUrl && (
            <button
              onClick={play}
              onPointerDown={(event) => event.stopPropagation()}
              className="grid size-9 shrink-0 place-items-center rounded-xl text-brand-600 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-400 dark:hover:bg-brand-950/50"
              aria-label={t('study.flashcard.playPronunciationAria')}
              type="button"
            >
              <Volume2 className="size-5" />
            </button>
          )}
          <p className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">{answer}</p>
        </div>

        {hasContext && (
          <>
            <div className="mx-auto my-5 h-px w-full bg-slate-200 dark:bg-slate-800" />
            <div className="flex items-center justify-center gap-2">
              {exercise.audioUrl && (
                <button
                  onClick={play}
                  onPointerDown={(event) => event.stopPropagation()}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-brand-600 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-400 dark:hover:bg-brand-950/50"
                  aria-label={t('study.flashcard.playExampleAria')}
                  type="button"
                >
                  <Volume2 className="size-4.5" />
                </button>
              )}
              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                {exercise.contextExample}
              </p>
            </div>
          </>
        )}
      </div>

      <div
        className="mt-auto grid grid-cols-3 gap-2 pt-3"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRate('again')}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
        >
          <Undo2 className="size-3.5 shrink-0" />
          <span>{t('study.flashcard.again')}</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRate('hard')}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-500 disabled:opacity-50 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70"
        >
          <ArrowUp className="size-3.5 shrink-0" />
          <span>{t('study.flashcard.almost')}</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRate('good')}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
        >
          <Check className="size-3.5 shrink-0" />
          <span>{t('study.flashcard.know')}</span>
        </button>
      </div>
    </div>
  )
}

function ExerciseShell({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation()

  return (
    <Card className="w-full p-6 text-center sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
        {t('study.exercises.badge')}
      </p>
      <h2 className="mt-1.5 text-xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-2xl">
        {title}
      </h2>
      {children}
    </Card>
  )
}

function WrittenExerciseForm({
  exercise,
  expectedAnswer,
  inputPlaceholder,
  inputAriaLabel,
  children,
  onComplete,
}: {
  exercise: FillInTheBlankExercise | WriteWordExerciseType
  expectedAnswer: string
  inputPlaceholder: string
  inputAriaLabel: string
  children: ReactNode
  onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [mistakes, setMistakes] = useState(0)
  const [revealedAnswer, setRevealedAnswer] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const completeWithRating = (rating?: ReviewRating) => {
    if (exercise.isFsrsTarget) {
      onComplete(exercise, rating)
    } else {
      onComplete(exercise)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (revealedAnswer) {
      completeWithRating('Again')
      return
    }

    if (!value.trim()) {
      setFeedback(t('study.exercises.enterAnswer'))
      return
    }

    const isCorrect = value.trim().toLowerCase() === expectedAnswer.trim().toLowerCase()
    if (isCorrect) {
      completeWithRating(mistakes === 0 ? 'Good' : 'Hard')
      return
    }

    const nextMistakes = mistakes + 1
    setMistakes(nextMistakes)
    if (nextMistakes === 1) {
      setFeedback(t('study.exercises.tryAgainOrHint'))
    } else {
      setRevealedAnswer(true)
      setFeedback(null)
    }
  }

  const handleHint = () => {
    setRevealedAnswer(true)
    setFeedback(null)
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      {children}

      <Input
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
          if (feedback) setFeedback(null)
        }}
        disabled={revealedAnswer}
        error={feedback}
        className="text-center text-base"
        placeholder={inputPlaceholder}
        aria-label={inputAriaLabel}
        autoComplete="off"
      />

      {revealedAnswer ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-center dark:border-amber-900/60 dark:bg-amber-950/40">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              {t('study.exercises.correctAnswer')}
            </p>
            <p className="mt-1 text-lg font-bold text-slate-950 dark:text-slate-50">
              {expectedAnswer}
            </p>
          </div>
          <Button type="button" className="w-full" onClick={() => completeWithRating('Again')}>
            {t('study.exercises.next')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button type="button" variant="secondary" onClick={handleHint}>
            {t('study.exercises.hint')}
          </Button>
          <Button type="submit">
            {t('study.exercises.check')}
          </Button>
        </div>
      )}
    </form>
  )
}

function FillBlankExercise({
  exercise,
  onComplete,
}: {
  exercise: FillInTheBlankExercise
  onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void
}) {
  const { t } = useTranslation()

  return (
    <ExerciseShell title={t('study.exercises.fillBlankTitle')}>
      <WrittenExerciseForm
        exercise={exercise}
        expectedAnswer={exercise.wordToInsert}
        inputPlaceholder={t('study.exercises.fillBlankPlaceholder')}
        inputAriaLabel={t('study.exercises.fillBlankPlaceholder')}
        onComplete={onComplete}
      >
        <p className="text-base font-semibold leading-7 text-slate-900 dark:text-slate-100 sm:text-lg">
          {exercise.sentenceWithBlank}
        </p>
        {exercise.translation && (
          <p className="text-sm text-slate-500 dark:text-slate-400">{exercise.translation}</p>
        )}
      </WrittenExerciseForm>
    </ExerciseShell>
  )
}

function MatchWordsExercise({
  exercise,
  onComplete,
}: {
  exercise: MatchWordsExerciseType
  onComplete: (exercise: StudyExercise) => void
}) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])

  const choices = useMemo(() => {
    const seedPrefix = exercise.cardIds.join(':')
    return [...exercise.targets].sort(
      (left, right) =>
        deterministicWeight(`${seedPrefix}:${left.cardId}`) -
        deterministicWeight(`${seedPrefix}:${right.cardId}`),
    )
  }, [exercise.cardIds, exercise.targets])

  const choose = (kind: 'p' | 't', id: string) => {
    const candidate = `${kind}:${id}`
    if (!selected) {
      setSelected(candidate)
      return
    }
    if (selected === candidate) {
      setSelected(null)
      return
    }
    const [selectedKind, selectedId] = selected.split(':') as ['p' | 't', string]
    const isPair = selectedKind !== kind && selectedId === id
    if (isPair) {
      const next = [...matched, id]
      setMatched(next)
      setSelected(null)
      if (next.length === exercise.prompts.length) {
        window.setTimeout(() => onComplete(exercise), 250)
      }
    } else {
      setSelected(candidate)
    }
  }

  return (
    <ExerciseShell title={t('study.exercises.matchWordsTitle')}>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {t('study.exercises.matchWordsSubtitle')}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          {exercise.prompts.map((item) => (
            <Choice
              key={`prompt-${item.cardId}`}
              text={item.text}
              active={selected === `p:${item.cardId}`}
              done={matched.includes(item.cardId)}
              onClick={() => choose('p', item.cardId)}
            />
          ))}
        </div>
        <div className="space-y-2.5">
          {choices.map((item) => (
            <Choice
              key={`target-${item.cardId}`}
              text={item.text}
              active={selected === `t:${item.cardId}`}
              done={matched.includes(item.cardId)}
              onClick={() => choose('t', item.cardId)}
            />
          ))}
        </div>
      </div>
    </ExerciseShell>
  )
}

function WriteWordExercise({
  exercise,
  onComplete,
}: {
  exercise: WriteWordExerciseType
  onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void
}) {
  const { t } = useTranslation()

  const playAudio = () => {
    if (!exercise.audioUrl) return
    void new Audio(exercise.audioUrl).play().catch(() => showToast(i18n.t('study.toasts.audioUnavailable')))
  }

  return (
    <ExerciseShell title={t('study.exercises.writeWordTitle')}>
      <WrittenExerciseForm
        exercise={exercise}
        expectedAnswer={exercise.targetWord}
        inputPlaceholder={t('study.exercises.writeWordPlaceholder')}
        inputAriaLabel={t('study.exercises.writeWordPlaceholder')}
        onComplete={onComplete}
      >
        {exercise.imageUrl && (
          <img
            src={exercise.imageUrl}
            alt=""
            className="mx-auto size-24 rounded-2xl border border-slate-200 object-cover dark:border-slate-800"
          />
        )}
        <div className="flex items-center justify-center gap-2">
          {exercise.audioUrl && (
            <button
              type="button"
              onClick={playAudio}
              className="grid size-9 shrink-0 place-items-center rounded-xl text-brand-600 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-400 dark:hover:bg-brand-950/50"
              aria-label={t('study.exercises.listenAria')}
            >
              <Volume2 className="size-5" />
            </button>
          )}
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{exercise.promptText}</p>
        </div>
      </WrittenExerciseForm>
    </ExerciseShell>
  )
}

function Choice({
  text,
  active,
  done,
  onClick,
}: {
  text: string
  active: boolean
  done: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={done}
      className={`flex min-h-13 w-full items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
        done
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
          : active
            ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/60 dark:text-brand-300'
            : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-100 dark:hover:border-slate-700 dark:hover:bg-slate-800'
      }`}
    >
      {done ? <Check className="size-4.5" /> : <span className="line-clamp-2">{text}</span>}
    </button>
  )
}

function LoadingCard() {
  return (
    <Card className="min-h-[26rem] w-full animate-pulse p-8">
      <div className="mx-auto h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mx-auto mt-20 h-7 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="mx-auto mt-4 h-4 w-64 rounded bg-slate-100 dark:bg-slate-800/70" />
      <div className="mt-40 h-11 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
    </Card>
  )
}

function MissingLanguagePair({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()

  return (
    <Card className="w-full p-6 text-center sm:p-8">
      <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
        <Globe className="size-6" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
        {t('study.states.missingPairTitle')}
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {t('study.states.missingPairDescription')}
      </p>
      <Button onClick={onBack} className="mt-6 w-full">
        {t('study.states.missingPairBack')}
      </Button>
    </Card>
  )
}

function EmptySessionCard({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()

  return (
    <Card className="w-full p-6 text-center sm:p-8">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
        <CheckCircle2 className="size-7" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
        {t('study.states.emptyTitle')}
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {t('study.states.emptyDescription')}
      </p>
      <Button onClick={onBack} className="mt-6 w-full">
        {t('study.states.backToStudy')}
      </Button>
    </Card>
  )
}

function SessionRetryCard({
  title,
  description,
  retrying,
  onRetry,
  onBack,
}: {
  title: string
  description: string
  retrying: boolean
  onRetry: () => void
  onBack: () => void
}) {
  const { t } = useTranslation()

  return (
    <Card className="w-full p-6 text-center sm:p-8">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
        <RefreshCw className="size-7" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
        {title}
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
      <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Button variant="secondary" onClick={onBack}>
          {t('study.states.backToStudy')}
        </Button>
        <Button disabled={retrying} onClick={onRetry}>
          {retrying ? t('study.states.retrying') : t('study.states.retryButton')}
        </Button>
      </div>
    </Card>
  )
}

function ResultsCard({
  completed,
  saving,
  onBack,
}: {
  completed: number
  saving: boolean
  onBack: () => void
}) {
  const { t } = useTranslation()

  return (
    <Card className="w-full p-6 text-center sm:p-8">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
        <Trophy className="size-7" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
        {t('study.states.resultsTitle')}
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {t('study.states.resultsSummary', { count: completed })}
      </p>
      {saving && (
        <p className="mt-3 text-xs font-medium text-slate-400 dark:text-slate-500">
          {t('study.states.savingFinal')}
        </p>
      )}
      <Button disabled={saving} onClick={onBack} className="mt-6 w-full">
        {saving ? t('study.states.savingButton') : t('study.states.backToStudy')}
      </Button>
    </Card>
  )
}
