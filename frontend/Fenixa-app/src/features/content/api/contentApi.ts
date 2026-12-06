import type { AxiosRequestConfig } from 'axios'
import { http } from '../../../shared/api/http'
import type {
  AddCardRequest,
  AddCardResponse,
  CardDetails,
  CloneDeckRequest,
  CloneDeckResponse,
  CreateDeckRequest,
  CreateDeckResponse,
  DeckCardsResponse,
  DecksResponse,
  GetDecksParams,
  UpdateCardRequest,
  UpdateDeckRequest,
} from '../types'

export const contentApi = {
  getDecks: (params?: GetDecksParams) =>
    http.get<DecksResponse>('/content/decks', { params: { page: 1, pageSize: 100, ...params } }),

  createDeck: (data: CreateDeckRequest, config?: AxiosRequestConfig) =>
    http.post<CreateDeckResponse>('/content/decks', data, config),

  updateDeck: (deckId: string, data: UpdateDeckRequest, config?: AxiosRequestConfig) =>
    http.put(`/content/decks/${deckId}`, data, config),

  deleteDeck: (deckId: string, config?: AxiosRequestConfig) =>
    http.delete(`/content/decks/${deckId}`, config),

  cloneDeck: (sourceDeckId: string, data: CloneDeckRequest, config?: AxiosRequestConfig) =>
    http.post<CloneDeckResponse>(`/content/decks/${sourceDeckId}/copies`, data, config),

  getDeckCards: (deckId: string, params: { page: number; pageSize: number }) =>
    http.get<DeckCardsResponse>(`/content/decks/${deckId}/cards`, { params }),

  getDefaultDeckCards: (params: { activeLanguagePair: string; page: number; pageSize: number }) =>
    http.get<DeckCardsResponse>('/content/decks/default/cards', { params }),

  getCardById: (cardId: string) =>
    http.get<CardDetails>(`/content/cards/${cardId}`),

  addCard: (deckId: string, data: AddCardRequest, config?: AxiosRequestConfig) =>
    http.post<AddCardResponse>(`/content/decks/${deckId}/cards`, data, config),

  updateCard: (deckId: string, cardId: string, data: UpdateCardRequest, config?: AxiosRequestConfig) =>
    http.put(`/content/decks/${deckId}/cards/${cardId}`, data, config),

  deleteCard: (deckId: string, cardId: string, config?: AxiosRequestConfig) =>
    http.delete(`/content/decks/${deckId}/cards/${cardId}`, config),
}
