import type { Deck } from '../types'
import { Card } from '../../../shared/ui/Card'

export function DeckCard({ deck }: { deck: Deck }) {
  return <Card><p className="text-xs font-semibold uppercase tracking-wider text-brand-600">{deck.cardCount} cards</p><h2 className="mt-2 text-lg font-semibold">{deck.name}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{deck.activeLanguagePair.replace('_', ' → ')}</p></Card>
}
