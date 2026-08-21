import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../shared/ui/Button'

interface AuthFormProps { mode: 'login' | 'register'; onSubmit: (data: FormData) => Promise<void> }

interface AuthFormFieldProps {
  label: string
  name: string
  type?: string
  minLength?: number
  maxLength?: number
  autoComplete?: string
}

export function AuthFormField({
  label,
  name,
  type = 'text',
  minLength,
  maxLength,
  autoComplete,
}: AuthFormFieldProps) {
  return (
    <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
      {label}
      <input
        name={name}
        type={type}
        minLength={minLength}
        maxLength={maxLength}
        autoComplete={autoComplete}
        required
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100 dark:focus:border-brand-500"
      />
    </label>
  )
}

export function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const isLogin = mode === 'login'
  const [showPassword, setShowPassword] = useState(false)
  const submit = async (data: FormData) => {
    try {
      await onSubmit(data)
    } catch {
      // The HTTP interceptor has already presented the error to the user.
    }
  }

  return (
    <form action={submit} className="space-y-4">
      {!isLogin && (
        <AuthFormField
          label="Username"
          name="username"
          maxLength={100}
          autoComplete="username"
        />
      )}
      <AuthFormField label="Email" name="email" type="email" autoComplete="email" />
      <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
        Password
        <span className="relative mt-1 block">
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            minLength={8}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 pr-16 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100 dark:focus:border-brand-500"
          />
          <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-2 px-2 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-500">
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </span>
      </label>
      {isLogin && (
        <Link to="/forgot-password" className="block text-right text-sm text-brand-600 hover:underline dark:text-brand-500">
          Forgot password?
        </Link>
      )}
      <Button className="w-full" type="submit">{isLogin ? 'Sign in' : 'Create account'}</Button>
    </form>
  )
}
