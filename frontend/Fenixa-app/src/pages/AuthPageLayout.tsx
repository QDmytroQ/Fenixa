import { Check, ChevronDown, Globe } from 'lucide-react'
import { useEffect, useRef, useState, type PropsWithChildren } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import type { ThemeMode } from '../features/profile/types'
import { getLanguageLabel, isSupportedLanguage, languages, type SupportedLanguage } from '../shared/constants/languages'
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

interface AuthPageLayoutProps extends PropsWithChildren {
  showLanguageSwitcher?: boolean
}

function applyLocalTheme(mode: ThemeMode) {
  const isDark =
    mode === 'dark'
      ? true
      : mode === 'light'
        ? false
        : window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', isDark)
}

export function AuthPageHeader({ title, description }: AuthPageHeaderProps) {
  return (
    <header>
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">{title}</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </header>
  )
}

export function AuthPageSwitchLink({ label, linkText, to }: AuthPageSwitchLinkProps) {
  return (
    <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-300">
      {label}{' '}
      <Link
        to={to}
        className="font-semibold text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:text-brand-500"
      >
        {linkText}
      </Link>
    </p>
  )
}

function GuestLanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const rawLanguage = i18n.resolvedLanguage ?? i18n.language
  const currentLanguage: SupportedLanguage = isSupportedLanguage(rawLanguage) ? rawLanguage : 'uk'

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t('auth.languageSwitcherAria')}
        className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-slate-50 sm:text-sm"
      >
        <Globe className="size-4 shrink-0 text-brand-600 dark:text-brand-400" />
        <span>{getLanguageLabel(currentLanguage)}</span>
        <ChevronDown
          className={`size-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t('auth.languageSwitcherAria')}
          className="absolute right-0 top-full z-30 mt-2 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="space-y-0.5">
            {languages.map((language) => {
              const isSelected = language.code === currentLanguage
              return (
                <button
                  key={language.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    void i18n.changeLanguage(language.code)
                    setIsOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-brand-500 ${
                    isSelected
                      ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{language.label}</span>
                  {isSelected && <Check className="size-4 shrink-0" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function AuthPageLayout({ children, showLanguageSwitcher = true }: AuthPageLayoutProps) {
  const { appSettings, updateTheme } = useAppSettings()
  const [guestTheme, setGuestTheme] = useState<ThemeMode>('system')
  const isCompletedUser = Boolean(appSettings?.isOnboardingCompleted)

  useEffect(() => {
    if (isCompletedUser) return

    applyLocalTheme(guestTheme)
    if (guestTheme !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyLocalTheme('system')
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [guestTheme, isCompletedUser])

  const activeTheme = isCompletedUser && appSettings ? appSettings.theme : guestTheme

  const handleThemeChange = (next: ThemeMode) => {
    if (isCompletedUser) {
      void updateTheme(next).catch(() => {
        setGuestTheme(next)
        applyLocalTheme(next)
      })
      return
    }
    setGuestTheme(next)
  }

  const shouldShowLanguageSwitcher = showLanguageSwitcher && !isCompletedUser

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        <Link
          to="/"
          className="text-lg font-bold tracking-tight text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:text-brand-500"
        >
          Fenixa
        </Link>
        <div className="flex items-center gap-2">
          {shouldShowLanguageSwitcher && <GuestLanguageSwitcher />}
          <ThemeToggle theme={activeTheme} onChange={handleThemeChange} />
        </div>
      </div>
      <section className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:mt-12 sm:p-8">
        {children}
      </section>
    </main>
  )
}
