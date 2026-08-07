import { Link } from 'react-router'
import { Button } from '../../../shared/ui/Button'

interface AuthFormProps { mode: 'login' | 'register'; onSubmit: (data: FormData) => void }

export function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const isLogin = mode === 'login'
  return <form action={onSubmit} className="space-y-4"><label className="block text-sm font-medium">Email<input name="email" type="email" required className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3 outline-none focus:border-brand-500 dark:border-slate-700" /></label><label className="block text-sm font-medium">Password<input name="password" type="password" minLength={8} required className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3 outline-none focus:border-brand-500 dark:border-slate-700" /></label>{isLogin && <Link to="/forgot-password" className="block text-right text-sm text-brand-600 hover:underline">Forgot password?</Link>}<Button className="w-full" type="submit">{isLogin ? 'Sign in' : 'Create account'}</Button></form>
}
