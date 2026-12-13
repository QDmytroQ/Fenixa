import { Copy, Globe, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getLanguageLabel } from '../../../shared/constants/languages'
import { Button } from '../../../shared/ui/Button'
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
  const { t } = useTranslation()
  const actionsDisabled = deck.isMain

  return (
    <Card className="flex flex-col justify-between gap-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            {t('deckCard.cardsCount', { count: deck.cardCount })}
          </p>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
              {deck.isPublic ? <Globe className="size-3" /> : <Lock className="size-3" />}
              <span>{deck.isPublic ? t('deckCard.public') : t('deckCard.private')}</span>
            </span>
          </div>
        </div>

        <h2 className="mt-3 line-clamp-2 text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
          {deck.name}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {formatPair(deck.activeLanguagePair)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        {mode === 'owned' && onAddCard && (
          <Button size="sm" variant="primary" onClick={() => onAddCard(deck)}>
            <Plus className="size-3.5" />
            <span>{t('deckCard.addCard')}</span>
          </Button>
        )}

        {mode === 'owned' && onEdit && (
          <Button
            size="sm"
            variant="secondary"
            disabled={actionsDisabled}
            onClick={() => onEdit(deck)}
            title={t('deckCard.editTitle')}
            aria-label={t('deckCard.editAria', { name: deck.name })}
          >
            <Pencil className="size-3.5" />
            <span>{t('deckCard.edit')}</span>
          </Button>
        )}

        {onClone && (
          <Button
            size="sm"
            variant="secondary"
            disabled={actionsDisabled}
            onClick={() => onClone(deck)}
            title={t('deckCard.cloneTitle')}
            aria-label={t('deckCard.cloneAria', { name: deck.name })}
          >
            <Copy className="size-3.5" />
            <span>{t('deckCard.clone')}</span>
          </Button>
        )}

        {mode === 'owned' && onDelete && (
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => onDelete(deck)}
            title={t('deckCard.deleteTitle')}
            aria-label={t('deckCard.deleteAria', { name: deck.name })}
            className="ml-auto grid size-9 place-items-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </Card>
  )
}
