import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button } from '../shared/ui/Button'
import { AuthPageLayout } from './AuthPageLayout'

export function ServerErrorPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <AuthPageLayout>
      <div className="text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-red-200 bg-red-50 text-red-600 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-400">
          <AlertTriangle className="size-6" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
          {t('errors.serverError.badge')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
          {t('errors.serverError.title')}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {t('errors.serverError.description')}
        </p>
        <Button onClick={() => navigate('/')} className="mt-6 w-full">
          {t('common.backHome')}
        </Button>
      </div>
    </AuthPageLayout>
  )
}
