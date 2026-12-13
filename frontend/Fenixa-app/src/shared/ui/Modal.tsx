import type { PropsWithChildren } from 'react'
import { cn } from '../utils/cn'

interface ModalProps extends PropsWithChildren {
  ariaLabel?: string
  className?: string
}

export function Modal({ children, ariaLabel, className }: ModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div
        className={cn(
          'w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-950 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}
