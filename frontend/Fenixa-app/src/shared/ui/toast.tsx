import { useSyncExternalStore } from 'react'
import { dismissToast, getToasts, subscribeToToasts } from './toastStore'

export function ToastViewport() {
  const visibleToasts = useSyncExternalStore(subscribeToToasts, getToasts, getToasts)

  return (
    <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col items-end gap-3 sm:left-auto sm:w-96" aria-live="polite">
      {visibleToasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${toast.kind === 'error'
            ? 'border-red-200 bg-white text-red-950 dark:border-red-900 dark:bg-slate-900 dark:text-red-100'
            : 'border-green-200 bg-white text-green-950 dark:border-green-900 dark:bg-slate-900 dark:text-green-100'}`}
          role="alert"
        >
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
          <button
            aria-label="Close notification"
            className="-mr-1 -mt-1 rounded p-1 text-current/60 hover:bg-black/5 hover:text-current dark:hover:bg-white/10"
            onClick={() => dismissToast(toast.id)}
            type="button"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
