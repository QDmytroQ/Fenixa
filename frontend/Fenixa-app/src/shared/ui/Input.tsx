import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '../utils/cn'

const controlBaseClassName =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-500'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  labelAction?: ReactNode
  hint?: ReactNode
  error?: string | null
  leftIcon?: ReactNode
  rightElement?: ReactNode
  wrapperClassName?: string
}

export function Input({
  id,
  label,
  labelAction,
  hint,
  error,
  leftIcon,
  rightElement,
  className,
  wrapperClassName,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  const control = (
    <span className="relative block">
      {leftIcon && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400 dark:text-slate-500">
          {leftIcon}
        </span>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(
          controlBaseClassName,
          'min-h-11',
          Boolean(leftIcon) && 'pl-9',
          Boolean(rightElement) && 'pr-12',
          Boolean(error) && 'border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-800',
          className,
        )}
        {...props}
      />
      {rightElement && (
        <span className="absolute inset-y-0 right-1.5 flex items-center">
          {rightElement}
        </span>
      )}
    </span>
  )

  if (!label && !labelAction && !hint && !error) {
    return control
  }

  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      {(label || labelAction) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={inputId} className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              {label}
            </label>
          )}
          {labelAction}
        </div>
      )}
      {control}
      {error ? (
        <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>
      ) : null}
    </div>
  )
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  hint?: ReactNode
  wrapperClassName?: string
}

export function Select({
  id,
  label,
  hint,
  className,
  wrapperClassName,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  const control = (
    <select
      id={selectId}
      className={cn(controlBaseClassName, 'min-h-11', className)}
      {...props}
    >
      {children}
    </select>
  )

  if (!label && !hint) {
    return control
  }

  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-900 dark:text-slate-100">
          {label}
        </label>
      )}
      {control}
      {hint && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  )
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  labelAction?: ReactNode
  hint?: ReactNode
  wrapperClassName?: string
}

export function Textarea({
  id,
  label,
  labelAction,
  hint,
  className,
  wrapperClassName,
  ...props
}: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId

  const control = (
    <textarea
      id={textareaId}
      className={cn(controlBaseClassName, 'min-h-24 resize-y py-3', className)}
      {...props}
    />
  )

  if (!label && !labelAction && !hint) {
    return control
  }

  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      {(label || labelAction) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={textareaId} className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              {label}
            </label>
          )}
          {labelAction}
        </div>
      )}
      {control}
      {hint && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  )
}
