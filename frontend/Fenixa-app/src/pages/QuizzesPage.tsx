import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Library, Plus, Search, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { contentApi } from '../features/content/api/contentApi'
import { DeckCard } from '../features/content/components/DeckCard'
import type { Deck, UpdateDeckRequest } from '../features/content/types'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { getLanguageLabel } from '../shared/constants/languages'
import { i18n } from '../shared/i18n'
import { Button } from '../shared/ui/Button'
import { Card } from '../shared/ui/Card'
import { Input, Select } from '../shared/ui/Input'
import { Modal } from '../shared/ui/Modal'
import { ThemeToggle } from '../shared/ui/ThemeToggle'
import { showToast } from '../shared/ui/toastStore'
import { extractApiErrorMessage } from '../shared/utils/apiError'
import { DECK_NAME_MAX_LENGTH, isValidDeckName } from '../shared/utils/validators'

type QuizTab = 'owned' | 'public'

function formatPairLabel(pair: string) {
  const parts = pair.split('_')
  if (parts.length !== 2) return pair
  return `${getLanguageLabel(parts[0])} → ${getLanguageLabel(parts[1])}`
}

export function QuizzesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { appSettings, activeLanguagePair, languagePairs, updateTheme } = useAppSettings()

  const [activeTab, setActiveTab] = useState<QuizTab>('owned')
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<Deck | null>(null)
  const [deletingQuiz, setDeletingQuiz] = useState<Deck | null>(null)
  const [cloningQuiz, setCloningQuiz] = useState<Deck | null>(null)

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

  const quizzes = useMemo(
    () => (decksQuery.data?.decks ?? []).filter((deck) => !deck.isMain),
    [decksQuery.data?.decks],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-[26px]">
            {t('quizzes.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('quizzes.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="size-4" />
            <span>{t('quizzes.newQuiz')}</span>
          </Button>
          {appSettings && (
            <div className="hidden lg:block">
              <ThemeToggle theme={appSettings.theme} onChange={(theme) => void updateTheme(theme)} />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="inline-grid grid-cols-2 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          role="tablist"
          aria-label={t('quizzes.filterAria')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'owned'}
            onClick={() => setActiveTab('owned')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-500 ${
              activeTab === 'owned'
                ? 'bg-brand-600 text-white shadow-xs dark:bg-brand-500'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {t('quizzes.tabs.owned')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'public'}
            onClick={() => setActiveTab('public')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-500 ${
              activeTab === 'public'
                ? 'bg-brand-600 text-white shadow-xs dark:bg-brand-500'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {t('quizzes.tabs.public')}
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row lg:max-w-lg">
          <div className="flex-1">
            <Input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t('quizzes.searchPlaceholder')}
              aria-label={t('quizzes.searchAria')}
              leftIcon={<Search className="size-4" />}
              className="dark:bg-slate-900"
            />
          </div>
          {pairOptions.length > 0 && (
            <div className="sm:w-52">
              <Select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label={t('quizzes.pairFilterAria')}
                className="dark:bg-slate-900"
              >
                <option value="">{t('quizzes.allLanguagePairs')}</option>
                {pairOptions.map((pair) => (
                  <option key={pair} value={pair}>
                    {formatPairLabel(pair)}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      </div>

      {decksQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="h-44 animate-pulse" />
          ))}
        </div>
      ) : decksQuery.isError ? (
        <Card className="border-red-200 bg-red-50/60 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            {extractApiErrorMessage(decksQuery.error, t('quizzes.loadError'))}
          </p>
          <Button variant="secondary" onClick={() => void decksQuery.refetch()} className="mt-4">
            {t('common.retry')}
          </Button>
        </Card>
      ) : quizzes.length === 0 ? (
        <Card className="border-dashed py-12 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Library className="size-6" />
          </div>
          <p className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            {trimmedSearch || categoryFilter
              ? t('quizzes.empty.filtered')
              : activeTab === 'owned'
                ? t('quizzes.empty.ownedTitle')
                : t('quizzes.empty.publicTitle')}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {activeTab === 'owned'
              ? t('quizzes.empty.ownedSubtitle')
              : t('quizzes.empty.publicSubtitle')}
          </p>
          {activeTab === 'owned' && (
            <Button onClick={() => setIsCreateOpen(true)} className="mt-5">
              <Plus className="size-4" />
              <span>{t('quizzes.empty.createAction')}</span>
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <DeckCard
              key={quiz.id}
              deck={quiz}
              mode={activeTab}
              onAddCard={(selected) => navigate(`/cards/new?deckId=${selected.id}`)}
              onEdit={setEditingQuiz}
              onDelete={setDeletingQuiz}
              onClone={setCloningQuiz}
            />
          ))}
        </div>
      )}

      {isCreateOpen && (
        <CreateQuizModal
          pairOptions={pairOptions.length > 0 ? pairOptions : ['en_uk']}
          defaultPair={activeLanguagePair || pairOptions[0] || 'en_uk'}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setIsCreateOpen(false)
          }}
        />
      )}

      {editingQuiz && (
        <EditQuizModal
          key={editingQuiz.id}
          deck={editingQuiz}
          onClose={() => setEditingQuiz(null)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setEditingQuiz(null)
          }}
        />
      )}

      {deletingQuiz && (
        <DeleteQuizModal
          deck={deletingQuiz}
          onClose={() => setDeletingQuiz(null)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setDeletingQuiz(null)
          }}
        />
      )}

      {cloningQuiz && (
        <CloneQuizModal
          key={cloningQuiz.id}
          deck={cloningQuiz}
          onClose={() => setCloningQuiz(null)}
          onSuccess={async () => {
            await queryClient.invalidateQueries({ queryKey: ['decks'] })
            setCloningQuiz(null)
          }}
        />
      )}
    </div>
  )
}

function ModalHeader({
  title,
  description,
  disabled,
  onClose,
}: {
  title: string
  description?: string
  disabled?: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={disabled}
        aria-label={t('common.closeModal')}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <X className="size-4.5" />
      </button>
    </div>
  )
}

function CreateQuizModal({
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
  const { t } = useTranslation()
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
      showToast(i18n.t('quizzes.createModal.successToast'), 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, i18n.t('quizzes.createModal.errorFallback')))
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending) return

    setErrorMessage(null)
    if (!isValidDeckName(name)) {
      setErrorMessage(t('quizzes.validation.invalidName', { max: DECK_NAME_MAX_LENGTH }))
      return
    }
    mutation.mutate()
  }

  return (
    <Modal ariaLabel={t('quizzes.createModal.title')}>
      <ModalHeader
        title={t('quizzes.createModal.title')}
        description={t('quizzes.createModal.description')}
        disabled={mutation.isPending}
        onClose={onClose}
      />
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label={t('quizzes.createModal.nameLabel')}
          value={name}
          disabled={mutation.isPending}
          maxLength={DECK_NAME_MAX_LENGTH}
          onChange={(event) => {
            if (errorMessage) setErrorMessage(null)
            setName(event.target.value)
          }}
          placeholder={t('quizzes.createModal.namePlaceholder')}
          required
        />

        <Select
          label={t('quizzes.createModal.pairLabel')}
          value={pair}
          disabled={mutation.isPending}
          onChange={(event) => setPair(event.target.value)}
        >
          {pairOptions.map((option) => (
            <option key={option} value={option}>
              {formatPairLabel(option)}
            </option>
          ))}
        </Select>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200">
          <input
            type="checkbox"
            checked={isPublic}
            disabled={mutation.isPending}
            onChange={(event) => setIsPublic(event.target.checked)}
            className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>{t('quizzes.createModal.makePublic')}</span>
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
          <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? t('common.creating') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function EditQuizModal({
  deck,
  onClose,
  onSuccess,
}: {
  deck: Deck
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(deck.name)
  const [isPublic, setIsPublic] = useState(deck.isPublic)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: UpdateDeckRequest) =>
      contentApi.updateDeck(deck.id, payload, { skipGlobalErrorToast: true }),
    onSuccess: async () => {
      showToast(i18n.t('quizzes.editModal.successToast'), 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, i18n.t('quizzes.editModal.errorFallback')))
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
        setErrorMessage(t('quizzes.validation.invalidName', { max: DECK_NAME_MAX_LENGTH }))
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
    <Modal ariaLabel={t('quizzes.editModal.title')}>
      <ModalHeader title={t('quizzes.editModal.title')} disabled={mutation.isPending} onClose={onClose} />
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label={t('quizzes.editModal.nameLabel')}
          value={name}
          disabled={mutation.isPending || deck.isMain}
          maxLength={DECK_NAME_MAX_LENGTH}
          onChange={(event) => {
            if (errorMessage) setErrorMessage(null)
            setName(event.target.value)
          }}
        />

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200">
          <input
            type="checkbox"
            checked={isPublic}
            disabled={mutation.isPending || deck.isMain}
            onChange={(event) => setIsPublic(event.target.checked)}
            className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>{t('quizzes.editModal.isPublic')}</span>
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
          <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={mutation.isPending || deck.isMain}>
            {mutation.isPending ? t('quizzes.editModal.saving') : t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function DeleteQuizModal({
  deck,
  onClose,
  onSuccess,
}: {
  deck: Deck
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const { t } = useTranslation()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => contentApi.deleteDeck(deck.id, { skipGlobalErrorToast: true }),
    onSuccess: async () => {
      showToast(i18n.t('quizzes.deleteModal.successToast'), 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, i18n.t('quizzes.deleteModal.errorFallback')))
    },
  })

  return (
    <Modal ariaLabel={t('quizzes.deleteModal.aria')}>
      <ModalHeader title={t('quizzes.deleteModal.title')} disabled={mutation.isPending} onClose={onClose} />
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {t('quizzes.deleteModal.confirmText', { name: deck.name })}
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
        <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant="danger"
          disabled={mutation.isPending || deck.isMain}
          onClick={() => {
            setErrorMessage(null)
            mutation.mutate()
          }}
        >
          {mutation.isPending ? t('common.deleting') : t('common.delete')}
        </Button>
      </div>
    </Modal>
  )
}

function CloneQuizModal({
  deck,
  onClose,
  onSuccess,
}: {
  deck: Deck
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const { t } = useTranslation()
  const [newDeckName, setNewDeckName] = useState(() =>
    t('quizzes.cloneModal.defaultCopyName', { name: deck.name }),
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (trimmedName: string) =>
      contentApi.cloneDeck(
        deck.id,
        trimmedName ? { newDeckName: trimmedName } : {},
        { skipGlobalErrorToast: true },
      ),
    onSuccess: async () => {
      showToast(i18n.t('quizzes.cloneModal.successToast'), 'success')
      await onSuccess()
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, i18n.t('quizzes.cloneModal.errorFallback')))
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending || deck.isMain) return

    setErrorMessage(null)
    const trimmed = newDeckName.trim()
    if (trimmed.length > 0 && !isValidDeckName(trimmed)) {
      setErrorMessage(t('quizzes.validation.invalidName', { max: DECK_NAME_MAX_LENGTH }))
      return
    }
    mutation.mutate(trimmed)
  }

  return (
    <Modal ariaLabel={t('quizzes.cloneModal.title')}>
      <ModalHeader
        title={t('quizzes.cloneModal.title')}
        description={t('quizzes.cloneModal.description', { name: deck.name })}
        disabled={mutation.isPending}
        onClose={onClose}
      />
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label={t('quizzes.cloneModal.nameLabel')}
          value={newDeckName}
          disabled={mutation.isPending || deck.isMain}
          maxLength={DECK_NAME_MAX_LENGTH}
          onChange={(event) => {
            if (errorMessage) setErrorMessage(null)
            setNewDeckName(event.target.value)
          }}
          placeholder={t('quizzes.cloneModal.namePlaceholder')}
        />

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={mutation.isPending || deck.isMain}>
            {mutation.isPending ? t('quizzes.cloneModal.submitting') : t('quizzes.cloneModal.submit')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
