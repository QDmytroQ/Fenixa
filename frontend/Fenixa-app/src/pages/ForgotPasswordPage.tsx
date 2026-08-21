import { Link } from 'react-router'
import { authApi } from '../features/auth/api/authApi'
import { Button } from '../shared/ui/Button'
import { AuthPageLayout } from './AuthPageLayout'

export function ForgotPasswordPage() {
  const reset = async (data: FormData) => {
    try {
      await authApi.requestPasswordReset(String(data.get('email')))
    } catch {
      // The HTTP interceptor has already presented the error to the user.
    }
  }
  return <AuthPageLayout><h1 className="text-2xl font-bold">Reset your password</h1><p className="mt-2 text-slate-500 dark:text-slate-400">We’ll email you a secure reset link.</p><form action={reset} className="mt-6 space-y-4"><label className="block text-sm font-medium">Email<input name="email" type="email" required className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3 dark:border-slate-700" /></label><Button className="w-full">Send reset link</Button></form><Link to="/login" className="mt-6 block text-center text-sm text-brand-600 hover:underline">Back to sign in</Link></AuthPageLayout>
}
