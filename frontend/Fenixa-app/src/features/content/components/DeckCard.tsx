import { Copy, Globe, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { getLanguageLabel } from '../../../shared/constants/languages'
import { Card } from '../../../shared/ui/Card'
import type { Deck } from '../types'

interface DeckCardProps {
  deck: Deck
  mode: 'owned' | 'public'
  onEdit?: (deck: Deck) => void
  onDelete?: (deck: Deck) => void
  onClone?: (deck: Deck) => void
  onAddCard?: (deck: Deck) => void
}

function formatPair(pair: string) {
  const parts = pair.split('_')
  if (parts.length !== 2) return pair
  return `${getLanguageLabel(parts[0])} → ${getLanguageLabel(parts[1])}`
}

export function DeckCard({ deck, mode, onEdit, onDelete, onClone, onAddCard }: DeckCardProps) {
  const actionsDisabled = deck.isMain

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            {deck.cardCount} карток
          </p>
          <div className="flex items-center gap-1.5">
            {deck.isMain && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                Основна
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {deck.isPublic ? <Globe className="size-3" /> : <Lock className="size-3" />}
              {deck.isPublic ? 'Публічна' : 'Приватна'}
            </span>
          </div>
        </div>

        <h2 className="mt-2.5 line-clamp-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
          {deck.name}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {formatPair(deck.activeLanguagePair)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        {mode === 'owned' && onAddCard && (
          <button
            type="button"
            onClick={() => onAddCard(deck)}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:bg-slate-800 dark:text-brand-300 dark:hover:bg-slate-700"
          >
            <Plus className="size-3.5" />
            <span>Картка</span>
          </button>
        )}

        {mode === 'owned' && onEdit && (
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onEdit(deck)}
            title={actionsDisabled ? 'Основну колоду не можна редагувати' : 'Редагувати колоду'}
            aria-label={`Редагувати ${deck.name}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Pencil className="size-3.5" />
            <span>Змінити</span>
          </button>
        )}

        {onClone && (
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onClone(deck)}
            title={actionsDisabled ? 'Основну колоду не можна клонувати' : 'Клонувати колоду'}
            aria-label={`Клонувати ${deck.name}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Copy className="size-3.5" />
            <span>Клонувати</span>
          </button>
        )}

        {mode === 'owned' && onDelete && (
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onDelete(deck)}
            title={actionsDisabled ? 'Основну колоду не можна видалити' : 'Видалити колоду'}
            aria-label={`Видалити ${deck.name}`}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </Card>
  )
}
