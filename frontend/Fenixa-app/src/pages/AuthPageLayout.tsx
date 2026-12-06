import { useEffect, useState, type PropsWithChildren } from 'react'
import { Link } from 'react-router'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import type { ThemeMode } from '../features/profile/types'
import { ThemeToggle } from '../shared/ui/ThemeToggle'

interface AuthPageHeaderProps {
  title: string
  description: string
}

interface AuthPageSwitchLinkProps {
  label: string
  linkText: string
  to: string
}

export function AuthPageHeader({ title, description }: AuthPageHeaderProps) {
  return (
    <header>
      <h1 className="text-2xl font-bold text-slate-950 dark:text-slate-50">{title}</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-300">{description}</p>
    </header>
  )
}

export function AuthPageSwitchLink({ label, linkText, to }: AuthPageSwitchLinkProps) {
  return (
    <p className="mt-6 text-center text-sm text-slate-900 dark:text-slate-200">
      {label}{' '}
      <Link to={to} className="text-brand-600 hover:underline dark:text-brand-500">
        {linkText}
      </Link>
    </p>
  )
}

export function AuthPageLayout({ children }: PropsWithChildren) {
  const { appSettings, updateTheme } = useAppSettings()
  const [guestTheme, setGuestTheme] = useState<ThemeMode>('system')
  const isCompletedUser = Boolean(appSettings?.isOnboardingCompleted)

  useEffect(() => {
    if (isCompletedUser) return

    const applyGuestTheme = (mode: ThemeMode) => {
      const isDark =
        mode === 'dark'
          ? true
          : mode === 'light'
            ? false
            : window.matchMedia('(prefers-color-scheme: dark)').matches
      document.documentElement.classList.toggle('dark', isDark)
    }

    applyGuestTheme(guestTheme)
    if (guestTheme !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyGuestTheme('system')
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [guestTheme, isCompletedUser])

  const activeTheme = isCompletedUser && appSettings ? appSettings.theme : guestTheme

  const handleThemeChange = (next: ThemeMode) => {
    if (isCompletedUser) {
      void updateTheme(next)
      return
    }
    setGuestTheme(next)
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex max-w-md justify-between">
        <Link to="/" className="text-lg font-bold text-brand-600 dark:text-brand-500">Fenixa</Link>
        <ThemeToggle theme={activeTheme} onChange={handleThemeChange} />
      </div>
      <section className="mx-auto mt-12 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {children}
      </section>
    </main>
  )
}
