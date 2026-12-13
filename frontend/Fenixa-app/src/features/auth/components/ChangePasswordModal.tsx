import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Eye, EyeOff, Info, X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { i18n } from '../../../shared/i18n'
import { Button } from '../../../shared/ui/Button'
import { Input } from '../../../shared/ui/Input'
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function extractChangePasswordError(error: unknown): string {
  const fallbackMessage = i18n.t('changePassword.errors.fallback')
  if (!isAxiosError(error)) {
    return fallbackMessage
  }

  const data: unknown = error.response?.data
  if (!isRecord(data)) {
    return fallbackMessage
  }

  if (typeof data.code === 'string') {
    if (data.code === 'InvalidCurrentPassword') {
      return i18n.t('changePassword.errors.invalidCurrent')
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

  return fallbackMessage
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
    <Input
      id={id}
      name={name}
      label={label}
      labelAction={labelAction}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      autoComplete={autoComplete}
      maxLength={maxLength}
      rightElement={
        <button
          type="button"
          onClick={onToggleVisibility}
          disabled={disabled}
          aria-label={visible ? hideToggleLabel : showToggleLabel}
          className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  )
}

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const { t } = useTranslation()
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
      showToast(i18n.t('changePassword.successToast'), 'success')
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
    { key: 'length', label: t('passwordPolicy.length'), met: passwordPolicy.hasValidLength },
    { key: 'allowedChars', label: t('passwordPolicy.allowedChars'), met: passwordPolicy.hasOnlyAllowedChars },
    { key: 'uppercase', label: t('passwordPolicy.uppercase'), met: passwordPolicy.hasUppercase },
    { key: 'lowercase', label: t('passwordPolicy.lowercase'), met: passwordPolicy.hasLowercase },
    { key: 'digit', label: t('passwordPolicy.digit'), met: passwordPolicy.hasDigit },
    { key: 'special', label: t('passwordPolicy.special'), met: passwordPolicy.hasSpecialChar },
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
      setValidationError(t('changePassword.errors.enterCurrent'))
      return
    }

    if (!passwordPolicy.isValid) {
      setValidationError(t('changePassword.errors.policyFailed'))
      return
    }

    if (newPassword === currentPassword) {
      setValidationError(t('changePassword.errors.mustDiffer'))
      return
    }

    if (confirmNewPassword !== newPassword) {
      setValidationError(t('changePassword.errors.mismatch'))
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
    <Modal ariaLabel={t('changePassword.title')}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
            {t('changePassword.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('changePassword.description')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          aria-label={t('common.closeModal')}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="size-4.5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <PasswordField
          id="current-password"
          name="currentPassword"
          label={t('changePassword.currentLabel')}
          value={currentPassword}
          visible={showCurrentPassword}
          disabled={isPending}
          autoComplete="current-password"
          showToggleLabel={t('changePassword.showCurrent')}
          hideToggleLabel={t('changePassword.hideCurrent')}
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
            label={t('changePassword.newLabel')}
            value={newPassword}
            visible={showNewPassword}
            disabled={isPending}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            showToggleLabel={t('changePassword.showNew')}
            hideToggleLabel={t('changePassword.hideNew')}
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
                  aria-label={t('changePassword.requirementsButtonAria')}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Info className="size-3.5" />
                  <span>{t('changePassword.requirementsButton')}</span>
                </button>
                {showRequirementsTooltip && (
                  <div
                    role="note"
                    className="absolute right-0 top-full z-10 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {t('passwordPolicy.summary')}
                  </div>
                )}
              </div>
            }
          />

          <ul
            aria-label={t('changePassword.checklistAria')}
            className="space-y-1 rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
          >
            {passwordRules.map((rule) => (
              <li
                key={rule.key}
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
          label={t('changePassword.confirmLabel')}
          value={confirmNewPassword}
          visible={showConfirmPassword}
          disabled={isPending}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          showToggleLabel={t('changePassword.showConfirm')}
          hideToggleLabel={t('changePassword.hideConfirm')}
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
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
