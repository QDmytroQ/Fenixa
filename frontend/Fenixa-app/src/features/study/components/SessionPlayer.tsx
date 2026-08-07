import { Button } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { useStudyStore } from '../store/studyStore'

export function SessionPlayer() { const { currentCard, totalCards, next } = useStudyStore(); return <Card className="mx-auto max-w-xl text-center"><p className="text-sm text-slate-500">Card {Math.min(currentCard + 1, totalCards)} of {totalCards}</p><div className="my-8 rounded-xl bg-slate-50 p-10 text-xl font-medium dark:bg-slate-800">What does this concept mean?</div><Button onClick={next} className="w-full sm:w-auto">I know this →</Button></Card> }
