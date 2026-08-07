import { Link, Navigate, NavLink, Outlet } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { ThemeToggle } from '../shared/ui/ThemeToggle'

export function AppLayout() {
  const { status } = useAuth()
  if (status !== 'authenticated') return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen bg-surface-light text-ink-light transition-colors dark:bg-surface-dark dark:text-ink-dark">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur dark:border-slate-700/70 dark:bg-[#101724]/90 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-800 dark:text-white"><span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-[#ffd45c] to-[#f27643] text-base">🦉</span><span className="hidden sm:inline">Fenixa</span></Link>
          <nav className="flex items-center gap-1 text-sm font-semibold" aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => `rounded-xl px-3 py-2 ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-100' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>Навчання</NavLink>
            <NavLink to="/decks" className={({ isActive }) => `rounded-xl px-3 py-2 ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-100' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>Колоди</NavLink>
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6 sm:py-8"><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur dark:border-slate-700 dark:bg-[#101724]/95 sm:hidden" aria-label="Mobile navigation">
        <div className="mx-auto grid max-w-md grid-cols-4">
          <NavItem to="/" end icon="▰" label="Навчання" />
          <NavItem to="/study" icon="▱" label="Практика" />
          <NavItem to="/decks" icon="▤" label="Бібліотека" />
          <button className="flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 dark:text-slate-400" type="button"><span className="text-2xl leading-none">♙</span>Акаунт</button>
        </div>
      </nav>
    </div>
  )
}

function NavItem({ to, end, icon, label }: { to: string; end?: boolean; icon: string; label: string }) {
  return <NavLink to={to} end={end} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-mastered' : 'text-slate-400 dark:text-slate-400'}`}><span className="text-2xl leading-none">{icon}</span>{label}</NavLink>
}
