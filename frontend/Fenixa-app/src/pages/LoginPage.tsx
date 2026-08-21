import { Navigate, useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { AuthForm } from '../features/auth/components/AuthForm'
import { AuthPageHeader, AuthPageLayout, AuthPageSwitchLink } from './AuthPageLayout'
import { SplashScreen } from '../features/auth/components/SplashScreen'

export function LoginPage() {
  const navigate = useNavigate()
  const { applyAuthState, status } = useAuth()

  if (status === 'loading') return <SplashScreen />
  if (status === 'authenticated') return <Navigate to="/" replace />
  if (status === 'requires_verification') return <Navigate to="/confirm-email" replace />
  if (status === 'requires_2fa') return <Navigate to="/two-factor" replace />
  const signIn = async (data: FormData) => {
    const response = await authApi.login({ email: String(data.get('email')), password: String(data.get('password')) })
    await applyAuthState(response.data.state)
    navigate(
      response.data.state === 'requires_verification'
        ? '/confirm-email'
        : response.data.state === 'requires_2fa'
          ? '/two-factor'
          : '/',
    )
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
