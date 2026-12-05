import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { ArrowLeft, ArrowUp, BookOpen, Check, Eye, Languages, MessageCircle, Moon, Pencil, Undo2, Volume2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import defaultWordImage from '../../../assets/default_word_image_icon.webp'
import { showToast } from '../../../shared/ui/toastStore'
import { useAppSettings } from '../../profile/AppSettingsProvider'
import { studyApi } from '../api/studyApi'
import type { CardReviewItem, FillInTheBlankExerciseDto, FlashcardExerciseDto, MatchWordsExerciseDto, ReviewRating, StudyExercise, WriteWordExerciseDto } from '../types'

const SWIPE_THRESHOLD = 100
const SESSION_SIZE = 20
const isFlashcard = (item?: StudyExercise): item is FlashcardExerciseDto => item?.type === 'flashcard'
const sessionCards = (response: unknown): StudyExercise[] => Array.isArray(response) ? response : ((response as { cards?: StudyExercise[] })?.cards ?? [])

export function SessionPlayer() {
  const navigate = useNavigate()
  const { activeLanguagePair } = useAppSettings()
  const [exercises, setExercises] = useState<StudyExercise[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [prefetching, setPrefetching] = useState(false)
  const [serverExhausted, setServerExhausted] = useState(false)
  const [reviewSaving, setReviewSaving] = useState(false)
  const [completed, setCompleted] = useState(0)
  const requestInFlight = useRef(false), initialLoadDone = useRef(false), pendingReviews = useRef<CardReviewItem[]>([]), reviewInFlight = useRef(false)

  const loadSession = useCallback(async (initial = false) => {
    const pair = activeLanguagePair
    if (!pair || requestInFlight.current) return
    requestInFlight.current = true
    initial ? setLoading(true) : setPrefetching(true)
    try {
      const { data } = await studyApi.getStudySession(pair, SESSION_SIZE)
      const incoming = sessionCards(data)
      setExercises(current => initial ? incoming : [...current, ...incoming])
      if (incoming.length === 0) setServerExhausted(true)
    } catch { setServerExhausted(true); showToast('Не вдалося завантажити вправи. Спробуйте ще раз.') }
    finally { requestInFlight.current = false; initialLoadDone.current = true; initial ? setLoading(false) : setPrefetching(false) }
  }, [activeLanguagePair])
  useEffect(() => { if (activeLanguagePair && !initialLoadDone.current) void loadSession(true) }, [activeLanguagePair, loadSession])
  const remaining = exercises.length - currentIndex
  useEffect(() => { if (initialLoadDone.current && remaining <= 2 && !serverExhausted && !requestInFlight.current) void loadSession() }, [loadSession, remaining, serverExhausted])
  const flushReviews = useCallback(async (force = false) => {
    if (reviewInFlight.current || !pendingReviews.current.length) return
    const batch = pendingReviews.current.splice(0, force ? pendingReviews.current.length : 3)
    reviewInFlight.current = true; setReviewSaving(true)
    try { await studyApi.reviewCards(batch) } catch { pendingReviews.current.unshift(...batch); showToast('Оцінку картки не вдалося зберегти — спробуємо ще раз.') }
    finally { reviewInFlight.current = false; setReviewSaving(false); if (pendingReviews.current.length >= 3) void flushReviews() }
  }, [])
  const finishExercise = useCallback((exercise: StudyExercise, rating: ReviewRating = 'Good') => {
    if (exercise.isFsrsTarget && exercise.direction && exercise.cardIds[0]) {
      pendingReviews.current.push({ cardId: exercise.cardIds[0], direction: exercise.direction, rating })
      const targetsAhead = exercises.slice(currentIndex + 1).filter(item => item.isFsrsTarget).length
      if (pendingReviews.current.length >= 3 || targetsAhead < 3) void flushReviews(targetsAhead < 3)
    }
    setCompleted(value => value + 1); setCurrentIndex(value => value + 1)
  }, [currentIndex, exercises, flushReviews])
  const finished = initialLoadDone.current && serverExhausted && currentIndex >= exercises.length && !prefetching
  useEffect(() => { if (finished) void flushReviews(true) }, [finished, flushReviews])
  const current = exercises[currentIndex], next = exercises[currentIndex + 1]
  return <main className="relative mx-auto flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-[#f4f7fd] px-5 pb-[max(1.35rem,env(safe-area-inset-bottom))] pt-[max(4.35rem,env(safe-area-inset-top))] lg:pt-[1.35rem] text-[#31363b]">
    <header className="flex h-10 items-center justify-between px-1"><button onClick={() => navigate('/')} className="grid size-10 place-items-center text-[#394047]" aria-label="Назад"><ArrowLeft className="size-7 stroke-[2.5]" /></button><div className="relative grid size-10 place-items-center text-[#b5b5b1]"><Moon className="size-7 fill-current stroke-0" /><span className="absolute top-3 text-[11px] font-bold text-white">{completed}</span><span className="absolute -right-1 -top-1 text-[9px] tracking-tighter">zZ</span></div></header>
    <section className="relative flex min-h-0 flex-1 items-stretch justify-center pt-10">{!activeLanguagePair ? <MissingLanguagePair onBack={() => navigate('/')} /> : loading ? <LoadingCard /> : finished ? <ResultsCard completed={completed} saving={reviewSaving} onBack={() => navigate('/')} /> : current ? <ExerciseRenderer exercise={current} next={next} onComplete={finishExercise} /> : <p className="self-center text-sm font-medium text-slate-400">Завантажуємо наступні картки…</p>}</section>
  </main>
}

function ExerciseRenderer({ exercise, next, onComplete }: { exercise: StudyExercise; next?: StudyExercise; onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void }) {
  if (exercise.type === 'flashcard') return <FlashcardExercise exercise={exercise} next={isFlashcard(next) ? next : undefined} onComplete={onComplete} />
  if (exercise.type === 'fillInTheBlank') return <FillBlankExercise exercise={exercise} onComplete={onComplete} />
  if (exercise.type === 'matchWords') return <MatchWordsExercise exercise={exercise} onComplete={onComplete} />
  return <WriteWordExercise exercise={exercise} onComplete={onComplete} />
}

function FlashcardExercise({ exercise, onComplete }: { exercise: FlashcardExerciseDto; next?: FlashcardExerciseDto; onComplete: (exercise: StudyExercise, rating?: ReviewRating) => void }) {
  const x = useMotionValue(0), y = useMotionValue(0), rotate = useTransform(x, [-300, 0, 300], [-12, 0, 12])
  const goodOpacity = useTransform(x, [0, SWIPE_THRESHOLD, 220], [0, .85, 1], { clamp: true }), againOpacity = useTransform(x, [-220, -SWIPE_THRESHOLD, 0], [1, .85, 0], { clamp: true }), hardOpacity = useTransform(y, [-220, -SWIPE_THRESHOLD, 0], [1, .85, 0], { clamp: true })
  const [revealed, setRevealed] = useState(false), [exit, setExit] = useState<'again' | 'good' | 'hard' | null>(null)
  useEffect(() => { setRevealed(false); setExit(null); x.set(0); y.set(0) }, [exercise, x, y])
  const complete = (action: 'again' | 'good' | 'hard') => { setExit(action); window.setTimeout(() => onComplete(exercise, action === 'good' ? 'Good' : action === 'hard' ? 'Hard' : 'Again'), 175) }
  const endDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => { if (info.offset.x >= SWIPE_THRESHOLD) complete('good'); else if (info.offset.x <= -SWIPE_THRESHOLD) complete('again'); else if (info.offset.y <= -SWIPE_THRESHOLD) complete('hard') }
  const exitAnimation = exit === 'good' ? { x: window.innerWidth * 1.3, opacity: 0 } : exit === 'again' ? { x: -window.innerWidth * 1.3, opacity: 0 } : exit === 'hard' ? { y: -window.innerHeight, opacity: 0 } : { x: 0, y: 0, opacity: 1 }
  return <div className="relative h-full w-full select-none"><DeckCard className="absolute inset-x-1 bottom-3 top-3 rotate-[3deg]" /><DeckCard className="absolute inset-x-1 bottom-2 top-2 -rotate-[2deg]" /><motion.div style={{ opacity: againOpacity }} className="pointer-events-none absolute left-1/2 -top-20 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#fff1ee] px-4 py-2 text-sm font-semibold text-[#cc5b50] shadow-sm"><Undo2 className="size-4" />Вчити знову</motion.div><motion.div style={{ opacity: goodOpacity }} className="pointer-events-none absolute left-1/2 -top-20 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#eaf8ec] px-4 py-2 text-sm font-semibold text-[#439956] shadow-sm"><Check className="size-4" />Знаю</motion.div><motion.div style={{ opacity: hardOpacity }} className="pointer-events-none absolute left-1/2 -top-20 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#fff6e6] px-4 py-2 text-sm font-semibold text-[#c98b31] shadow-sm"><ArrowUp className="size-4" />Майже</motion.div><motion.article key={exercise.cardIds.join('-')} drag={revealed && !exit} dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={.55} onDragEnd={endDrag} style={{ x, y, rotate }} animate={exitAnimation} transition={{ type: 'spring', stiffness: 396, damping: 26 }} onClick={() => !revealed && setRevealed(true)} className={`absolute inset-x-3 bottom-4 top-0 z-20 overflow-hidden rounded-[1.45rem] border border-[#d8d8d8] bg-white px-8 py-7 shadow-[0_14px_30px_rgba(85,103,126,.05)] ${revealed ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}><FlashcardFace exercise={exercise} revealed={revealed} onReveal={() => setRevealed(true)} /></motion.article></div>
}
function DeckCard({ className = '' }: { className?: string }) { return <div className={`rounded-[1.45rem] border border-[#dbdbdb] bg-white ${className}`} /> }
function FlashcardFace({ exercise, revealed, onReveal }: { exercise: FlashcardExerciseDto; revealed: boolean; onReveal: () => void }) {
  const target = exercise.direction === 'BackToFront' ? exercise.backText : exercise.frontText, translation = exercise.direction === 'BackToFront' ? exercise.frontText : exercise.backText
  const play = (event: React.MouseEvent) => { event.stopPropagation(); if (exercise.audioUrl) void new Audio(exercise.audioUrl).play().catch(() => showToast('Аудіо для цього слова недоступне.')) }
  return <div className="flex size-full flex-col text-center">{revealed ? <><img src={exercise.imageUrl || defaultWordImage} alt="" className="mx-auto mt-[19vh] size-32 object-contain lg:mt-14 lg:size-28" /><p className="mt-7 text-xl font-normal text-[#767676] lg:mt-4 lg:text-lg">{translation}</p><div className="mt-6 flex items-center justify-center gap-2 lg:mt-4"><button onClick={play} className="text-[#71b8ed]" aria-label="Прослухати"><Volume2 className="size-7 stroke-[1.7]" /></button><p className="text-[26px] font-normal leading-none tracking-tight text-[#363636] lg:text-2xl">{target}</p></div><div className="mx-auto mt-10 h-px w-full bg-[#e6e6e6] lg:mt-6" /><div className="mt-10 flex items-start text-left lg:mt-6"><button onClick={play} className="mr-2 shrink-0 text-[#71b8ed]" aria-label="Прослухати приклад"><Volume2 className="size-7 stroke-[1.7]" /></button><p className="text-center text-[17px] leading-8 text-[#424242] lg:text-[15px] lg:leading-6">{exercise.contextExample}</p></div><div className="mt-10 flex justify-center gap-7 text-[#71b8ed] lg:mt-6"><UtilityIcon icon={<BookOpen />} /><UtilityIcon icon={<Languages />} /><UtilityIcon icon={<MessageCircle />} /><UtilityIcon icon={<Pencil />} /></div></> : <><div className="mt-[30vh] lg:mt-24"><p className="text-base leading-7 text-slate-500">{exercise.contextExample || 'Торкніться картки, щоб побачити відповідь'}</p><div className="mx-auto mt-5 h-7 w-36 rounded-md bg-[#edf1f4] blur-[2px]" /></div><button onClick={event => { event.stopPropagation(); onReveal() }} className="mx-auto mt-auto grid size-14 place-items-center text-[#71b8ed]" aria-label="Показати відповідь"><Eye className="size-7 stroke-[1.7]" /></button><p className="mt-3 text-xs text-slate-400">Торкніться, щоб відкрити відповідь</p></>}</div>
}
function ExerciseShell({ title, children }: { title: string; children: ReactNode }) { return <article className="w-full rounded-[2rem] bg-white p-7 text-center shadow-[0_18px_45px_rgba(78,108,137,.16)]"><p className="text-[10px] font-extrabold tracking-[.14em] text-[#ea8b35]">ВПРАВА</p><h2 className="mt-2 text-2xl font-extrabold">{title}</h2>{children}</article> }
function FillBlankExercise({ exercise, onComplete }: { exercise: FillInTheBlankExerciseDto; onComplete: (exercise: StudyExercise) => void }) { const [value, setValue] = useState(''), correct = value.trim().toLowerCase() === exercise.wordToInsert.trim().toLowerCase(); return <ExerciseShell title="Заповніть пропуск"><p className="mt-8 text-lg font-semibold leading-8">{exercise.sentenceWithBlank}</p><input value={value} onChange={event => setValue(event.target.value)} className="mt-8 w-full rounded-2xl border-2 border-[#dcecf3] px-4 py-3 text-center outline-none focus:border-[#55b4d8]" placeholder="Введіть слово" /><p className="mt-4 text-sm text-slate-400">{exercise.translation}</p><button onClick={() => correct ? onComplete(exercise) : showToast('Спробуйте ще раз.')} className="mt-8 w-full rounded-2xl bg-[#53b3d8] py-3 font-bold text-white">Перевірити</button></ExerciseShell> }
function MatchWordsExercise({ exercise, onComplete }: { exercise: MatchWordsExerciseDto; onComplete: (exercise: StudyExercise) => void }) { const [selected, setSelected] = useState<string | null>(null), [matched, setMatched] = useState<string[]>([]); const choices = useMemo(() => [...exercise.targets].sort(() => Math.random() - .5), [exercise]); const choose = (kind: 'p' | 't', id: string) => { const candidate = `${kind}:${id}`; if (!selected) return setSelected(candidate); if (selected === candidate) return setSelected(null); const [selectedKind, selectedId] = selected.split(':') as ['p' | 't', string]; const isPair = selectedKind !== kind && selectedId === id; if (isPair) { const next = [...matched, id]; setMatched(next); setSelected(null); if (next.length === exercise.prompts.length) window.setTimeout(() => onComplete(exercise), 250) } else setSelected(candidate) }; return <ExerciseShell title="Знайдіть пари"><div className="mt-7 grid grid-cols-2 gap-3">{exercise.prompts.map(item => <Choice key={item.cardId} text={item.text} active={selected === `p:${item.cardId}`} done={matched.includes(item.cardId)} onClick={() => choose('p', item.cardId)} />)}{choices.map(item => <Choice key={`target-${item.cardId}`} text={item.text} active={selected === `t:${item.cardId}`} done={matched.includes(item.cardId)} onClick={() => choose('t', item.cardId)} />)}</div></ExerciseShell> }
function WriteWordExercise({ exercise, onComplete }: { exercise: WriteWordExerciseDto; onComplete: (exercise: StudyExercise) => void }) { const [value, setValue] = useState(''); return <ExerciseShell title="Напишіть слово">{exercise.imageUrl && <img src={exercise.imageUrl} alt="" className="mx-auto mt-5 size-24 rounded-2xl object-cover" />}<p className="mt-6 text-lg font-semibold">{exercise.promptText}</p><input value={value} onChange={event => setValue(event.target.value)} className="mt-7 w-full rounded-2xl border-2 border-[#dcecf3] px-4 py-3 text-center outline-none focus:border-[#55b4d8]" placeholder="Ваш варіант" /><button onClick={() => value.trim().toLowerCase() === exercise.targetWord.trim().toLowerCase() ? onComplete(exercise) : showToast('Майже — перевірте написання.')} className="mt-6 w-full rounded-2xl bg-[#53b3d8] py-3 font-bold text-white">Перевірити</button></ExerciseShell> }
function Choice({ text, active, done, onClick }: { text: string; active: boolean; done: boolean; onClick: () => void }) { return <button onClick={onClick} disabled={done} className={`min-h-14 rounded-2xl border px-2 text-sm font-bold transition ${done ? 'border-[#98ddba] bg-[#e4f8ed] text-[#339661]' : active ? 'border-[#56b2d7] bg-[#e8f6fc] text-[#3b9bc2]' : 'border-slate-100 bg-[#f8fbfc]'}`}>{done ? <Check className="mx-auto size-5" /> : text}</button> }
function UtilityIcon({ icon }: { icon: ReactNode }) { return <button className="grid size-7 place-items-center" type="button">{icon}</button> }
function LoadingCard() { return <div className="h-full w-[calc(100%-1.5rem)] animate-pulse rounded-[1.45rem] border border-[#d8d8d8] bg-white/80" /> }
function MissingLanguagePair({ onBack }: { onBack: () => void }) { return <article className="self-center rounded-[2rem] bg-white p-8 text-center shadow-[0_18px_45px_rgba(78,108,137,.16)]"><h1 className="text-2xl font-extrabold">Оберіть мовну пару</h1><p className="mt-3 text-sm text-slate-500">Поверніться на головну сторінку та налаштуйте мови для навчання.</p><button onClick={onBack} className="mt-8 w-full rounded-2xl bg-[#53b3d8] py-3 font-bold text-white">До навчання</button></article> }
function ResultsCard({ completed, saving, onBack }: { completed: number; saving: boolean; onBack: () => void }) { return <article className="w-full rounded-[2rem] bg-white p-8 text-center shadow-[0_18px_45px_rgba(78,108,137,.16)]"><div className="mx-auto grid size-16 place-items-center rounded-full bg-[#fff1dc] text-3xl">🎉</div><h1 className="mt-5 text-3xl font-extrabold">Чудова робота!</h1><p className="mt-2 text-slate-500">Ви завершили сесію: {completed} вправ.</p>{saving && <p className="mt-4 text-xs text-slate-400">Зберігаємо останні відповіді…</p>}<button onClick={onBack} className="mt-8 w-full rounded-2xl bg-[#53b3d8] py-3 font-bold text-white">До навчання</button></article> }
