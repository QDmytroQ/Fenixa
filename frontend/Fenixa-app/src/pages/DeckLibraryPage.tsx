import { DeckCard } from '../features/content/components/DeckCard'
import type { Deck } from '../features/content/types'
import { Button } from '../shared/ui/Button'

const decks: Deck[] = [
  { id: '1', title: 'Spanish essentials', cardCount: 42, updatedAt: 'today' },
  { id: '2', title: 'Biology: cell structure', cardCount: 28, updatedAt: 'yesterday' },
  { id: '3', title: 'Frontend patterns', cardCount: 19, updatedAt: 'Aug 1' },
]

export function DeckLibraryPage() {
  return <div><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-3xl font-bold tracking-tight">Your decks</h1><p className="mt-1 text-slate-600 dark:text-slate-400">Organize the knowledge you want to remember.</p></div><Button>+ New deck</Button></div><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{decks.map((deck) => <DeckCard key={deck.id} deck={deck} />)}</div></div>
}
