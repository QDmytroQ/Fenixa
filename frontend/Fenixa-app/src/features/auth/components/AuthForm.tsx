import { Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../shared/ui/Button'
import { Input } from '../../../shared/ui/Input'
import { extractApiErrorMessage } from '../../../shared/utils/apiError'
import { isEmail, PASSWORD_MAX_LENGTH, validatePasswordPolicy } from '../../../shared/utils/validators'

interface AuthFormProps {
  mode: 'login' | 'register'
  onSubmit: (data: FormData) => Promise<void>
}

interface AuthFormFieldProps {
  label: string
  name: string
  type?: string
  value: string
  disabled?: boolean
  maxLength?: number
  autoComplete?: string
  placeholder?: string
  onChange: (value: string) => void
}

export function AuthFormField({
  label,
  name,
  type = 'text',
  value,
  disabled = false,
  maxLength,
  autoComplete,
  placeholder,
  onChange,
}: AuthFormFieldProps) {
  return (
    <Input
      label={label}
      name={name}
      type={type}
      value={value}
      disabled={disabled}
      maxLength={maxLength}
      autoComplete={autoComplete}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      required
    />
  )
}

export function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const { t } = useTranslation()
  const isLogin = mode === 'login'
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const passwordPolicy = validatePasswordPolicy(password)
  const hasPasswordInput = password.length > 0

  const passwordRules = [
    { key: 'length', label: t('passwordPolicy.length'), met: passwordPolicy.hasValidLength },
    { key: 'allowedChars', label: t('passwordPolicy.allowedChars'), met: passwordPolicy.hasOnlyAllowedChars },
    { key: 'uppercase', label: t('passwordPolicy.uppercase'), met: passwordPolicy.hasUppercase },
    { key: 'lowercase', label: t('passwordPolicy.lowercase'), met: passwordPolicy.hasLowercase },
    { key: 'digit', label: t('passwordPolicy.digit'), met: passwordPolicy.hasDigit },
    { key: 'special', label: t('passwordPolicy.special'), met: passwordPolicy.hasSpecialChar },
  ]

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    setErrorMessage(null)

    const trimmedEmail = email.trim()
    if (!isLogin) {
      const trimmedUsername = username.trim()
      if (!trimmedUsername) {
        setErrorMessage(t('auth.validation.enterUsername'))
        return
      }
      if (!isEmail(trimmedEmail)) {
        setErrorMessage(t('auth.validation.enterValidEmail'))
        return
      }
      if (!passwordPolicy.isValid) {
        setErrorMessage(t('auth.validation.passwordPolicyFailed'))
        return
      }
    } else {
      if (!trimmedEmail) {
        setErrorMessage(t('auth.validation.enterEmail'))
        return
      }
      if (password.length === 0) {
        setErrorMessage(t('auth.validation.enterPassword'))
        return
      }
    }

    const formData = new FormData()
    if (!isLogin) {
      formData.set('username', username.trim())
    }
    formData.set('email', trimmedEmail)
    formData.set('password', password)

    setSubmitting(true)
    try {
      await onSubmit(formData)
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
      {!isLogin && (
        <AuthFormField
          label={t('auth.fields.username')}
          name="username"
          value={username}
          disabled={submitting}
          maxLength={100}
          autoComplete="username"
          onChange={(value) => {
            if (errorMessage) setErrorMessage(null)
            setUsername(value)
          }}
        />
      )}
      <AuthFormField
        label={t('auth.fields.email')}
        name="email"
        type="email"
        value={email}
        disabled={submitting}
        autoComplete="email"
        onChange={(value) => {
          if (errorMessage) setErrorMessage(null)
          setEmail(value)
        }}
      />
      <div className="space-y-2">
        <Input
          label={t('auth.fields.password')}
          name="password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          disabled={submitting}
          maxLength={isLogin ? undefined : PASSWORD_MAX_LENGTH}
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          onChange={(event) => {
            if (errorMessage) setErrorMessage(null)
            setPassword(event.target.value)
          }}
          required
          rightElement={
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          }
        />

        {!isLogin && (
          <ul
            aria-label={t('auth.passwordRequirementsAria')}
            className="space-y-1 rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
          >
            {passwordRules.map((rule) => (
              <li
                key={rule.key}
                className={
                  !hasPasswordInput
                    ? 'text-slate-500 dark:text-slate-400'
                    : rule.met
                      ? 'font-medium text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                }
              >
                {hasPasswordInput ? (rule.met ? '✓ ' : '• ') : '• '}
                {rule.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </p>
      )}

      <Button className="w-full" disabled={submitting} type="submit">
        {submitting
          ? (isLogin ? t('auth.login.submitting') : t('auth.register.submitting'))
          : (isLogin ? t('auth.login.submit') : t('auth.register.submit'))}
      </Button>
    </form>
  )
}
