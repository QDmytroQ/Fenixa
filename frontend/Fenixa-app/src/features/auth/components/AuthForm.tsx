import { Link } from 'react-router'
import { Button } from '../../../shared/ui/Button'

interface AuthFormProps { mode: 'login' | 'register'; onSubmit: (data: FormData) => void }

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

  return (
    <form action={onSubmit} className="space-y-4">
      {!isLogin && (
        <AuthFormField
          label="Username"
          name="username"
          maxLength={100}
          autoComplete="username"
        />
      )}
      <AuthFormField label="Email" name="email" type="email" autoComplete="email" />
      <AuthFormField
        label="Password"
        name="password"
        type="password"
        minLength={8}
        autoComplete={isLogin ? 'current-password' : 'new-password'}
      />
      {isLogin && (
        <Link to="/forgot-password" className="block text-right text-sm text-brand-600 hover:underline dark:text-brand-500">
          Forgot password?
        </Link>
      )}
      <Button className="w-full" type="submit">{isLogin ? 'Sign in' : 'Create account'}</Button>
    </form>
  )
}
