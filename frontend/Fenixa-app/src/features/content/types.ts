export interface Deck {
  id: string
  name: string
  activeLanguagePair: string
  isMain: boolean
  isPublic: boolean
  cardCount: number
}

export interface DecksResponse {
  decks: Deck[]
  totalCount: number
  page: number
  pageSize: number
}

export interface GetDecksParams {
  visibility?: 'public' | 'private'
  searchTerm?: string
  category?: string
  page?: number
  pageSize?: number
}

export interface CreateDeckRequest {
  name: string
  activeLanguagePair: string
  isPublic: boolean
}

export interface CreateDeckResponse {
  deckId: string
}

export interface UpdateDeckRequest {
  name?: string
  isPublic?: boolean
}

export interface CloneDeckRequest {
  newDeckName?: string
}

export interface CloneDeckResponse {
  newDeckId: string
}

export interface UserCard {
  id: string
  frontText: string
  backText: string
  contextExample: string
  audioUrl: string
  imageUrl: string
  tags: string[]
}

export interface CardDetails extends UserCard {
  deckId: string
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
  deckId?: string | null
  frontText: string
  backText: string
  contextExample: string
  imageUrl?: string
  tagNames: string[]
}

export interface AddCardResponse {
  cardId: string
}

export interface UpdateCardRequest {
  frontText?: string
  backText?: string
  contextExample?: string
  audioUrl?: string
  imageUrl?: string
  tagNames?: string[]
  resetProgress?: boolean
}
