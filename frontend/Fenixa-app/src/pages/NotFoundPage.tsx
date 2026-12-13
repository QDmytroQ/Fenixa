import { Compass } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button } from '../shared/ui/Button'
import { AuthPageLayout } from './AuthPageLayout'

export function NotFoundPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <AuthPageLayout>
      <div className="text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-600 dark:border-brand-900/60 dark:bg-brand-950/60 dark:text-brand-400">
          <Compass className="size-6" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
          {t('errors.notFound.badge')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
          {t('errors.notFound.title')}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {t('errors.notFound.description')}
        </p>
        <Button onClick={() => navigate('/')} className="mt-6 w-full">
          {t('common.backHome')}
        </Button>
      </div>
    </AuthPageLayout>
  )
}
