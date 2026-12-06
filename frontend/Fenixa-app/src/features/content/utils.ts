import type { Deck } from './types'

export function findDefaultDeck(decks: Deck[], activeLanguagePair: string) {
  return decks.find((deck) => deck.isMain && deck.activeLanguagePair === activeLanguagePair)
}
