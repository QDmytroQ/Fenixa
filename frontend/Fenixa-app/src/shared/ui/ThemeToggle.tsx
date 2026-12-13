import { Monitor, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type ThemeValue = 'system' | 'light' | 'dark'

interface ThemeToggleProps {
  theme: ThemeValue
  onChange: (next: ThemeValue) => void
  disabled?: boolean
}

const nextThemeMap: Record<ThemeValue, ThemeValue> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
}

export function ThemeToggle({ theme, onChange, disabled = false }: ThemeToggleProps) {
  const { t } = useTranslation()

  const themeMeta: Record<ThemeValue, { label: string; title: string }> = {
    system: {
      label: t('theme.toggle.systemLabel'),
      title: t('theme.toggle.systemTitle'),
    },
    light: {
      label: t('theme.toggle.lightLabel'),
      title: t('theme.toggle.lightTitle'),
    },
    dark: {
      label: t('theme.toggle.darkLabel'),
      title: t('theme.toggle.darkTitle'),
    },
  }

  const meta = themeMeta[theme]

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(nextThemeMap[theme])}
      className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      aria-label={meta.label}
      title={meta.title}
    >
      {theme === 'system' ? (
        <Monitor className="size-4.5" />
      ) : theme === 'light' ? (
        <Sun className="size-4.5" />
      ) : (
        <Moon className="size-4.5" />
      )}
    </button>
  )
}
