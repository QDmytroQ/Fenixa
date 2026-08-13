import { useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { AuthForm } from '../features/auth/components/AuthForm'
import { AuthPageHeader, AuthPageLayout, AuthPageSwitchLink } from './AuthPageLayout'

export function LoginPage() {
  const navigate = useNavigate()
  const { authenticate } = useAuth()
  const signIn = async (data: FormData) => {
    await authApi.login({ email: String(data.get('email')), password: String(data.get('password')) })
    await authenticate()
    navigate('/')
  }

  return (
    <AuthPageLayout>
      <AuthPageHeader title="Welcome back" description="Sign in to continue learning." />
      <div className="mt-6">
        <AuthForm mode="login" onSubmit={signIn} />
      </div>
      <AuthPageSwitchLink label="New here?" linkText="Create an account" to="/register" />
    </AuthPageLayout>
  )
}
