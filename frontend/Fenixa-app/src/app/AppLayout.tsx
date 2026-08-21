import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { SplashScreen } from '../features/auth/components/SplashScreen'
import { LanguagePairSelector } from '../features/profile/components/LanguagePairSelector'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { ThemeToggle } from '../shared/ui/ThemeToggle'

const navigation = [
  { to: '/', label: 'Навчання', icon: '◒', end: true },
  { to: '/study', label: 'Практика', icon: '◈' },
  { to: '/decks', label: 'Бібліотека', icon: '▤' },
  { to: '/account', label: 'Акаунт', icon: '◉' },
]

export function AppLayout() {
  const { status, signOut } = useAuth()
  const { appSettings } = useAppSettings()
  const location = useLocation()
  const navigate = useNavigate()

  if (status === 'loading') return <SplashScreen />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (status === 'requires_verification') return <Navigate to="/confirm-email" replace />
  if (status === 'requires_2fa') return <Navigate to="/two-factor" replace />
  if (!appSettings) return <SplashScreen />
  if (!appSettings.isOnboardingCompleted) return <Navigate to="/onboarding" replace />

  const isFocusMode = location.pathname === '/study' || location.pathname.startsWith('/study/')
  if (isFocusMode) {
    return <div className="min-h-screen bg-surface-light text-ink-light dark:bg-surface-dark dark:text-ink-dark">
      <header className="flex h-16 items-center border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-[#101724] sm:px-6">
        <button onClick={() => navigate('/')} className="grid size-10 place-items-center rounded-xl text-xl text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800" type="button" aria-label="Назад">←</button>
        <p className="ml-2 text-sm font-bold">Практика</p>
      </header>
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-4xl items-center px-4 py-6 sm:px-8"><Outlet /></main>
    </div>
  }

  return <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0d131d] dark:text-slate-100">
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-[#101724] lg:flex">
      <Link to="/" className="flex items-center gap-3 px-3 text-xl font-extrabold tracking-tight"><span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-[#ffd45c] to-[#f27643]">🦉</span>Fenixa</Link>
      <nav className="mt-10 space-y-1" aria-label="Main navigation">{navigation.map((item) => <SidebarItem key={item.to} {...item} />)}</nav>
      <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800"><button onClick={() => void signOut()} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" type="button"><span className="text-lg">↪</span>Вийти</button></div>
    </aside>

    <div className="lg:pl-64">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-[#101724]/90 sm:px-6 lg:px-8">
        {location.pathname === '/' ? <LanguagePairSelector /> : <h1 className="text-lg font-bold">{pageTitle(location.pathname)}</h1>}
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8"><Outlet /></main>
    </div>

    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur dark:border-slate-800 dark:bg-[#101724]/95 lg:hidden" aria-label="Main navigation"><div className="mx-auto grid max-w-md grid-cols-4">{navigation.map((item) => <MobileNavItem key={item.to} {...item} />)}</div></nav>
  </div>
}

function pageTitle(pathname: string) {
  if (pathname.startsWith('/decks')) return 'Бібліотека'
  if (pathname.startsWith('/account')) return 'Акаунт'
  return 'Практика'
}

function SidebarItem({ to, label, icon, end }: typeof navigation[number]) {
  return <NavLink to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-200' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}><span className="text-lg">{icon}</span>{label}</NavLink>
}

function MobileNavItem({ to, label, icon, end }: typeof navigation[number]) {
  return <NavLink to={to} end={end} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${isActive ? 'text-brand-700 dark:text-brand-300' : 'text-slate-400 dark:text-slate-500'}`}><span className="text-xl leading-none">{icon}</span>{label}</NavLink>
}
