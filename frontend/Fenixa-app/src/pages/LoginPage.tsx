import { Link, useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { AuthForm } from '../features/auth/components/AuthForm'
import { AuthPageLayout } from './AuthPageLayout'

export function LoginPage() {
  const navigate = useNavigate()
  const { authenticate } = useAuth()
  const signIn = async (data: FormData) => {
    await authApi.login({ email: String(data.get('email')), password: String(data.get('password')) })
    await authenticate()
    navigate('/')
  }

  return <AuthPageLayout><h1 className="text-2xl font-bold">Welcome back</h1><p className="mt-2 text-slate-500 dark:text-slate-400">Sign in to continue learning.</p><div className="mt-6"><AuthForm mode="login" onSubmit={signIn} /></div><p className="mt-6 text-center text-sm">New here? <Link to="/register" className="text-brand-600 hover:underline">Create an account</Link></p></AuthPageLayout>
}
