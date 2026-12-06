import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImageOff, Trash2 } from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { contentApi } from '../features/content/api/contentApi'
import type { CardDetails } from '../features/content/types'
import { findDefaultDeck } from '../features/content/utils'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { useStudy } from '../features/study/StudyProvider'
import { getLanguageLabel } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { Modal } from '../shared/ui/Modal'
import { showToast } from '../shared/ui/toastStore'
import { extractApiErrorMessage } from '../shared/utils/apiError'
import {
  CARD_BACK_MAX_LENGTH,
  CARD_CONTEXT_MAX_LENGTH,
  CARD_FRONT_MAX_LENGTH,
  CARD_MAX_TAGS,
  CARD_TAG_MAX_LENGTH,
  isValidHttpUrl,
} from '../shared/utils/validators'

export function CardFormPage() {
  const navigate = useNavigate()
  const { cardId } = useParams()
  const [searchParams] = useSearchParams()
  const deckIdFromQuery = searchParams.get('deckId')
  const { activeLanguagePair } = useAppSettings()

  const isEditing = Boolean(cardId)

  const cardQuery = useQuery({
    queryKey: ['card', cardId],
    queryFn: async () => (await contentApi.getCardById(cardId!)).data,
    enabled: Boolean(cardId),
  })

  const decksQuery = useQuery({
    queryKey: ['decks', 'owned'],
    queryFn: async () => (await contentApi.getDecks({ page: 1, pageSize: 100 })).data.decks,
  })

  if ((isEditing && cardQuery.isPending) || decksQuery.isPending) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-12 w-full animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    )
  }

  if (isEditing && cardQuery.isError) {
    return (
      <div className="mx-auto w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-[#192333]">
        <h2 className="text-lg font-bold">Не вдалося завантажити картку</h2>
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
          {extractApiErrorMessage(cardQuery.error, 'Картку не знайдено або виникла помилка мережі.')}
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(deckIdFromQuery ? '/decks' : '/')}
            className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Повернутися
          </button>
          <Button type="button" onClick={() => void cardQuery.refetch()}>
            Спробувати ще раз
          </Button>
        </div>
      </div>
    )
  }

  const decks = decksQuery.data ?? []
  const defaultDeck = activeLanguagePair ? findDefaultDeck(decks, activeLanguagePair) : undefined
  const resolvedDeckId = isEditing
    ? (cardQuery.data?.deckId || deckIdFromQuery || defaultDeck?.id || '')
    : (deckIdFromQuery || defaultDeck?.id || '')
  const targetDeck = decks.find((deck) => deck.id === resolvedDeckId)
  const isMainDeck = targetDeck?.isMain ?? false
  const pairToDisplay = targetDeck?.activeLanguagePair || activeLanguagePair || 'en_uk'

  if (!resolvedDeckId) {
    return (
      <div className="mx-auto w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-[#192333]">
        <h2 className="text-lg font-bold">Колоду не знайдено</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Оберіть активну мовну пару або створіть колоду перед додаванням картки.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Button type="button" onClick={() => navigate('/')}>
            На головну
          </Button>
        </div>
      </div>
    )
  }

  return (
    <CardFormEditor
      key={isEditing ? cardQuery.data!.id : `new-${resolvedDeckId}`}
      cardId={cardId}
      initialCard={cardQuery.data}
      resolvedDeckId={resolvedDeckId}
      isMainDeck={isMainDeck}
      languagePair={pairToDisplay}
      returnPath={deckIdFromQuery ? '/decks' : '/'}
    />
  )
}

interface CardFormEditorProps {
  cardId?: string
  initialCard?: CardDetails
  resolvedDeckId: string
  isMainDeck: boolean
  languagePair: string
  returnPath: string
}

function CardFormEditor({
  cardId,
  initialCard,
  resolvedDeckId,
  isMainDeck,
  languagePair,
  returnPath,
}: CardFormEditorProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { activeLanguagePair } = useAppSettings()
  const { refreshProgressSummary } = useStudy()

  const isEditing = Boolean(cardId && initialCard)

  const [frontText, setFrontText] = useState(initialCard?.frontText ?? '')
  const [backText, setBackText] = useState(initialCard?.backText ?? '')
  const [contextExample, setContextExample] = useState(initialCard?.contextExample ?? '')
  const [imageUrl, setImageUrl] = useState(initialCard?.imageUrl ?? '')
  const [imagePreviewError, setImagePreviewError] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>(initialCard?.tags ? [...initialCard.tags] : [])
  const [resetProgress, setResetProgress] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)

  const [learningLanguage, translationLanguage] = languagePair.split('_')
  const trimmedImageUrl = imageUrl.trim()
  const hasValidPreviewUrl = trimmedImageUrl.length > 0 && isValidHttpUrl(trimmedImageUrl)

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmedFront = frontText.trim()
      const trimmedBack = backText.trim()
      const trimmedContext = contextExample.trim()

      if (isEditing && cardId) {
        await contentApi.updateCard(
          resolvedDeckId,
          cardId,
          {
            frontText: trimmedFront,
            backText: trimmedBack,
            contextExample: trimmedContext,
            imageUrl: trimmedImageUrl,
            tagNames: tags,
            ...(isMainDeck ? { resetProgress } : {}),
          },
          { skipGlobalErrorToast: true },
        )
        return
      }

      await contentApi.addCard(
        resolvedDeckId,
        {
          deckId: resolvedDeckId,
          frontText: trimmedFront,
          backText: trimmedBack,
          contextExample: trimmedContext,
          ...(trimmedImageUrl ? { imageUrl: trimmedImageUrl } : {}),
          tagNames: tags,
        },
        { skipGlobalErrorToast: true },
      )
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['decks'] })
      if (cardId) {
        await queryClient.invalidateQueries({ queryKey: ['card', cardId] })
      }
      if (isMainDeck && activeLanguagePair) {
        await refreshProgressSummary(activeLanguagePair)
      }
      showToast(isEditing ? 'Картку оновлено.' : 'Картку збережено.', 'success')
      navigate(returnPath, { replace: true })
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, 'Не вдалося зберегти картку.'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!cardId) return
      await contentApi.deleteCard(resolvedDeckId, cardId, { skipGlobalErrorToast: true })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['decks'] })
      if (cardId) {
        queryClient.removeQueries({ queryKey: ['card', cardId] })
      }
      if (isMainDeck && activeLanguagePair) {
        await refreshProgressSummary(activeLanguagePair)
      }
      showToast('Картку видалено.', 'success')
      navigate(returnPath, { replace: true })
    },
    onError: (error) => {
      setIsDeleteModalOpen(false)
      setErrorMessage(extractApiErrorMessage(error, 'Не вдалося видалити картку.'))
    },
  })

  const isPending = saveMutation.isPending || deleteMutation.isPending

  const addTag = () => {
    setErrorMessage(null)
    const tag = tagInput.trim()
    if (!tag) return

    if (tag.length > CARD_TAG_MAX_LENGTH) {
      setErrorMessage(`Тег не може перевищувати ${CARD_TAG_MAX_LENGTH} символів.`)
      return
    }
    if (tags.length >= CARD_MAX_TAGS) {
      setErrorMessage(`Можна додати не більше ${CARD_MAX_TAGS} тегів.`)
      return
    }
    if (tags.some((item) => item.toLowerCase() === tag.toLowerCase())) {
      setErrorMessage('Такий тег вже додано.')
      return
    }

    setTags((items) => [...items, tag])
    setTagInput('')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isPending) return

    setErrorMessage(null)

    const trimmedFront = frontText.trim()
    const trimmedBack = backText.trim()
    const trimmedContext = contextExample.trim()

    if (!trimmedFront) {
      setErrorMessage(`Введіть слово або фразу (${getLanguageLabel(learningLanguage)}).`)
      return
    }
    if (trimmedFront.length > CARD_FRONT_MAX_LENGTH) {
      setErrorMessage(`Лицьова сторона не може перевищувати ${CARD_FRONT_MAX_LENGTH} символів.`)
      return
    }

    if (!trimmedBack) {
      setErrorMessage(`Введіть переклад (${getLanguageLabel(translationLanguage)}).`)
      return
    }
    if (trimmedBack.length > CARD_BACK_MAX_LENGTH) {
      setErrorMessage(`Переклад не може перевищувати ${CARD_BACK_MAX_LENGTH} символів.`)
      return
    }

    if (trimmedContext.length > CARD_CONTEXT_MAX_LENGTH) {
      setErrorMessage(`Приклад використання не може перевищувати ${CARD_CONTEXT_MAX_LENGTH} символів.`)
      return
    }

    if (trimmedImageUrl.length > 0 && !isValidHttpUrl(trimmedImageUrl)) {
      setErrorMessage('Посилання на зображення має бути коректним HTTP або HTTPS URL.')
      return
    }

    if (tags.length > CARD_MAX_TAGS || tags.some((tag) => tag.length > CARD_TAG_MAX_LENGTH)) {
      setErrorMessage(`Максимум ${CARD_MAX_TAGS} тегів до ${CARD_TAG_MAX_LENGTH} символів кожен.`)
      return
    }

    saveMutation.mutate()
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => navigate(returnPath)}
            disabled={isPending}
            className="grid size-10 place-items-center rounded-xl text-2xl text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
            type="button"
            aria-label="Назад"
          >
            ‹
          </button>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {isEditing ? 'Редагувати картку' : 'Нова картка'}
          </h2>
          {isEditing ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsDeleteModalOpen(true)}
              aria-label="Видалити картку"
              className="grid size-10 place-items-center rounded-xl text-red-500 transition hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-950/30"
            >
              <Trash2 className="size-5" />
            </button>
          ) : (
            <span className="size-10" aria-hidden="true" />
          )}
        </div>

        <Field
          value={frontText}
          onChange={(value) => {
            if (errorMessage) setErrorMessage(null)
            setFrontText(value)
          }}
          placeholder={getLanguageLabel(learningLanguage)}
          maxLength={CARD_FRONT_MAX_LENGTH}
          disabled={isPending}
          required
        />

        <Field
          value={backText}
          onChange={(value) => {
            if (errorMessage) setErrorMessage(null)
            setBackText(value)
          }}
          placeholder={getLanguageLabel(translationLanguage)}
          maxLength={CARD_BACK_MAX_LENGTH}
          disabled={isPending}
          required
        />

        <Field
          value={contextExample}
          onChange={(value) => {
            if (errorMessage) setErrorMessage(null)
            setContextExample(value)
          }}
          placeholder={`Приклад використання (${getLanguageLabel(learningLanguage)})`}
          maxLength={CARD_CONTEXT_MAX_LENGTH}
          disabled={isPending}
          multiline
        />

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            URL зображення (необов’язково)
            <input
              type="url"
              value={imageUrl}
              disabled={isPending}
              onChange={(event) => {
                if (errorMessage) setErrorMessage(null)
                setImagePreviewError(false)
                setImageUrl(event.target.value)
              }}
              placeholder="https://example.com/image.png"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-[#192333] dark:text-slate-100"
            />
          </label>
          {hasValidPreviewUrl && (
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-900/60">
              {!imagePreviewError ? (
                <img
                  src={trimmedImageUrl}
                  alt="Попередній перегляд"
                  onError={() => setImagePreviewError(true)}
                  className="size-16 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <ImageOff className="size-6" />
                </div>
              )}
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {imagePreviewError
                  ? 'Не вдалося завантажити попередній перегляд зображення.'
                  : 'Попередній перегляд зображення'}
              </span>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Теги</span>
            <span>{tags.length}/{CARD_MAX_TAGS}</span>
          </div>
          <div className="mt-1 flex gap-2">
            <input
              value={tagInput}
              disabled={isPending || tags.length >= CARD_MAX_TAGS}
              maxLength={CARD_TAG_MAX_LENGTH}
              onChange={(event) => {
                if (errorMessage) setErrorMessage(null)
                setTagInput(event.target.value)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addTag()
                }
              }}
              placeholder="Новий тег"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-brand-500 disabled:opacity-60 dark:border-slate-700 dark:bg-[#192333]"
            />
            <button
              onClick={addTag}
              disabled={isPending || tags.length >= CARD_MAX_TAGS}
              className="rounded-xl border border-brand-500 px-4 text-sm font-semibold text-brand-700 disabled:opacity-50 dark:text-brand-300"
              type="button"
            >
              Додати
            </button>
          </div>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag}
                  disabled={isPending}
                  onClick={() => setTags((items) => items.filter((item) => item !== tag))}
                  className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700 disabled:opacity-50 dark:bg-slate-800 dark:text-brand-200"
                  type="button"
                >
                  {tag} ×
                </button>
              ))}
            </div>
          )}
        </div>

        {isEditing && isMainDeck && (
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-[#192333] dark:text-slate-200">
            <input
              type="checkbox"
              checked={resetProgress}
              disabled={isPending}
              onChange={(event) => setResetProgress(event.target.checked)}
              className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>Скинути прогрес вивчення для цієї картки</span>
          </label>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <button
          disabled={isPending}
          className="min-h-12 w-full rounded-3xl bg-gradient-to-r from-[#0b9ed9] to-[#19b9ed] text-lg font-semibold text-white shadow-lg shadow-sky-500/25 disabled:opacity-50"
          type="submit"
        >
          {saveMutation.isPending ? 'ЗБЕРІГАЄМО…' : isEditing ? 'ОНОВИТИ' : 'ЗБЕРЕГТИ'}
        </button>
      </form>

      {isDeleteModalOpen && (
        <Modal>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Видалити картку?</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Картку «{frontText.trim() || initialCard?.frontText}» буде видалено без можливості відновлення.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteModalOpen(false)}
              className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Скасувати
            </button>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
              className="min-h-11 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleteMutation.isPending ? 'Видаляємо…' : 'Видалити'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

interface FieldProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  maxLength: number
  disabled?: boolean
  required?: boolean
  multiline?: boolean
}

function Field({
  value,
  onChange,
  placeholder,
  maxLength,
  disabled = false,
  required = false,
  multiline = false,
}: FieldProps) {
  const className =
    'w-full border-b-2 border-slate-300 bg-white px-4 py-3 text-lg outline-none placeholder:text-slate-400 focus:border-brand-500 disabled:opacity-60 dark:border-slate-600 dark:bg-[#192333]'

  return (
    <div>
      {multiline ? (
        <textarea
          value={value}
          disabled={disabled}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={`${className} min-h-20 resize-y`}
        />
      ) : (
        <input
          value={value}
          disabled={disabled}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={className}
          required={required}
        />
      )}
      <p className="mt-1 text-right text-xs text-slate-400">
        {value.length}/{maxLength}
      </p>
    </div>
  )
}
