export interface Deck {
  id: string
  name: string
  activeLanguagePair: string
  isPublic: boolean
  cardCount: number
}

export interface DecksResponse {
  decks: Deck[]
  totalCount: number
  page: number
  pageSize: number
}

export interface UserCard {
  id: string
  frontText: string
  backText: string
  contextExample: string
  audioUrl: string
  tags: string[]
}

export interface DeckCardsResponse {
  deckId: string
  deckName: string
  page: number
  pageSize: number
  cardsCount: number
  cards: UserCard[]
}

export interface AddCardRequest {
  deckId: string | null
  frontText: string
  backText: string
  contextExample: string
  tagNames: string[]
}

export interface UpdateCardRequest {
  frontText?: string;
  backText?: string;
  contextExample?: string;
  audioUrl?: string;
  tagNames?: string[];
}
