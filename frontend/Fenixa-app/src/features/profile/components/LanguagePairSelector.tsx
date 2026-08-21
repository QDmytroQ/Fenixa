import { useState } from 'react'
import { languages, getLanguageLabel } from '../../../shared/constants/languages'
import { useAppSettings } from '../AppSettingsProvider'

export function LanguagePairSelector() {
  const { appSettings, languagePairs, setCurrentLanguagePair, createLanguagePair } = useAppSettings()
  const [isOpen, setIsOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [learningLanguage, setLearningLanguage] = useState('en')
  const [translationLanguage, setTranslationLanguage] = useState('uk')
  const [saving, setSaving] = useState(false)

  const activePair = appSettings?.activeLanguagePair ?? ''
  const activeLabel = activePair.split('_').map(getLanguageLabel).join(' → ')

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

  return <>
    <div className="relative">
      <button onClick={() => setIsOpen((open) => !open)} className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800" type="button" aria-expanded={isOpen}>
        <span aria-hidden>🌐</span><span>{activeLabel}</span><span className="text-xs text-slate-400">⌄</span>
      </button>
      {isOpen && <div className="absolute left-0 top-full z-30 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        {languagePairs.map((pair) => {
          const value = `${pair.learningLanguage}_${pair.translationLanguage}`
          return <button key={pair.id} onClick={() => void selectPair(pair.id)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800 ${value === activePair ? 'font-bold text-brand-700 dark:text-brand-300' : ''}`} type="button">
            <span>{getLanguageLabel(pair.learningLanguage)} → {getLanguageLabel(pair.translationLanguage)}</span>{value === activePair && <span>✓</span>}
          </button>
        })}
        <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-700"><button onClick={() => { setIsOpen(false); setIsCreating(true) }} className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-slate-800" type="button">＋ Створити мовну пару</button></div>
      </div>}
    </div>
    {isCreating && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true" aria-label="Створити мовну пару">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900">
        <h2 className="text-xl font-bold">Нова мовна пара</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Оберіть мову, яку вивчаєте, та мову перекладу.</p>
        <label className="mt-5 block text-sm font-medium">Вивчаю<select value={learningLanguage} onChange={(event) => { const next = event.target.value; setLearningLanguage(next); if (next === translationLanguage) setTranslationLanguage(languages.find((language) => language.code !== next)?.code ?? '') }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800">{languages.map((language) => <option key={language.code} value={language.code}>{language.flag} {language.label}</option>)}</select></label>
        <label className="mt-4 block text-sm font-medium">Переклад<select value={translationLanguage} onChange={(event) => setTranslationLanguage(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800">{languages.filter((language) => language.code !== learningLanguage).map((language) => <option key={language.code} value={language.code}>{language.flag} {language.label}</option>)}</select></label>
        <div className="mt-6 flex justify-end gap-3"><button onClick={() => setIsCreating(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800" type="button">Скасувати</button><button onClick={() => void createPair()} disabled={saving || learningLanguage === translationLanguage} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50" type="button">{saving ? 'Створюємо…' : 'Створити'}</button></div>
      </div>
    </div>}
  </>
}
