import type { PropsWithChildren } from 'react'
import { Link } from 'react-router'
import { ThemeToggle } from '../shared/ui/ThemeToggle'

export function AuthPageLayout({ children }: PropsWithChildren) { return <main className="min-h-screen bg-slate-50 px-4 py-6 dark:bg-slate-950"><div className="mx-auto flex max-w-md justify-between"><Link to="/" className="text-lg font-bold text-brand-600">Fenixa</Link><ThemeToggle /></div><section className="mx-auto mt-12 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">{children}</section></main> }
