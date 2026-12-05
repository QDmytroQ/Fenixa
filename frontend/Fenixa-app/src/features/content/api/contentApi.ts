import { http } from '../../../shared/api/http'
import type { AddCardRequest, DeckCardsResponse, DecksResponse, UpdateCardRequest } from '../types'

export const contentApi = {
  getDecks: (params?: { category?: string }) => 
    http.get<DecksResponse>('/content/decks', { params: { page: 1, pageSize: 100, ...params } }),
  
  getDeckCards: (deckId: string, params?: { page: number; pageSize: number }) => 
    http.get<DeckCardsResponse>(`/content/decks/${deckId}/cards`, { params }),
  
  getDefaultDeckCards: (params: { page: number; pageSize: number }) => 
    http.get<DeckCardsResponse>('/content/decks/default/cards', { params }),
  
  addCard: (deckId: string, data: AddCardRequest) => 
    http.post(`/content/decks/${deckId}/cards`, data),
  
  updateCard: (deckId: string, cardId: string, data: UpdateCardRequest) => 
    http.put(`/content/decks/${deckId}/cards/${cardId}`, data),
}