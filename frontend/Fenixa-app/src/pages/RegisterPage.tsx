import { Link, useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { AuthForm } from '../features/auth/components/AuthForm'
import { AuthPageLayout } from './AuthPageLayout'

export function RegisterPage() {
  const navigate = useNavigate()
  const { authenticate } = useAuth()
  const signUp = async (data: FormData) => {
    await authApi.register({ email: String(data.get('email')), password: String(data.get('password')) })
    await authenticate()
    navigate('/')
  }

  return <AuthPageLayout><h1 className="text-2xl font-bold">Create your account</h1><p className="mt-2 text-slate-500 dark:text-slate-400">Start building a lasting study habit.</p><div className="mt-6"><AuthForm mode="register" onSubmit={signUp} /></div><p className="mt-6 text-center text-sm">Already have an account? <Link to="/login" className="text-brand-600 hover:underline">Sign in</Link></p></AuthPageLayout>
}
