import { useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { AuthForm } from '../features/auth/components/AuthForm'
import { AuthPageHeader, AuthPageLayout, AuthPageSwitchLink } from './AuthPageLayout'

export function RegisterPage() {
  const navigate = useNavigate()
  const { authenticate } = useAuth()
  const signUp = async (data: FormData) => {
    await authApi.register({
      username: String(data.get('username')),
      email: String(data.get('email')),
      password: String(data.get('password')),
    })
    await authenticate()
    navigate('/')
  }

  return (
    <AuthPageLayout>
      <AuthPageHeader title="Create your account" description="Start building a lasting study habit." />
      <div className="mt-6">
        <AuthForm mode="register" onSubmit={signUp} />
      </div>
      <AuthPageSwitchLink label="Already have an account?" linkText="Sign in" to="/login" />
    </AuthPageLayout>
  )
}
