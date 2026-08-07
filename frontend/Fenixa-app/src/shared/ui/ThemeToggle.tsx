import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('fenixa.theme') === 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('fenixa.theme', dark ? 'dark' : 'light')
  }, [dark])

  return <button type="button" onClick={() => setDark((value) => !value)} className="ml-1 grid size-10 place-items-center rounded-xl text-lg text-slate-500 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800" aria-label="Змінити кольорову тему">{dark ? '☀' : '☾'}</button>
}
