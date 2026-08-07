import { create } from 'zustand'

interface StudyState { currentCard: number; totalCards: number; next: () => void; reset: () => void }
export const useStudyStore = create<StudyState>((set) => ({ currentCard: 0, totalCards: 10, next: () => set((state) => ({ currentCard: Math.min(state.currentCard + 1, state.totalCards) })), reset: () => set({ currentCard: 0 }) }))
