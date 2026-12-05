import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Eye, EyeOff, Info, X } from 'lucide-react'
import { Button } from '../../../shared/ui/Button'
import { Modal } from '../../../shared/ui/Modal'
import { showToast } from '../../../shared/ui/toastStore'
import { PASSWORD_MAX_LENGTH, validatePasswordPolicy } from '../../../shared/utils/validators'
import { authApi } from '../api/authApi'
import type { ChangePasswordRequest } from '../types'

interface ChangePasswordModalProps {
  onClose: () => void
}

interface PasswordFieldProps {
  id: string
  name: string
  label: string
  value: string
  visible: boolean
  disabled: boolean
  autoComplete: string
  maxLength?: number
  showToggleLabel: string
  hideToggleLabel: string
  onChange: (value: string) => void
  onToggleVisibility: () => void
  labelAction?: ReactNode
}

const FALLBACK_ERROR_MESSAGE = 'Не вдалося змінити пароль. Перевірте введені дані.'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function extractChangePasswordError(error: unknown): string {
  if (!isAxiosError(error)) {
    return FALLBACK_ERROR_MESSAGE
  }

  const data: unknown = error.response?.data
  if (!isRecord(data)) {
    return FALLBACK_ERROR_MESSAGE
  }

  if (typeof data.code === 'string') {
    if (data.code === 'InvalidCurrentPassword') {
      return 'Поточний пароль введено неправильно.'
    }
    if (typeof data.message === 'string' && data.message.trim().length > 0) {
      return data.message
    }
  }

  if (isRecord(data.errors)) {
    for (const fieldErrors of Object.values(data.errors)) {
      if (Array.isArray(fieldErrors)) {
        const firstMessage = fieldErrors.find(
          (item): item is string => typeof item === 'string' && item.trim().length > 0,
        )
        if (firstMessage) {
          return firstMessage
        }
      }
    }
  }

  if (typeof data.message === 'string' && data.message.trim().length > 0) {
    return data.message
  }
  if (typeof data.detail === 'string' && data.detail.trim().length > 0) {
    return data.detail
  }
  if (typeof data.title === 'string' && data.title.trim().length > 0) {
    return data.title
  }

  return FALLBACK_ERROR_MESSAGE
}

function PasswordField({
  id,
  name,
  label,
  value,
  visible,
  disabled,
  autoComplete,
  maxLength,
  showToggleLabel,
  hideToggleLabel,
  onChange,
  onToggleVisibility,
  labelAction,
}: PasswordFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-slate-900 dark:text-slate-100">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          autoComplete={autoComplete}
          maxLength={maxLength}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-11 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100 dark:focus:border-brand-500"
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          disabled={disabled}
          aria-label={visible ? hideToggleLabel : showToggleLabel}
          className="absolute inset-y-0 right-1.5 my-auto grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  )
}

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showRequirementsTooltip, setShowRequirementsTooltip] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: ChangePasswordRequest) => authApi.changePassword(payload),
    onSuccess: () => {
      showToast('Пароль успішно змінено.', 'success')
      onClose()
    },
  })

  const isPending = mutation.isPending

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPending, onClose])

  const passwordPolicy = validatePasswordPolicy(newPassword)
  const hasNewPasswordInput = newPassword.length > 0

  const passwordRules = [
    { label: '8–24 символи', met: passwordPolicy.hasValidLength },
    { label: 'Лише латинські літери A-Z, a-z, цифри 0-9 та символи !@#$%', met: passwordPolicy.hasOnlyAllowedChars },
    { label: 'Мінімум 1 велика літера (A-Z)', met: passwordPolicy.hasUppercase },
    { label: 'Мінімум 1 мала літера (a-z)', met: passwordPolicy.hasLowercase },
    { label: 'Мінімум 1 цифра (0-9)', met: passwordPolicy.hasDigit },
    { label: 'Мінімум 1 спецсимвол (!@#$%)', met: passwordPolicy.hasSpecialChar },
  ]

  const clearErrors = () => {
    if (validationError !== null) setValidationError(null)
    if (mutation.isError) mutation.reset()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isPending) return

    clearErrors()

    if (currentPassword.length === 0) {
      setValidationError('Введіть поточний пароль.')
      return
    }

    if (!passwordPolicy.isValid) {
      setValidationError('Новий пароль не відповідає вимогам безпеки.')
      return
    }

    if (newPassword === currentPassword) {
      setValidationError('Новий пароль має відрізнятися від поточного.')
      return
    }

    if (confirmNewPassword !== newPassword) {
      setValidationError('Паролі не співпадають.')
      return
    }

    mutation.mutate({
      currentPassword,
      newPassword,
      confirmNewPassword,
    })
  }

  const errorMessage = validationError ?? (mutation.isError ? extractChangePasswordError(mutation.error) : null)

  return (
    <Modal>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Змінити пароль</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Оновіть пароль для захисту вашого акаунта.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          aria-label="Закрити вікно"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="size-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <PasswordField
          id="current-password"
          name="currentPassword"
          label="Поточний пароль"
          value={currentPassword}
          visible={showCurrentPassword}
          disabled={isPending}
          autoComplete="current-password"
          showToggleLabel="Показати поточний пароль"
          hideToggleLabel="Приховати поточний пароль"
          onChange={(value) => {
            clearErrors()
            setCurrentPassword(value)
          }}
          onToggleVisibility={() => setShowCurrentPassword((prev) => !prev)}
        />

        <div className="space-y-2">
          <PasswordField
            id="new-password"
            name="newPassword"
            label="Новий пароль"
            value={newPassword}
            visible={showNewPassword}
            disabled={isPending}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            showToggleLabel="Показати новий пароль"
            hideToggleLabel="Приховати новий пароль"
            onChange={(value) => {
              clearErrors()
              setNewPassword(value)
            }}
            onToggleVisibility={() => setShowNewPassword((prev) => !prev)}
            labelAction={
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowRequirementsTooltip((prev) => !prev)}
                  onMouseEnter={() => setShowRequirementsTooltip(true)}
                  onMouseLeave={() => setShowRequirementsTooltip(false)}
                  aria-expanded={showRequirementsTooltip}
                  aria-label="Вимоги до нового пароля"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Info className="size-3.5" />
                  <span>Вимоги</span>
                </button>
                {showRequirementsTooltip && (
                  <div
                    role="note"
                    className="absolute right-0 top-full z-10 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    8–24 символи, лише латинські літери A-Z, a-z, цифри 0-9 та символи !@#$%, мінімум 1 велика літера, 1 мала літера, 1 цифра та 1 спецсимвол !@#$%.
                  </div>
                )}
              </div>
            }
          />

          <ul
            aria-label="Перевірка вимог до пароля"
            className="space-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-xs dark:bg-slate-800/60"
          >
            {passwordRules.map((rule) => (
              <li
                key={rule.label}
                className={
                  !hasNewPasswordInput
                    ? 'text-slate-500 dark:text-slate-400'
                    : rule.met
                      ? 'font-medium text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                }
              >
                {hasNewPasswordInput ? (rule.met ? '✓ ' : '• ') : '• '}
                {rule.label}
              </li>
            ))}
          </ul>
        </div>

        <PasswordField
          id="confirm-new-password"
          name="confirmNewPassword"
          label="Підтвердження нового пароля"
          value={confirmNewPassword}
          visible={showConfirmPassword}
          disabled={isPending}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          showToggleLabel="Показати підтвердження пароля"
          hideToggleLabel="Приховати підтвердження пароля"
          onChange={(value) => {
            clearErrors()
            setConfirmNewPassword(value)
          }}
          onToggleVisibility={() => setShowConfirmPassword((prev) => !prev)}
        />

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="min-h-11 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Скасувати
          </button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Збереження...' : 'Зберегти'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
