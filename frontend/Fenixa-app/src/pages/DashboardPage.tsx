import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import CardsIcon from '../assets/CardsIcon.png'
import studyLandscape from '../assets/study-landscape.png'
import { contentApi } from '../features/content/api/contentApi'
import type { UserCard } from '../features/content/types'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { useStudy } from '../features/study/StudyProvider'

const stats = [
  { label: 'ВЧИТИ', value: '0', color: 'text-learn' },
  { label: 'ВИВЧЕНО', value: '0', color: 'text-mastered' },
  { label: 'НАВЧИВСЯ', value: '0', color: 'text-progress' },
]

const CARDS_PAGE_SIZE = 20

export function DashboardPage() {
  const { activeLanguagePair } = useAppSettings()
  const { progressSummary } = useStudy()
  const navigate = useNavigate()
  const [isCardsOpen, setIsCardsOpen] = useState(false)
  const [cards, setCards] = useState<UserCard[]>([])
  const [isLoadingInitialCards, setIsLoadingInitialCards] = useState(false)
  const [isLoadingMoreCards, setIsLoadingMoreCards] = useState(false)
  const [hasMoreCards, setHasMoreCards] = useState(false)
  const [nextCardsPage, setNextCardsPage] = useState(2)
  const cardsEndRef = useRef<HTMLDivElement>(null)
  const cardsSectionRef = useRef<HTMLElement>(null)
  const cardsRequestIdRef = useRef(0)
  const [isAddCardSuggested, setIsAddCardSuggested] = useState(false)

  const visibleStats = [
    { ...stats[0], value: String(progressSummary?.toRepeatToday ?? 0) },
    { ...stats[1], value: String(progressSummary?.wellMastered ?? 0) },
    { ...stats[2], value: String(progressSummary?.inLearning ?? 0) },
  ]

  useEffect(() => {
    if (!isCardsOpen || !activeLanguagePair) {
      setCards([])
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
        setNextCardsPage(data.page + 1)
        setHasMoreCards(data.page * data.pageSize < data.cardsCount)
      })
      .finally(() => {
        if (cardsRequestIdRef.current === requestId) setIsLoadingInitialCards(false)
      })

    return () => {
      cardsRequestIdRef.current += 1
    }
  }, [activeLanguagePair, isCardsOpen])

  const loadMoreCards = useCallback(() => {
    if (!activeLanguagePair || !hasMoreCards || isLoadingMoreCards) return

    const requestId = cardsRequestIdRef.current
    setIsLoadingMoreCards(true)

    void contentApi
      .getDefaultDeckCards({ activeLanguagePair, page: nextCardsPage, pageSize: CARDS_PAGE_SIZE })
      .then(({ data }) => {
        if (cardsRequestIdRef.current !== requestId) return

        setCards((currentCards) => [...currentCards, ...data.cards])
        setNextCardsPage(data.page + 1)
        setHasMoreCards(data.page * data.pageSize < data.cardsCount)
      })
      .finally(() => {
        if (cardsRequestIdRef.current === requestId) setIsLoadingMoreCards(false)
      })
  }, [activeLanguagePair, hasMoreCards, isLoadingMoreCards, nextCardsPage])

  useEffect(() => {
    const endElement = cardsEndRef.current
    if (!isCardsOpen || !endElement || !hasMoreCards || isLoadingInitialCards) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMoreCards()
      },
      { rootMargin: '160px' },
    )

    observer.observe(endElement)
    return () => observer.disconnect()
  }, [hasMoreCards, isCardsOpen, isLoadingInitialCards, loadMoreCards])

  const startStudying = () => {
    if (progressSummary?.toRepeatToday && progressSummary.toRepeatToday > 0) {
      navigate('/study')
      return
    }

    setIsAddCardSuggested(true)
    setIsCardsOpen(true)
    window.setTimeout(() => cardsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0)
  }

  return (
    <div className={`mx-auto flex w-full max-w-3xl flex-col ${isCardsOpen ? 'min-h-full' : 'h-full'}`}>
      <div className={isCardsOpen ? 'shrink-0' : 'flex min-h-0 flex-1 items-center justify-center'}>
        <section
          className={`relative isolate h-44 w-full shrink-0 overflow-hidden rounded-[2rem] bg-[#f58c51] shadow-[0_18px_45px_-28px_rgba(120,45,40,.8)] sm:h-56 ${
            isCardsOpen ? 'lg:h-56' : 'lg:h-full lg:max-h-80'
          }`}
        >
          <img
            src={studyLandscape}
            alt="Гірський пейзаж з лісом на заході сонця"
            className="absolute inset-0 size-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#5b2526]/10 to-transparent" />
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 text-6xl drop-shadow-[0_10px_7px_rgba(92,35,24,.4)] sm:bottom-8 sm:text-8xl"
            role="img"
            aria-label="Птах на навчальному шляху"
          >
            🦉
          </div>
        </section>
      </div>

      <div className="mt-6 mb-9 shrink-0">
        <section className="grid grid-cols-3 divide-x divide-slate-200 rounded-3xl bg-white px-2 py-3 text-center shadow-sm ring-1 ring-slate-100 dark:divide-slate-700 dark:bg-[#192333] dark:ring-slate-700 sm:py-5">
          {visibleStats.map((stat) => (
            <div key={stat.label} className="px-1">
              <p className={`text-[10px] font-bold tracking-wide sm:text-sm ${stat.color}`}>{stat.label}</p>
              {progressSummary ? (
                <p className={`mt-1 text-2xl font-extrabold sm:text-3xl ${stat.color}`}>{stat.value}</p>
              ) : (
                <div className="mx-auto mt-2 h-8 w-12 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700" />
              )}
            </div>
          ))}
        </section>
        <button
          onClick={startStudying}
          disabled={!progressSummary}
          className="mt-4 flex min-h-14 w-full items-center justify-center rounded-3xl bg-gradient-to-r from-[#0b9ed9] to-[#19b9ed] px-6 text-lg font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500 disabled:cursor-wait disabled:opacity-60 sm:min-h-16 sm:text-xl"
          type="button"
        >
          ПОЧАТИ
        </button>
        {isAddCardSuggested && (
          <p className="mt-3 text-center text-sm font-semibold text-amber-600 dark:text-amber-300">
            Додайте картки, щоб почати вивчення.
          </p>
        )}
      </div>

      <section
        ref={cardsSectionRef}
        className={`shrink-0 overflow-hidden rounded-3xl border bg-white shadow-sm transition dark:bg-[#192333] ${
          isAddCardSuggested
            ? 'border-amber-400 ring-4 ring-amber-200/70 dark:border-amber-300 dark:ring-amber-400/20'
            : 'border-slate-200 dark:border-slate-700'
        }`}
      >
        <div className="flex min-h-16 items-center gap-4 px-5 text-left text-base font-medium text-slate-700 dark:text-slate-100">
          <button
            onClick={() => setIsCardsOpen((open) => !open)}
            className="flex min-h-16 flex-1 items-center gap-4 text-left"
            type="button"
            aria-expanded={isCardsOpen}
          >
            <span className={`text-sm transition-transform ${isCardsOpen ? 'rotate-180' : ''}`}>⌄</span>
            <span>Мої картки</span>
          </button>
          <button
            onClick={() => navigate('/cards/new')}
            className={`border-l pl-5 text-3xl font-light leading-none transition dark:border-slate-700 ${
              isAddCardSuggested ? 'animate-pulse text-amber-500' : 'border-slate-200'
            }`}
            type="button"
            aria-label="Додати картку"
          >
            +
          </button>
        </div>
        {isCardsOpen && (
          <div className="border-t border-slate-100 px-5 pt-2 pb-6 dark:border-slate-700">
            {isLoadingInitialCards ? (
              <p className="py-5 text-center text-sm text-slate-400">Завантаження карток…</p>
            ) : cards.length === 0 ? (
              <p className="py-5 text-center text-sm text-slate-400">У вас ще немає карток.</p>
            ) : (
              <>
                {cards.map((card) => (
                  <article
                    key={card.id}
                    className="flex items-center gap-4 border-b border-slate-100 py-3 last:border-0 dark:border-slate-700"
                  >
                    <img
                      src={card.imageUrl || CardsIcon}
                      alt=""
                      className="size-16 shrink-0 rounded-xl bg-slate-50 object-cover dark:bg-slate-800"
                    />

                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{card.frontText}</p>
                      <p className="mt-0.5 truncate text-sm text-slate-600 dark:text-slate-300">{card.backText}</p>
                      {card.contextExample && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">{card.contextExample}</p>
                      )}
                    </div>

                    <button
                      onClick={() => navigate(`/cards/edit/${card.id}`, { state: { cardToEdit: card } })}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl text-slate-400 hover:bg-slate-100 hover:text-brand-500 dark:hover:bg-slate-800"
                      type="button"
                      aria-label="Редагувати картку"
                    >
                      ⋮
                    </button>
                  </article>
                ))}
                <div ref={cardsEndRef} className="h-px" aria-hidden="true" />
                {isLoadingMoreCards && <p className="py-3 text-center text-sm text-slate-400">Завантаження карток…</p>}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
