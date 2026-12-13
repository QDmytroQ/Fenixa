import type { ComponentProps } from 'react'
import { cn } from '../utils/cn'

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6',
        className,
      )}
      {...props}
    />
  )
}
