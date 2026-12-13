import { Check, ChevronDown, Globe, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getLanguageLabel, isSupportedLanguage, languages, type SupportedLanguage } from '../../../shared/constants/languages'
import { Button } from '../../../shared/ui/Button'
import { Select } from '../../../shared/ui/Input'
import { Modal } from '../../../shared/ui/Modal'
import { useAppSettings } from '../AppSettingsProvider'

export function LanguagePairSelector() {
  const { t } = useTranslation()
  const { activeLanguagePair, languagePairs, setCurrentLanguagePair, createLanguagePair } = useAppSettings()
  const [isOpen, setIsOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [learningLanguage, setLearningLanguage] = useState<SupportedLanguage>('en')
  const [translationLanguage, setTranslationLanguage] = useState<SupportedLanguage>('uk')
  const [saving, setSaving] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const activePair = activeLanguagePair ?? ''
  const activeLabel = activePair
    ? activePair.split('_').map(getLanguageLabel).join(' → ')
    : t('languagePairs.fallbackLabel')

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const selectPair = async (id: string) => {
    await setCurrentLanguagePair(id)
    setIsOpen(false)
  }

  const createPair = async () => {
    setSaving(true)
    try {
      await createLanguagePair(learningLanguage, translationLanguage)
      setIsCreating(false)
      setIsOpen(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-slate-50 sm:text-sm"
          type="button"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        >
          <Globe className="size-4 shrink-0 text-brand-600 dark:text-brand-400" />
          <span className="max-w-36 truncate sm:max-w-none">{activeLabel}</span>
          <ChevronDown
            className={`size-4 shrink-0 text-slate-400 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full z-30 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-0.5" role="listbox" aria-label={t('languagePairs.availableAria')}>
              {languagePairs.map((pair) => {
                const value = `${pair.learningLanguage}_${pair.translationLanguage}`
                const isSelected = value === activePair
                return (
                  <button
                    key={pair.id}
                    onClick={() => void selectPair(pair.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-brand-500 ${
                      isSelected
                        ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                  >
                    <span>
                      {getLanguageLabel(pair.learningLanguage)} → {getLanguageLabel(pair.translationLanguage)}
                    </span>
                    {isSelected && <Check className="size-4 shrink-0" />}
                  </button>
                )
              })}
            </div>

            <div className="mt-1.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
              <button
                onClick={() => {
                  setIsOpen(false)
                  setIsCreating(true)
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-brand-600 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-400 dark:hover:bg-slate-800"
                type="button"
              >
                <Plus className="size-4 shrink-0" />
                <span>{t('languagePairs.createAction')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {isCreating && (
        <Modal ariaLabel={t('languagePairs.modalAria')}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
                {t('languagePairs.modalTitle')}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t('languagePairs.modalDescription')}
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => setIsCreating(false)}
              aria-label={t('common.closeModal')}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="size-4.5" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <Select
              label={t('languagePairs.learningLabel')}
              value={learningLanguage}
              disabled={saving}
              onChange={(event) => {
                const next = event.target.value
                if (!isSupportedLanguage(next)) return
                setLearningLanguage(next)
                if (next === translationLanguage) {
                  const replacement = languages.find((language) => language.code !== next)?.code
                  if (replacement) {
                    setTranslationLanguage(replacement)
                  }
                }
              }}
            >
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.label}
                </option>
              ))}
            </Select>

            <Select
              label={t('languagePairs.translationLabel')}
              value={translationLanguage}
              disabled={saving}
              onChange={(event) => {
                const next = event.target.value
                if (isSupportedLanguage(next)) {
                  setTranslationLanguage(next)
                }
              }}
            >
              {languages
                .filter((language) => language.code !== learningLanguage)
                .map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
            </Select>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" disabled={saving} onClick={() => setIsCreating(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={() => void createPair()}
                disabled={saving || learningLanguage === translationLanguage}
              >
                {saving ? t('common.creating') : t('common.create')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
