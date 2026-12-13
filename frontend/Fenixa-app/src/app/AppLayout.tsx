import { GraduationCap, LayoutDashboard, Library, LogOut, User, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { SplashScreen } from '../features/auth/components/SplashScreen'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { LanguagePairSelector } from '../features/profile/components/LanguagePairSelector'
import { ThemeToggle } from '../shared/ui/ThemeToggle'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export function AppLayout() {
  const { t } = useTranslation()
  const { status, signOut } = useAuth()
  const { appSettings, updateTheme } = useAppSettings()
  const location = useLocation()

  const navigation: NavItem[] = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/study', label: t('nav.study'), icon: GraduationCap },
    { to: '/quizzes', label: t('nav.quizzes'), icon: Library },
    { to: '/account', label: t('nav.account'), icon: User },
  ]

  if (status === 'loading') return <SplashScreen />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (status === 'requires_verification') return <Navigate to="/confirm-email" replace />
  if (status === 'requires_2fa') return <Navigate to="/two-factor" replace />
  if (!appSettings) return <SplashScreen />
  if (!appSettings.isOnboardingCompleted) return <Navigate to="/onboarding" replace />

  const isFocusMode = location.pathname === '/study' || location.pathname.startsWith('/study/')
  const isDashboard = location.pathname === '/'

  if (isFocusMode) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
        <Outlet />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="px-3">
          <Link
            to="/"
            className="inline-flex items-center text-xl font-bold tracking-tight text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:text-brand-500"
          >
            Fenixa
          </Link>
        </div>

        <nav className="mt-8 space-y-1" aria-label={t('nav.mainAria')}>
          {navigation.map((item) => (
            <SidebarItem key={item.to} {...item} />
          ))}
        </nav>

        <div className="mt-auto border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            onClick={() => void signOut()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50"
            type="button"
          >
            <LogOut className="size-4.5 shrink-0" />
            <span>{t('nav.signOut')}</span>
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Mobile-only compact translucent header; desktop uses a borderless canvas */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200/70 bg-slate-50/85 px-4 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/85 sm:px-6 lg:hidden">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:text-brand-500"
          >
            Fenixa
          </Link>

          <div className="flex items-center gap-2">
            {isDashboard && <LanguagePairSelector />}
            <ThemeToggle theme={appSettings.theme} onChange={(theme) => void updateTheme(theme)} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12 lg:pt-8">
          <Outlet />
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
        aria-label={t('nav.mobileAria')}
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {navigation.map((item) => (
            <MobileNavItem key={item.to} {...item} />
          ))}
        </div>
      </nav>
    </div>
  )
}

function SidebarItem({ to, label, icon: Icon, end }: NavItem) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
          isActive
            ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200/80 dark:bg-brand-950/60 dark:text-brand-300 dark:ring-brand-800/60'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
        }`
      }
    >
      <Icon className="size-4.5 shrink-0" />
      <span>{label}</span>
    </NavLink>
  )
}

function MobileNavItem({ to, label, icon: Icon, end }: NavItem) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-500 ${
          isActive
            ? 'bg-brand-50/80 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300'
            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`
      }
    >
      <Icon className="size-5 shrink-0" />
      <span className="truncate">{label}</span>
    </NavLink>
  )
}
