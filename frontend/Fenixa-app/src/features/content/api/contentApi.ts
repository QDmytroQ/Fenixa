import { http } from '../../../shared/api/http'
import type { Deck } from '../types'

export const contentApi = { getDecks: () => http.get<Deck[]>('/content/decks') }
