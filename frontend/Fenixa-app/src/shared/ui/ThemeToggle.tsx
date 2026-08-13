import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('fenixa.theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('fenixa.theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <button
      type="button"
      onClick={() => setDark((value) => !value)}
      className="ml-1 grid size-10 place-items-center rounded-xl border border-slate-300 text-lg text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
      aria-label="Change color theme"
    >
      {dark ? '☀' : '☾'}
    </button>
  )
}
