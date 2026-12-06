import { useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Navigate, useNavigate } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { useAuth } from '../features/auth/AuthProvider'
import { SplashScreen } from '../features/auth/components/SplashScreen'
import { Button } from '../shared/ui/Button'
import { showToast } from '../shared/ui/toastStore'
import { extractApiErrorMessage, getApiErrorCode } from '../shared/utils/apiError'
import { isValidOtpCode, OTP_LENGTH } from '../shared/utils/validators'
import { AuthPageHeader, AuthPageLayout } from './AuthPageLayout'

export function TwoFactorPage() {
  const navigate = useNavigate()
  const { applyAuthState, status } = useAuth()
  const [otpCode, setOtpCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (status === 'loading') return <SplashScreen />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (status === 'authenticated') return <Navigate to="/" replace />
  if (status === 'requires_verification') return <Navigate to="/confirm-email" replace />

  const verify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    setErrorMessage(null)
    if (!isValidOtpCode(otpCode)) {
      setErrorMessage(`Verification code must be exactly ${OTP_LENGTH} characters.`)
      return
    }

    setSubmitting(true)
    try {
      const response = await authApi.verifyTwoFactor(otpCode.trim())
      await applyAuthState(response.data.state)
      navigate(
        response.data.state === 'requires_verification'
          ? '/confirm-email'
          : response.data.state === 'requires_2fa'
            ? '/two-factor'
            : '/',
        { replace: true },
      )
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401 && getApiErrorCode(error) !== 'InvalidOtpCode') {
        await applyAuthState('unauthenticated')
        showToast('Сесія двофакторної перевірки минула. Увійдіть повторно.')
        navigate('/login', { replace: true })
        return
      }
      setErrorMessage(extractApiErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageLayout>
      <AuthPageHeader title="Two-factor verification" description="Enter the code we sent to your email." />
      <form className="mt-6 space-y-4" onSubmit={(event) => void verify(event)} noValidate>
        <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
          Verification code
          <input
            name="otpCode"
            value={otpCode}
            disabled={submitting}
            minLength={OTP_LENGTH}
            maxLength={OTP_LENGTH}
            inputMode="numeric"
            autoComplete="one-time-code"
            onChange={(event) => {
              if (errorMessage) setErrorMessage(null)
              setOtpCode(event.target.value)
            }}
            required
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-center text-xl tracking-[0.35em] text-slate-950 outline-none transition focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100"
          />
        </label>
        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}
        <Button className="w-full" disabled={submitting} type="submit">
          {submitting ? 'Verifying…' : 'Continue'}
        </Button>
      </form>
    </AuthPageLayout>
  )
}
