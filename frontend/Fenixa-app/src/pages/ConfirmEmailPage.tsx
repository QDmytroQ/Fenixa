import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { Button } from '../shared/ui/Button'
import { AuthPageHeader, AuthPageLayout } from './AuthPageLayout'
import { SplashScreen } from '../features/auth/components/SplashScreen'

export function ConfirmEmailPage() {
  const navigate = useNavigate()
  const { applyAuthState, status } = useAuth()
  const [submitting, setSubmitting] = useState(false)

  if (status === 'loading') return <SplashScreen />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (status === 'authenticated') return <Navigate to="/" replace />
  if (status === 'requires_2fa') return <Navigate to="/two-factor" replace />

  const confirmEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      const formData = new FormData(event.currentTarget)
      const response = await authApi.confirmEmail(String(formData.get('otpCode')))
      await applyAuthState(response.data.state)
      navigate(
        response.data.state === 'requires_2fa'
          ? '/two-factor'
          : response.data.state === 'requires_verification'
            ? '/confirm-email'
            : '/',
        { replace: true },
      )
    } catch {
      // The HTTP interceptor has already presented the error to the user.
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageLayout>
      <AuthPageHeader title="Confirm your email" description="Enter the code we sent to your email address." />
      <form className="mt-6 space-y-4" onSubmit={confirmEmail}>
        <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
          Confirmation code
          <input name="otpCode" inputMode="numeric" autoComplete="one-time-code" required className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-center text-xl tracking-[0.35em] text-slate-950 outline-none transition focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100" />
        </label>
        <Button className="w-full" disabled={submitting} type="submit">{submitting ? 'Confirming…' : 'Confirm email'}</Button>
      </form>
    </AuthPageLayout>
  )
}
