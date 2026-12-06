import { useState, type FormEvent } from 'react'
import { Button } from '../../../shared/ui/Button'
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
  onChange,
}: AuthFormFieldProps) {
  return (
    <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
      {label}
      <input
        name={name}
        type={type}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        required
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100 dark:focus:border-brand-500"
      />
    </label>
  )
}

export function AuthForm({ mode, onSubmit }: AuthFormProps) {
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
    { label: '8–24 characters', met: passwordPolicy.hasValidLength },
    { label: 'Only A-Z, a-z, 0-9 and !@#$%', met: passwordPolicy.hasOnlyAllowedChars },
    { label: 'At least 1 uppercase letter (A-Z)', met: passwordPolicy.hasUppercase },
    { label: 'At least 1 lowercase letter (a-z)', met: passwordPolicy.hasLowercase },
    { label: 'At least 1 digit (0-9)', met: passwordPolicy.hasDigit },
    { label: 'At least 1 special character (!@#$%)', met: passwordPolicy.hasSpecialChar },
  ]

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    setErrorMessage(null)

    const trimmedEmail = email.trim()
    if (!isLogin) {
      const trimmedUsername = username.trim()
      if (!trimmedUsername) {
        setErrorMessage('Please enter a username.')
        return
      }
      if (!isEmail(trimmedEmail)) {
        setErrorMessage('Please enter a valid email address.')
        return
      }
      if (!passwordPolicy.isValid) {
        setErrorMessage('Password does not meet security requirements.')
        return
      }
    } else {
      if (!trimmedEmail) {
        setErrorMessage('Please enter your email.')
        return
      }
      if (password.length === 0) {
        setErrorMessage('Please enter your password.')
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
          label="Username"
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
        label="Email"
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
        <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
          Password
          <span className="relative mt-1 block">
            <input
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 pr-16 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100 dark:focus:border-brand-500"
            />
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-2 px-2 text-xs font-semibold text-brand-600 hover:underline disabled:opacity-50 dark:text-brand-500"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>

        {!isLogin && (
          <ul
            aria-label="Password requirements"
            className="space-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-xs dark:bg-slate-800/60"
          >
            {passwordRules.map((rule) => (
              <li
                key={rule.label}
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
        {submitting ? (isLogin ? 'Signing in…' : 'Creating account…') : (isLogin ? 'Sign in' : 'Create account')}
      </Button>
    </form>
  )
}
