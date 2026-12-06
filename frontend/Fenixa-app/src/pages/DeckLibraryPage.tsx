import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useNavigate } from 'react-router'
import { contentApi } from '../features/content/api/contentApi'
import { DeckCard } from '../features/content/components/DeckCard'
import type { Deck, UpdateDeckRequest } from '../features/content/types'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { getLanguageLabel } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { Modal } from '../shared/ui/Modal'
import { showToast } from '../shared/ui/toastStore'
import { extractApiErrorMessage } from '../shared/utils/apiError'
import { DECK_NAME_MAX_LENGTH, isValidDeckName } from '../shared/utils/validators'

type DeckTab = 'owned' | 'public'

function formatPairLabel(pair: string) {
  const parts = pair.split('_')
  if (parts.length !== 2) return pair
  return `${getLanguageLabel(parts[0])} → ${getLanguageLabel(parts[1])}`
}

export function DeckLibraryPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { activeLanguagePair, languagePairs } = useAppSettings()

  const [activeTab, setActiveTab] = useState<DeckTab>('owned')
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null)
  const [deletingDeck, setDeletingDeck] = useState<Deck | null>(null)
  const [cloningDeck, setCloningDeck] = useState<Deck | null>(null)

  const pairOptions = useMemo(() => {
    const values = languagePairs.map((pair) => `${pair.learningLanguage}_${pair.translationLanguage}`)
    if (activeLanguagePair && !values.includes(activeLanguagePair)) {
      values.unshift(activeLanguagePair)
    }
    return values
  }, [activeLanguagePair, languagePairs])

  const trimmedSearch = searchTerm.trim()

  const decksQuery = useQuery({
    queryKey: ['decks', activeTab, trimmedSearch, categoryFilter],
    queryFn: async () =>
      (
        await contentApi.getDecks({
          ...(activeTab === 'public' ? { visibility: 'public' as const } : {}),
          ...(trimmedSearch ? { searchTerm: trimmedSearch } : {}),
          ...(categoryFilter ? { category: categoryFilter } : {}),
          page: 1,
          pageSize: 100,
        })
      ).data,
  })

  const decks = decksQuery.data?.decks ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Бібліотека колод</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">
            Керуйте власними колодами та копіюйте публічні набори карток.
          </p>
        </div>
        <Button type="button" onClick={() => setIsCreateOpen(true)}>
          + Нова колода
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-grid grid-cols-2 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-[#192333]"
          role="tablist"
          aria-label="Фільтр колод"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'owned'}
            onClick={() => setActiveTab('owned')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'owned'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Мої колоди
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'public'}
            onClick={() => setActiveTab('public')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'public'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Публічна бібліотека
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-2 sm:max-w-md sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Пошук колод</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Пошук за назвою…"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#192333]"
            />
          </label>
          {pairOptions.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Фільтр за мовною парою"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#192333]"
            >
              <option value="">Усі мовні пари</option>
              {pairOptions.map((pair) => (
                <option key={pair} value={pair}>
                  {formatPairLabel(pair)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {decksQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : decksQuery.isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/30">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            {extractApiErrorMessage(decksQuery.error, 'Не вдалося завантажити список колод.')}
          </p>
          <Button type="button" onClick={() => void decksQuery.refetch()} className="mt-4">
            Спробувати ще раз
          </Button>
        </div>
      ) : decks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#192333]">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
            {trimmedSearch || categoryFilter
              ? 'Колод за вашим запитом не знайдено.'
              : activeTab === 'owned'
                ? 'У вас ще немає власних колод.'
                : 'Публічних колод поки що немає.'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {activeTab === 'owned'
              ? 'Створіть нову колоду або скопіюйте готову з публічної бібліотеки.'
              : 'Спробуйте змінити параметри пошуку.'}
          </p>
          {activeTab === 'owned' && (
            <Button type="button" onClick={() => setIsCreateOpen(true)} className="mt-4">
              + Створити колоду
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              mode={activeTab}
              onAddCard={(selected) => navigate(`/cards/new?deckId=${selected.id}`)}
              onEdit={setEditingDeck}
              onDelete={setDeletingDeck}
              onClone={setCloningDeck}
            />
          ))}
        </div>
      )}

      {isCreateOpen && (
        <CreateDeckModal
          pairOptions={pairOptions.length > 0 ? pairOptions : ['en_uk']}
          defaultPair={activeLanguagePair || pairOptions[0] || 'en_uk'}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setIsCreateOpen(false)
          }}
        />
      )}

      {editingDeck && (
        <EditDeckModal
          key={editingDeck.id}
          deck={editingDeck}
          onClose={() => setEditingDeck(null)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setEditingDeck(null)
          }}
        />
      )}

      {deletingDeck && (
        <DeleteDeckModal
          deck={deletingDeck}
          onClose={() => setDeletingDeck(null)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setDeletingDeck(null)
          }}
        />
      )}

      {cloningDeck && (
        <CloneDeckModal
          key={cloningDeck.id}
          deck={cloningDeck}
          onClose={() => setCloningDeck(null)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setCloningDeck(null)
          }}
        />
      )}
    </div>
  )
}

function CreateDeckModal({
  pairOptions,
  defaultPair,
  onClose,
  onSuccess,
}: {
  pairOptions: string[]
  defaultPair: string
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const [name, setName] = useState('')
  const [pair, setPair] = useState(defaultPair)
  const [isPublic, setIsPublic] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      contentApi.createDeck(
        { name: name.trim(), activeLanguagePair: pair, isPublic },
        { skipGlobalErrorToast: true },
      ),
    onSuccess: async () => {
      showToast('Колоду створено.', 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, 'Не вдалося створити колоду.'))
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending) return

    setErrorMessage(null)
    if (!isValidDeckName(name)) {
      setErrorMessage(
        `Введіть коректну назву колоди (1–${DECK_NAME_MAX_LENGTH} символів, без службової назви !DefaultDeck).`,
      )
      return
    }
    mutation.mutate()
  }

  return (
    <Modal>
      <h2 className="text-lg font-bold">Нова колода</h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <label className="block text-sm font-medium">
          Назва колоди
          <input
            value={name}
            disabled={mutation.isPending}
            maxLength={DECK_NAME_MAX_LENGTH}
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setName(event.target.value)
            }}
            placeholder="Наприклад: Подорожі"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40"
            required
          />
        </label>

        <label className="block text-sm font-medium">
          Мовна пара
          <select
            value={pair}
            disabled={mutation.isPending}
            onChange={(event) => setPair(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40"
          >
            {pairOptions.map((option) => (
              <option key={option} value={option}>
                {formatPairLabel(option)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={isPublic}
            disabled={mutation.isPending}
            onChange={(event) => setIsPublic(event.target.checked)}
            className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>Зробити колоду публічною</span>
        </label>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Скасувати
          </button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Створюємо…' : 'Створити'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function EditDeckModal({
  deck,
  onClose,
  onSuccess,
}: {
  deck: Deck
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const [name, setName] = useState(deck.name)
  const [isPublic, setIsPublic] = useState(deck.isPublic)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: UpdateDeckRequest) =>
      contentApi.updateDeck(deck.id, payload, { skipGlobalErrorToast: true }),
    onSuccess: async () => {
      showToast('Колоду оновлено.', 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, 'Не вдалося оновити колоду.'))
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending || deck.isMain) return

    setErrorMessage(null)
    const trimmedName = name.trim()
    const payload: UpdateDeckRequest = {}

    if (trimmedName !== deck.name) {
      if (!isValidDeckName(trimmedName)) {
        setErrorMessage(
          `Введіть коректну назву колоди (1–${DECK_NAME_MAX_LENGTH} символів, без службової назви !DefaultDeck).`,
        )
        return
      }
      payload.name = trimmedName
    }

    if (isPublic !== deck.isPublic) {
      payload.isPublic = isPublic
    }

    if (payload.name === undefined && payload.isPublic === undefined) {
      onClose()
      return
    }

    mutation.mutate(payload)
  }

  return (
    <Modal>
      <h2 className="text-lg font-bold">Редагувати колоду</h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <label className="block text-sm font-medium">
          Назва колоди
          <input
            value={name}
            disabled={mutation.isPending || deck.isMain}
            maxLength={DECK_NAME_MAX_LENGTH}
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setName(event.target.value)
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40"
          />
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={isPublic}
            disabled={mutation.isPending || deck.isMain}
            onChange={(event) => setIsPublic(event.target.checked)}
            className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>Публічна колода</span>
        </label>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Скасувати
          </button>
          <Button type="submit" disabled={mutation.isPending || deck.isMain}>
            {mutation.isPending ? 'Зберігаємо…' : 'Зберегти'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function DeleteDeckModal({
  deck,
  onClose,
  onSuccess,
}: {
  deck: Deck
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => contentApi.deleteDeck(deck.id, { skipGlobalErrorToast: true }),
    onSuccess: async () => {
      showToast('Колоду видалено.', 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, 'Не вдалося видалити колоду.'))
    },
  })

  return (
    <Modal>
      <h2 className="text-lg font-bold">Видалити колоду?</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Колоду «{deck.name}» та всі її картки буде видалено назавжди.
      </p>

      {errorMessage && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={onClose}
          className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Скасувати
        </button>
        <button
          type="button"
          disabled={mutation.isPending || deck.isMain}
          onClick={() => {
            setErrorMessage(null)
            mutation.mutate()
          }}
          className="min-h-11 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Видаляємо…' : 'Видалити'}
        </button>
      </div>
    </Modal>
  )
}

function CloneDeckModal({
  deck,
  onClose,
  onSuccess,
}: {
  deck: Deck
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const [newDeckName, setNewDeckName] = useState(`${deck.name} (копія)`)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (trimmedName: string) =>
      contentApi.cloneDeck(
        deck.id,
        trimmedName ? { newDeckName: trimmedName } : {},
        { skipGlobalErrorToast: true },
      ),
    onSuccess: async () => {
      showToast('Колоду скопійовано до ваших колод.', 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, 'Не вдалося клонувати колоду.'))
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending || deck.isMain) return

    setErrorMessage(null)
    const trimmed = newDeckName.trim()
    if (trimmed.length > 0 && !isValidDeckName(trimmed)) {
      setErrorMessage(
        `Введіть коректну назву колоди (1–${DECK_NAME_MAX_LENGTH} символів, без службової назви !DefaultDeck).`,
      )
      return
    }
    mutation.mutate(trimmed)
  }

  return (
    <Modal>
      <h2 className="text-lg font-bold">Клонувати колоду</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Створіть власну копію колоди «{deck.name}».
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <label className="block text-sm font-medium">
          Назва нової колоди
          <input
            value={newDeckName}
            disabled={mutation.isPending || deck.isMain}
            maxLength={DECK_NAME_MAX_LENGTH}
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setNewDeckName(event.target.value)
            }}
            placeholder="Залиште порожнім для назви за замовчуванням"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40"
          />
        </label>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Скасувати
          </button>
          <Button type="submit" disabled={mutation.isPending || deck.isMain}>
            {mutation.isPending ? 'Клонуємо…' : 'Клонувати'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
