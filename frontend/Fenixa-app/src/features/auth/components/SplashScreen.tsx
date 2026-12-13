import { useTranslation } from 'react-i18next'

export function SplashScreen() {
  const { t } = useTranslation()

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <div>
        <div className="mx-auto size-11 animate-pulse rounded-2xl bg-brand-600 dark:bg-brand-500" />
        <p className="mt-4 text-lg font-bold tracking-tight text-brand-600 dark:text-brand-500">Fenixa</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('splash.loading')}</p>
      </div>
    </main>
  )
}
