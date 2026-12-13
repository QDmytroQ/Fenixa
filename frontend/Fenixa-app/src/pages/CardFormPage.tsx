import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ImageOff, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { contentApi } from '../features/content/api/contentApi'
import type { CardDetails } from '../features/content/types'
import { findDefaultDeck } from '../features/content/utils'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { useStudy } from '../features/study/StudyProvider'
import { getLanguageLabel } from '../shared/constants/languages'
import { i18n } from '../shared/i18n'
import { Button } from '../shared/ui/Button'
import { Card } from '../shared/ui/Card'
import { Input, Textarea } from '../shared/ui/Input'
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
  const { t } = useTranslation()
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
      <Card className="mx-auto w-full max-w-xl space-y-4 p-6 sm:p-8">
        <div className="h-9 w-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-11 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </Card>
    )
  }

  if (isEditing && cardQuery.isError) {
    return (
      <Card className="mx-auto w-full max-w-xl p-6 text-center sm:p-8">
        <h2 className="text-lg font-bold text-slate-950 dark:text-slate-50">{t('cardForm.loadErrorTitle')}</h2>
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
          {extractApiErrorMessage(cardQuery.error, t('cardForm.loadErrorFallback'))}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="secondary" onClick={() => navigate(deckIdFromQuery ? '/quizzes' : '/')}>
            {t('cardForm.goBack')}
          </Button>
          <Button onClick={() => void cardQuery.refetch()}>{t('common.retry')}</Button>
        </div>
      </Card>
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
      <Card className="mx-auto w-full max-w-xl p-6 text-center sm:p-8">
        <h2 className="text-lg font-bold text-slate-950 dark:text-slate-50">{t('cardForm.deckNotFoundTitle')}</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {t('cardForm.deckNotFoundDescription')}
        </p>
        <div className="mt-6 flex justify-center">
          <Button onClick={() => navigate('/')}>{t('cardForm.goHome')}</Button>
        </div>
      </Card>
    )
  }

  return (
    <CardFormEditor
      key={isEditing ? cardQuery.data!.id : `new-${resolvedDeckId}`}
      cardId={cardId}
      initialCard={cardQuery.data}
      resolvedDeckId={resolvedDeckId}
      deckName={targetDeck?.isMain ? t('cardForm.mainDeck') : targetDeck?.name}
      isMainDeck={isMainDeck}
      languagePair={pairToDisplay}
      returnPath={deckIdFromQuery ? '/quizzes' : '/'}
    />
  )
}

interface CardFormEditorProps {
  cardId?: string
  initialCard?: CardDetails
  resolvedDeckId: string
  deckName?: string
  isMainDeck: boolean
  languagePair: string
  returnPath: string
}

function CardFormEditor({
  cardId,
  initialCard,
  resolvedDeckId,
  deckName,
  isMainDeck,
  languagePair,
  returnPath,
}: CardFormEditorProps) {
  const { t } = useTranslation()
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
  const learningLanguageLabel = getLanguageLabel(learningLanguage)
  const translationLanguageLabel = getLanguageLabel(translationLanguage)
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
      showToast(i18n.t(isEditing ? 'cardForm.toasts.updated' : 'cardForm.toasts.saved'), 'success')
      navigate(returnPath, { replace: true })
    },
    onError: (error) => {
      setErrorMessage(extractApiErrorMessage(error, i18n.t('cardForm.errors.saveFailed')))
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
      showToast(i18n.t('cardForm.toasts.deleted'), 'success')
      navigate(returnPath, { replace: true })
    },
    onError: (error) => {
      setIsDeleteModalOpen(false)
      setErrorMessage(extractApiErrorMessage(error, i18n.t('cardForm.errors.deleteFailed')))
    },
  })

  const isPending = saveMutation.isPending || deleteMutation.isPending

  const addTag = () => {
    setErrorMessage(null)
    const tag = tagInput.trim()
    if (!tag) return

    if (tag.length > CARD_TAG_MAX_LENGTH) {
      setErrorMessage(t('cardForm.errors.tagTooLong', { max: CARD_TAG_MAX_LENGTH }))
      return
    }
    if (tags.length >= CARD_MAX_TAGS) {
      setErrorMessage(t('cardForm.errors.tooManyTags', { max: CARD_MAX_TAGS }))
      return
    }
    if (tags.some((item) => item.toLowerCase() === tag.toLowerCase())) {
      setErrorMessage(t('cardForm.errors.duplicateTag'))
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
      setErrorMessage(t('cardForm.errors.frontRequired', { language: learningLanguageLabel }))
      return
    }
    if (trimmedFront.length > CARD_FRONT_MAX_LENGTH) {
      setErrorMessage(t('cardForm.errors.frontTooLong', { max: CARD_FRONT_MAX_LENGTH }))
      return
    }

    if (!trimmedBack) {
      setErrorMessage(t('cardForm.errors.backRequired', { language: translationLanguageLabel }))
      return
    }
    if (trimmedBack.length > CARD_BACK_MAX_LENGTH) {
      setErrorMessage(t('cardForm.errors.backTooLong', { max: CARD_BACK_MAX_LENGTH }))
      return
    }

    if (trimmedContext.length > CARD_CONTEXT_MAX_LENGTH) {
      setErrorMessage(t('cardForm.errors.contextTooLong', { max: CARD_CONTEXT_MAX_LENGTH }))
      return
    }

    if (trimmedImageUrl.length > 0 && !isValidHttpUrl(trimmedImageUrl)) {
      setErrorMessage(t('cardForm.errors.invalidImageUrl'))
      return
    }

    if (tags.length > CARD_MAX_TAGS || tags.some((tag) => tag.length > CARD_TAG_MAX_LENGTH)) {
      setErrorMessage(
        t('cardForm.errors.tagsLimitSummary', { maxTags: CARD_MAX_TAGS, maxLen: CARD_TAG_MAX_LENGTH }),
      )
      return
    }

    saveMutation.mutate()
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <Card className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => navigate(returnPath)}
              disabled={isPending}
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              type="button"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="size-4.5" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
                {isEditing ? t('cardForm.editTitle') : t('cardForm.newTitle')}
              </h2>
              {deckName && (
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{deckName}</p>
              )}
            </div>
          </div>

          {isEditing && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsDeleteModalOpen(true)}
              aria-label={t('cardForm.deleteAria')}
              className="grid size-10 shrink-0 place-items-center rounded-xl text-red-600 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 className="size-4.5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <Input
            label={t('cardForm.frontLabel', { language: learningLanguageLabel })}
            labelAction={
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {frontText.length}/{CARD_FRONT_MAX_LENGTH}
              </span>
            }
            value={frontText}
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setFrontText(event.target.value)
            }}
            placeholder={t('cardForm.frontPlaceholder', { language: learningLanguageLabel })}
            maxLength={CARD_FRONT_MAX_LENGTH}
            disabled={isPending}
            required
          />

          <Input
            label={t('cardForm.backLabel', { language: translationLanguageLabel })}
            labelAction={
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {backText.length}/{CARD_BACK_MAX_LENGTH}
              </span>
            }
            value={backText}
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setBackText(event.target.value)
            }}
            placeholder={t('cardForm.backPlaceholder', { language: translationLanguageLabel })}
            maxLength={CARD_BACK_MAX_LENGTH}
            disabled={isPending}
            required
          />

          <Textarea
            label={t('cardForm.contextLabel')}
            labelAction={
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {contextExample.length}/{CARD_CONTEXT_MAX_LENGTH}
              </span>
            }
            value={contextExample}
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setContextExample(event.target.value)
            }}
            placeholder={t('cardForm.contextPlaceholder', { language: learningLanguageLabel })}
            maxLength={CARD_CONTEXT_MAX_LENGTH}
            disabled={isPending}
          />

          <div className="space-y-2">
            <Input
              label={t('cardForm.imageUrlLabel')}
              type="url"
              value={imageUrl}
              disabled={isPending}
              onChange={(event) => {
                if (errorMessage) setErrorMessage(null)
                setImagePreviewError(false)
                setImageUrl(event.target.value)
              }}
              placeholder="https://example.com/image.png"
            />
            {hasValidPreviewUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/50">
                {!imagePreviewError ? (
                  <img
                    src={trimmedImageUrl}
                    alt={t('cardForm.imagePreviewAlt')}
                    onError={() => setImagePreviewError(true)}
                    className="size-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="grid size-14 shrink-0 place-items-center rounded-lg bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <ImageOff className="size-5" />
                  </div>
                )}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {imagePreviewError ? t('cardForm.imagePreviewError') : t('cardForm.imagePreviewOk')}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="card-tag-input" className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t('cardForm.tagsLabel')}
              </label>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {tags.length}/{CARD_MAX_TAGS}
              </span>
            </div>
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  id="card-tag-input"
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
                  placeholder={t('cardForm.addTagPlaceholder')}
                />
              </div>
              <Button
                variant="secondary"
                onClick={addTag}
                disabled={isPending || tags.length >= CARD_MAX_TAGS}
              >
                <Plus className="size-4" />
                <span>{t('cardForm.addTagButton')}</span>
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    disabled={isPending}
                    onClick={() => setTags((items) => items.filter((item) => item !== tag))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-brand-900/60 dark:bg-brand-950/50 dark:text-brand-300 dark:hover:bg-brand-950"
                    type="button"
                    aria-label={t('cardForm.removeTagAria', { tag })}
                  >
                    <span>{tag}</span>
                    <X className="size-3.5" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {isEditing && isMainDeck && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200">
              <input
                type="checkbox"
                checked={resetProgress}
                disabled={isPending}
                onChange={(event) => setResetProgress(event.target.checked)}
                className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{t('cardForm.resetProgress')}</span>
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

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" disabled={isPending} onClick={() => navigate(returnPath)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={isPending} className="flex-1 sm:flex-none sm:min-w-40">
              {saveMutation.isPending
                ? t('cardForm.saving')
                : isEditing
                  ? t('cardForm.updateButton')
                  : t('cardForm.saveButton')}
            </Button>
          </div>
        </form>
      </Card>

      {isDeleteModalOpen && (
        <Modal ariaLabel={t('cardForm.deleteModal.aria')}>
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
              {t('cardForm.deleteModal.title')}
            </h3>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteModalOpen(false)}
              aria-label={t('common.closeModal')}
              className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="size-4.5" />
            </button>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {t('cardForm.deleteModal.confirmText', {
              frontText: frontText.trim() || initialCard?.frontText || '',
            })}
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <Button
              variant="secondary"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
            >
              {deleteMutation.isPending ? t('common.deleting') : t('common.delete')}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
