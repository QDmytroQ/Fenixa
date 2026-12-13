import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Layers,
  Library,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import CardsIcon from '../assets/CardsIcon.png'
import { contentApi } from '../features/content/api/contentApi'
import type { UserCard } from '../features/content/types'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { LanguagePairSelector } from '../features/profile/components/LanguagePairSelector'
import { useStudy } from '../features/study/StudyProvider'
import { getLanguageLabel } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { Card } from '../shared/ui/Card'
import { ThemeToggle } from '../shared/ui/ThemeToggle'

const CARDS_PAGE_SIZE = 20

function formatPairHeading(pair: string | null, fallback: string) {
  if (!pair) return fallback
  const parts = pair.split('_')
  if (parts.length !== 2) return fallback
  return `${getLanguageLabel(parts[0])} → ${getLanguageLabel(parts[1])}`
}

export function DashboardPage() {
  const { t } = useTranslation()
  const { appSettings, activeLanguagePair, updateTheme } = useAppSettings()
  const { progressSummary } = useStudy()
  const navigate = useNavigate()

  const [isCardsOpen, setIsCardsOpen] = useState(true)
  const [cards, setCards] = useState<UserCard[]>([])
  const [totalCardsCount, setTotalCardsCount] = useState<number | null>(null)
  const [cardSearch, setCardSearch] = useState('')
  const [isLoadingInitialCards, setIsLoadingInitialCards] = useState(false)
  const [isLoadingMoreCards, setIsLoadingMoreCards] = useState(false)
  const [hasMoreCards, setHasMoreCards] = useState(false)
  const [nextCardsPage, setNextCardsPage] = useState(2)
  const [isAddCardSuggested, setIsAddCardSuggested] = useState(false)

  const cardsEndRef = useRef<HTMLDivElement>(null)
  const cardsSectionRef = useRef<HTMLDivElement>(null)
  const cardsRequestIdRef = useRef(0)

  const toRepeat = progressSummary?.toRepeatToday ?? 0
  const mastered = progressSummary?.wellMastered ?? 0
  const inLearning = progressSummary?.inLearning ?? 0
  const totalTracked = toRepeat + mastered + inLearning
  const masteredPercent = totalTracked > 0 ? Math.round((mastered / totalTracked) * 100) : 0
  const learningPercent = totalTracked > 0 ? Math.round((inLearning / totalTracked) * 100) : 0
  const duePercent = totalTracked > 0 ? Math.max(0, 100 - masteredPercent - learningPercent) : 0

  const visibleStats = [
    { key: 'toLearn', label: t('dashboard.stats.toLearn'), color: 'text-learn', value: String(toRepeat) },
    { key: 'mastered', label: t('dashboard.stats.mastered'), color: 'text-mastered', value: String(mastered) },
    { key: 'learning', label: t('dashboard.stats.learning'), color: 'text-progress', value: String(inLearning) },
  ]

  useEffect(() => {
    if (!activeLanguagePair) {
      setCards([])
      setTotalCardsCount(null)
      setHasMoreCards(false)
      setNextCardsPage(2)
      setIsLoadingInitialCards(false)
      return
    }

    const requestId = ++cardsRequestIdRef.current
    setCards([])
    setHasMoreCards(false)
    setNextCardsPage(2)
    setIsLoadingInitialCards(true)

    void contentApi
      .getDefaultDeckCards({ activeLanguagePair, page: 1, pageSize: CARDS_PAGE_SIZE })
      .then(({ data }) => {
        if (cardsRequestIdRef.current !== requestId) return

        setCards(data.cards)
        setTotalCardsCount(data.cardsCount)
        setNextCardsPage(data.page + 1)
        setHasMoreCards(data.page * data.pageSize < data.cardsCount)
      })
      .finally(() => {
        if (cardsRequestIdRef.current === requestId) setIsLoadingInitialCards(false)
      })

    return () => {
      cardsRequestIdRef.current += 1
    }
  }, [activeLanguagePair])

  const loadMoreCards = useCallback(() => {
    if (!activeLanguagePair || !hasMoreCards || isLoadingMoreCards) return

    const requestId = cardsRequestIdRef.current
    setIsLoadingMoreCards(true)

    void contentApi
      .getDefaultDeckCards({ activeLanguagePair, page: nextCardsPage, pageSize: CARDS_PAGE_SIZE })
      .then(({ data }) => {
        if (cardsRequestIdRef.current !== requestId) return

        setCards((currentCards) => [...currentCards, ...data.cards])
        setTotalCardsCount(data.cardsCount)
        setNextCardsPage(data.page + 1)
        setHasMoreCards(data.page * data.pageSize < data.cardsCount)
      })
      .finally(() => {
        if (cardsRequestIdRef.current === requestId) setIsLoadingMoreCards(false)
      })
  }, [activeLanguagePair, hasMoreCards, isLoadingMoreCards, nextCardsPage])

  useEffect(() => {
    const endElement = cardsEndRef.current
    if (!isCardsOpen || !endElement || !hasMoreCards || isLoadingInitialCards || cardSearch.trim()) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMoreCards()
      },
      { rootMargin: '160px' },
    )

    observer.observe(endElement)
    return () => observer.disconnect()
  }, [cardSearch, hasMoreCards, isCardsOpen, isLoadingInitialCards, loadMoreCards])

  const filteredCards = useMemo(() => {
    const query = cardSearch.trim().toLowerCase()
    if (!query) return cards
    return cards.filter(
      (card) =>
        card.frontText.toLowerCase().includes(query) ||
        card.backText.toLowerCase().includes(query) ||
        card.tags.some((tag) => tag.toLowerCase().includes(query)),
    )
  }, [cardSearch, cards])

  const startStudying = () => {
    if (toRepeat > 0) {
      navigate('/study')
      return
    }

    setIsAddCardSuggested(true)
    setIsCardsOpen(true)
    window.setTimeout(() => cardsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0)
  }

  return (
    <div className="space-y-6">
      {/* Borderless Content Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400 lg:hidden">
            {formatPairHeading(activeLanguagePair, t('dashboard.pairFallback'))}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-[26px]">
            {t('dashboard.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguagePairSelector />
          {appSettings && (
            <ThemeToggle theme={appSettings.theme} onChange={(theme) => void updateTheme(theme)} />
          )}
        </div>
      </div>

      {/* Two-Column Bento Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Hero Card (~60%) */}
        <Card className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between gap-3">
              {!progressSummary ? (
                <div className="h-7 w-44 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
              ) : toRepeat > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/80 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-900/60 dark:bg-brand-950/60 dark:text-brand-300">
                  <Sparkles className="size-3.5" />
                  <span>{t('dashboard.duePill', { count: toRepeat })}</span>
                </span>
              ) : totalTracked > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="size-3.5" />
                  <span>{t('dashboard.allDonePill')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
                  <Sparkles className="size-3.5" />
                  <span>{t('dashboard.startFirstPill')}</span>
                </span>
              )}

              <div
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400"
                aria-hidden="true"
              >
                <BookOpen className="size-5" />
              </div>
            </div>

            {/* Clean open stats strip — no double nested card borders */}
            <section
              aria-label={t('dashboard.statsAria')}
              className="my-8 grid grid-cols-3 divide-x divide-slate-200/80 text-center dark:divide-slate-800"
            >
              {visibleStats.map((stat) => (
                <div key={stat.key} className="px-2">
                  <p className={`text-[11px] font-bold tracking-wider sm:text-xs ${stat.color}`}>
                    {stat.label}
                  </p>
                  {progressSummary ? (
                    <p className={`mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl ${stat.color}`}>
                      {stat.value}
                    </p>
                  ) : (
                    <div className="mx-auto mt-2.5 h-9 w-12 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                  )}
                </div>
              ))}
            </section>
          </div>

          <div>
            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {toRepeat > 0 ? t('dashboard.fsrsHint') : t('dashboard.emptyQueueHint')}
              </p>

              <Button
                onClick={startStudying}
                disabled={!progressSummary}
                size="md"
                className="w-full shrink-0 sm:w-auto sm:min-w-48"
              >
                <Play className="size-4 fill-current" />
                <span>{t('dashboard.startButton')}</span>
              </Button>
            </div>

            {isAddCardSuggested && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-center text-sm font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              >
                {t('dashboard.noDueBanner')}
              </p>
            )}
          </div>
        </Card>

        {/* Right Side Bento Card (~40%): Vocabulary Mastery & Quick Actions */}
        <Card className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-950 dark:text-slate-50">
                {t('dashboard.vocabOverview')}
              </h2>
              {totalCardsCount !== null && (
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {t('dashboard.wordsCount', { count: totalCardsCount })}
                </span>
              )}
            </div>

            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('dashboard.masteryLevel')}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {masteredPercent}%
                </span>
              </div>

              <div
                className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-valuenow={masteredPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t('dashboard.masteryProgressAria')}
              >
                {totalTracked > 0 && (
                  <>
                    {masteredPercent > 0 && (
                      <div className="bg-mastered transition-all duration-300" style={{ width: `${masteredPercent}%` }} />
                    )}
                    {learningPercent > 0 && (
                      <div className="bg-progress transition-all duration-300" style={{ width: `${learningPercent}%` }} />
                    )}
                    {duePercent > 0 && (
                      <div className="bg-learn transition-all duration-300" style={{ width: `${duePercent}%` }} />
                    )}
                  </>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-mastered" />
                  {t('dashboard.legend.mastered')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-progress" />
                  {t('dashboard.legend.learning')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-learn" />
                  {t('dashboard.legend.toLearn')}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => navigate('/cards/new')}
              className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/40 focus-visible:outline-2 focus-visible:outline-brand-500 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-brand-400">
                  <Plus className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t('dashboard.quickActions.addCardTitle')}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {t('dashboard.quickActions.addCardSubtitle')}
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 dark:group-hover:text-brand-400" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/quizzes')}
              className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-left transition hover:border-slate-300 hover:bg-slate-100/70 focus-visible:outline-2 focus-visible:outline-brand-500 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/60"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Library className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t('dashboard.quickActions.quizzesTitle')}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {t('dashboard.quickActions.quizzesSubtitle')}
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:group-hover:text-slate-200" />
            </button>
          </div>
        </Card>
      </div>

      {/* Bottom Full-Width Bento Section: My Cards */}
      <Card
        ref={cardsSectionRef}
        className={`overflow-hidden p-0 transition sm:p-0 ${
          isAddCardSuggested
            ? 'border-amber-400 ring-2 ring-amber-400/25 dark:border-amber-500/70 dark:ring-amber-500/20'
            : ''
        }`}
      >
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            onClick={() => setIsCardsOpen((open) => !open)}
            className="flex min-h-10 items-center gap-3 rounded-xl text-left text-base font-semibold text-slate-900 transition hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:text-slate-100 dark:hover:text-brand-400"
            type="button"
            aria-expanded={isCardsOpen}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Layers className="size-4.5" />
            </span>
            <span>{t('dashboard.myCards.title')}</span>
            {totalCardsCount !== null && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {totalCardsCount}
              </span>
            )}
            <ChevronDown
              className={`size-4.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                isCardsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div className="flex items-center gap-2.5">
            {isCardsOpen && cards.length > 0 && (
              <div className="relative flex-1 sm:w-56 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={cardSearch}
                  onChange={(event) => setCardSearch(event.target.value)}
                  placeholder={t('dashboard.myCards.searchPlaceholder')}
                  aria-label={t('dashboard.myCards.searchAria')}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:border-brand-500"
                />
                {cardSearch && (
                  <button
                    type="button"
                    onClick={() => setCardSearch('')}
                    aria-label={t('dashboard.myCards.clearSearchAria')}
                    className="absolute right-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            )}

            <Button
              variant={isAddCardSuggested ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => navigate('/cards/new')}
              aria-label={t('dashboard.myCards.addCard')}
            >
              <Plus className="size-4" />
              <span>{t('dashboard.myCards.addCard')}</span>
            </Button>
          </div>
        </div>

        {isCardsOpen && (
          <div className="border-t border-slate-200/80 px-5 py-4 dark:border-slate-800 sm:px-6 sm:py-5">
            {isLoadingInitialCards ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3.5 rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
                  >
                    <div className="size-12 shrink-0 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3.5 w-40 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : cards.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {t('dashboard.myCards.emptyTitle')}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t('dashboard.myCards.emptySubtitle')}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/cards/new')}
                  className="mt-4"
                >
                  <Plus className="size-4" />
                  <span>{t('dashboard.myCards.addFirstCard')}</span>
                </Button>
              </div>
            ) : filteredCards.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('dashboard.myCards.noSearchResults', { query: cardSearch.trim() })}
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {filteredCards.map((card) => (
                    <article
                      key={card.id}
                      className="group flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3 transition hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/30 dark:hover:border-slate-700 dark:hover:bg-slate-900"
                    >
                      <img
                        src={card.imageUrl || CardsIcon}
                        alt=""
                        className="size-12 shrink-0 rounded-xl border border-slate-200 bg-white object-cover dark:border-slate-800 dark:bg-slate-800"
                      />

                      <div className="flex min-w-0 flex-1 flex-col justify-center">
                        <p className="truncate text-sm font-semibold text-slate-950 dark:text-slate-100">
                          {card.frontText}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                          {card.backText}
                        </p>
                        {card.contextExample && (
                          <p className="mt-1 truncate text-[11px] text-slate-400 dark:text-slate-500">
                            {card.contextExample}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => navigate(`/cards/edit/${card.id}`, { state: { cardToEdit: card } })}
                        className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        type="button"
                        aria-label={t('dashboard.myCards.editCardAria', { frontText: card.frontText })}
                      >
                        <Pencil className="size-4" />
                      </button>
                    </article>
                  ))}
                </div>

                <div ref={cardsEndRef} className="h-px" aria-hidden="true" />
                {isLoadingMoreCards && (
                  <p className="pt-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t('dashboard.myCards.loadingMore')}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}
