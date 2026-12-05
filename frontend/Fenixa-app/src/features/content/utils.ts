import type { Deck } from './types'

export function findDefaultDeck(decks: Deck[], activeLanguagePair: string) {
  const matchingDecks = decks.filter((deck) => deck.activeLanguagePair === activeLanguagePair)
  return matchingDecks.find((deck) => deck.name === '!DefaultDeck') ?? matchingDecks[0]
}
