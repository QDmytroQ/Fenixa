import { useRef, useState, type FormEvent } from 'react'
import { useNavigate, useLocation, useParams } from 'react-router'
import { contentApi } from '../features/content/api/contentApi'
import { findDefaultDeck } from '../features/content/utils'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { getLanguageLabel } from '../shared/constants/languages'
import { showToast } from '../shared/ui/toastStore'
import type { UserCard } from '../features/content/types'

export function CardFormPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { cardId } = useParams()
  const { activeLanguagePair } = useAppSettings()
  const inputRef = useRef<HTMLInputElement>(null)

  const cardToEdit = location.state?.cardToEdit as UserCard | undefined
  const isEditing = !!cardId || !!cardToEdit

  const [frontText, setFrontText] = useState(cardToEdit?.frontText ?? '')
  const [backText, setBackText] = useState(cardToEdit?.backText ?? '')
  const [contextExample, setContextExample] = useState(cardToEdit?.contextExample ?? '')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>(cardToEdit?.tags ? [...cardToEdit.tags] : [])
  const [imageUrl, setImageUrl] = useState<string | null>((cardToEdit as any)?.imageUrl ?? null)
  const [isSaving, setIsSaving] = useState(false)

  const [learningLanguage, translationLanguage] = (activeLanguagePair ?? 'en_uk').split('_')

  const addTag = () => {
    const tag = tagInput.trim()
    if (tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase())) {
      setTags((items) => [...items, tag])
    }
    setTagInput('')
  }

  const chooseImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (imageUrl && !imageUrl.startsWith('http')) URL.revokeObjectURL(imageUrl)
    setImageUrl(URL.createObjectURL(file))
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeLanguagePair) {
      showToast('Оберіть активну мовну пару перед збереженням картки.', 'error')
      return
    }
    setIsSaving(true)
    
    try {
      const decksResponse = await contentApi.getDecks({ category: activeLanguagePair })
      const decks = decksResponse.data.decks ?? decksResponse.data.value?.decks
      const deck = findDefaultDeck(decks, activeLanguagePair)
      
      if (!deck) {
        showToast('Не знайдено колоду для активної мовної пари.')
        return
      }

      const payload = {
        frontText,
        backText,
        contextExample,
        tagNames: tags,
        // audioUrl: ..., imageUrl: ... (якщо додаш обробку файлів)
      }

      if (isEditing && (cardId || cardToEdit?.id)) {
        // Виклик PUT запиту з твого бекенду
        const idToUpdate = cardId || cardToEdit!.id
        await contentApi.updateCard(deck.id, idToUpdate, payload)
        showToast('Картку оновлено.', 'success')
      } else {
        // Виклик POST запиту
        await contentApi.addCard(deck.id, { deckId: deck.id, ...payload })
        showToast('Картку збережено.', 'success')
      }
      
      navigate('/')
    } catch (error) {
      showToast('Помилка при збереженні.', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <form onSubmit={(event) => void save(event)} className="space-y-3">
        <div className="grid grid-cols-[2.5rem_1fr_2.5rem] items-center">
          <button onClick={() => navigate(-1)} className="grid size-10 place-items-center rounded-xl text-2xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" type="button" aria-label="Назад">‹</button>
          <div className="flex justify-center">
            <button onClick={() => inputRef.current?.click()} className="grid size-20 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 text-3xl text-slate-400 hover:border-brand-500 hover:text-brand-600 dark:border-slate-600" type="button" aria-label="Вибрати зображення">
              {imageUrl ? <img src={imageUrl} alt="Попередній перегляд" className="size-full object-cover" /> : '▧+'}
            </button>
          </div>
          <span aria-hidden />
        </div>
        
        <input ref={inputRef} onChange={chooseImage} accept="image/*" className="hidden" type="file" />
        <Field value={frontText} onChange={setFrontText} placeholder={getLanguageLabel(learningLanguage)} required />
        <Field value={backText} onChange={setBackText} placeholder={getLanguageLabel(translationLanguage)} required />
        <Field value={contextExample} onChange={setContextExample} placeholder={`Приклад використання (${getLanguageLabel(learningLanguage)})`} multiline />
        
        <div>
          <div className="flex gap-2">
            <input value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addTag() } }} placeholder="Новий тег" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#192333]" />
            <button onClick={addTag} className="rounded-xl border border-brand-500 px-4 font-semibold text-brand-700 dark:text-brand-300" type="button">Додати</button>
          </div>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button key={tag} onClick={() => setTags((items) => items.filter((item) => item !== tag))} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700 dark:bg-slate-800 dark:text-brand-200" type="button">{tag} ×</button>
              ))}
            </div>
          )}
        </div>
        
        <button className="w-full rounded-xl py-2 font-medium text-slate-400" type="button">✧ Приклади та граматика</button>
        <button disabled={isSaving} className="min-h-12 w-full rounded-3xl bg-gradient-to-r from-[#0b9ed9] to-[#19b9ed] text-lg font-semibold text-white shadow-lg shadow-sky-500/25 disabled:opacity-50" type="submit">
          {isSaving ? 'ЗБЕРІГАЄМО…' : (isEditing ? 'ОНОВИТИ' : 'ЗБЕРЕГТИ')}
        </button>
      </form>
    </div>
  )
}

function Field({ value, onChange, placeholder, required, multiline = false }: { value: string; onChange: (value: string) => void; placeholder: string; required?: boolean; multiline?: boolean }) {
  const className = 'w-full border-b-2 border-slate-300 bg-white px-4 py-3 text-lg outline-none placeholder:text-slate-400 focus:border-brand-500 dark:border-slate-600 dark:bg-[#192333]'
  return multiline 
    ? <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={`${className} min-h-20 resize-y`} /> 
    : <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={className} required={required} />
}
