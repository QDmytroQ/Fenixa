import { X } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { dismissToast, getToasts, subscribeToToasts } from './toastStore'

export function ToastViewport() {
  const { t } = useTranslation()
  const visibleToasts = useSyncExternalStore(subscribeToToasts, getToasts, getToasts)

  return (
    <div
      className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col items-end gap-3 sm:left-auto sm:w-96"
      aria-live="polite"
    >
      {visibleToasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex w-full items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
            toast.kind === 'error'
              ? 'border-red-200 bg-white text-red-950 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-100'
              : 'border-emerald-200 bg-white text-emerald-950 dark:border-emerald-900/60 dark:bg-slate-900 dark:text-emerald-100'
          }`}
          role="alert"
        >
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
          <button
            aria-label={t('common.dismissToast')}
            className="-mr-1 -mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg text-current/60 transition hover:bg-slate-100 hover:text-current focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-slate-800"
            onClick={() => dismissToast(toast.id)}
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
