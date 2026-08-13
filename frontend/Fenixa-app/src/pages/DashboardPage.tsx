import { Link } from 'react-router'
import studyLandscape from '../assets/study-landscape.png'
import { useAuth } from '../features/auth/AuthProvider'

const stats = [
  { label: 'ВЧИТИ', value: '28', color: 'text-learn' },
  { label: 'ВИВЧЕНО', value: '1', color: 'text-mastered' },
  { label: 'НАВЧИВСЯ', value: '122', color: 'text-progress' },
]

export function DashboardPage() {
  const { progressSummary } = useAuth()
  const visibleStats = [
    { ...stats[0], value: String(progressSummary?.toRepeatToday ?? 0) },
    { ...stats[1], value: String(progressSummary?.wellMastered ?? 0) },
    { ...stats[2], value: String(progressSummary?.inLearning ?? 0) },
  ]

  return <div className="mx-auto max-w-3xl space-y-6 sm:space-y-8">
    <section className="flex items-center justify-between px-1">
      <button className="flex items-center gap-2 rounded-xl px-2 py-2 text-base font-semibold text-slate-700 hover:bg-white dark:text-slate-100 dark:hover:bg-slate-800" type="button"><span className="text-xl">🇫🇷</span> Французька <span className="text-xs text-slate-400">▼</span></button>
      <button className="grid size-10 place-items-center rounded-xl text-slate-400 hover:bg-white dark:hover:bg-slate-800" aria-label="Статистика" type="button"><span className="text-2xl">▥</span></button>
    </section>

    <section className="relative isolate h-64 overflow-hidden rounded-[2rem] bg-[#f58c51] shadow-[0_18px_45px_-28px_rgba(120,45,40,.8)] sm:h-80">
      <img src={studyLandscape} alt="Гірський пейзаж з лісом на заході сонця" className="absolute inset-0 size-full object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#5b2526]/10 to-transparent" />
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-7xl drop-shadow-[0_10px_7px_rgba(92,35,24,.4)] sm:text-8xl" role="img" aria-label="Птах на навчальному шляху">🦉</div>
    </section>

    <section className="grid grid-cols-3 divide-x divide-slate-200 rounded-3xl bg-white px-2 py-5 text-center shadow-sm ring-1 ring-slate-100 dark:divide-slate-700 dark:bg-[#192333] dark:ring-slate-700 sm:py-6">
      {visibleStats.map((stat) => <div key={stat.label} className="px-1"><p className={`text-[11px] font-bold tracking-wide sm:text-sm ${stat.color}`}>{stat.label}</p><p className={`mt-1 text-2xl font-extrabold sm:text-3xl ${stat.color}`}>{stat.value}</p></div>)}
    </section>

    <Link to="/study" className="flex min-h-16 items-center justify-center rounded-3xl bg-gradient-to-r from-[#0b9ed9] to-[#19b9ed] px-6 text-xl font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500">ПОЧАТИ</Link>

    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#192333]">
      <button type="button" className="flex min-h-16 w-full items-center gap-4 px-5 text-left text-base font-medium text-slate-700 dark:text-slate-100"><span className="text-sm">⌄</span><span className="flex-1">Мої картки</span><span className="border-l border-slate-200 pl-5 text-3xl font-light leading-none dark:border-slate-700">+</span></button>
    </section>
  </div>
}
