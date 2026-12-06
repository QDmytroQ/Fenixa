import { Monitor, Moon, Sun } from 'lucide-react'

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

const themeMeta: Record<ThemeValue, { label: string; title: string }> = {
  system: {
    label: 'Тема: системна. Натисніть, щоб увімкнути світлу тему',
    title: 'Тема: Системна (наступна: Світла)',
  },
  light: {
    label: 'Тема: світла. Натисніть, щоб увімкнути темну тему',
    title: 'Тема: Світла (наступна: Темна)',
  },
  dark: {
    label: 'Тема: темна. Натисніть, щоб увімкнути системну тему',
    title: 'Тема: Темна (наступна: Системна)',
  },
}

export function ThemeToggle({ theme, onChange, disabled = false }: ThemeToggleProps) {
  const meta = themeMeta[theme]

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(nextThemeMap[theme])}
      className="ml-1 grid size-10 place-items-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
      aria-label={meta.label}
      title={meta.title}
    >
      {theme === 'system' ? (
        <Monitor className="size-5" />
      ) : theme === 'light' ? (
        <Sun className="size-5" />
      ) : (
        <Moon className="size-5" />
      )}
    </button>
  )
}
