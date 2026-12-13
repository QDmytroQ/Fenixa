import { useMutation, useQuery } from '@tanstack/react-query'
import { KeyRound, LogOut, Monitor, Moon, Sun, User } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../features/auth/AuthProvider'
import { ChangePasswordModal } from '../features/auth/components/ChangePasswordModal'
import { profileApi } from '../features/profile/api/profileApi'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import type { SupportedLanguage, ThemeMode } from '../features/profile/types'
import { getLanguageLabel, isSupportedLanguage } from '../shared/constants/languages'
import { i18n } from '../shared/i18n'
import { Button } from '../shared/ui/Button'
import { Card } from '../shared/ui/Card'
import { ThemeToggle } from '../shared/ui/ThemeToggle'
import { showToast } from '../shared/ui/toastStore'
import { extractApiErrorMessage } from '../shared/utils/apiError'

function formatLanguagePair(pair: string | undefined) {
  if (!pair) return '—'
  const parts = pair.split('_')
  if (parts.length !== 2) return pair
  return `${getLanguageLabel(parts[0])} → ${getLanguageLabel(parts[1])}`
}

export function AccountPage() {
  const { t } = useTranslation()
  const { signOut } = useAuth()
  const { appSettings, updateTheme, updateAppLanguage } = useAppSettings()
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)

  const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Monitor }> = [
    { value: 'system', label: t('theme.system'), icon: Monitor },
    { value: 'light', label: t('theme.light'), icon: Sun },
    { value: 'dark', label: t('theme.dark'), icon: Moon },
  ]

  const {
    data: userSettings,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['userSettings'],
    queryFn: async () => (await profileApi.getUserSettings()).data,
  })

  const themeMutation = useMutation({
    mutationFn: (theme: ThemeMode) => updateTheme(theme),
    onSuccess: () => {
      showToast(i18n.t('account.settings.themeUpdatedToast'), 'success')
    },
  })

  const languageMutation = useMutation({
    mutationFn: (nextLanguage: SupportedLanguage) => updateAppLanguage(nextLanguage),
    onSuccess: () => {
      showToast(i18n.t('account.settings.languageUpdatedToast'), 'success')
    },
  })

  const activeTheme = userSettings?.theme ?? appSettings?.theme ?? 'system'
  const rawCurrentLanguage = i18n.resolvedLanguage ?? i18n.language
  const fallbackLanguage: SupportedLanguage = isSupportedLanguage(rawCurrentLanguage) ? rawCurrentLanguage : 'uk'
  const activeAppLanguage: SupportedLanguage =
    userSettings?.appLanguage && isSupportedLanguage(userSettings.appLanguage)
      ? userSettings.appLanguage
      : appSettings?.appLanguage && isSupportedLanguage(appSettings.appLanguage)
        ? appSettings.appLanguage
        : fallbackLanguage

  const pairLanguageOptions = (userSettings?.activeLanguagePair || appSettings?.activeLanguagePair || '')
    .split('_')
    .filter(isSupportedLanguage)
    .filter((code, index, list) => list.indexOf(code) === index)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-[26px]">
            {t('account.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('account.subtitle')}
          </p>
        </div>

        {appSettings && (
          <div className="hidden lg:block">
            <ThemeToggle theme={appSettings.theme} onChange={(theme) => void updateTheme(theme)} />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className="grid size-13 shrink-0 place-items-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-600 dark:border-brand-900/60 dark:bg-brand-950/60 dark:text-brand-400"
              aria-hidden="true"
            >
              <User className="size-6" />
            </div>
            {isPending ? (
              <div className="flex-1 space-y-2">
                <div className="h-5 w-36 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-48 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
              </div>
            ) : isError ? (
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-slate-950 dark:text-slate-50">
                  {t('account.profile.fallbackName')}
                </h2>
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {extractApiErrorMessage(error, t('account.profile.loadError'))}
                </p>
                <Button variant="secondary" size="sm" onClick={() => void refetch()} className="mt-3">
                  {t('common.retry')}
                </Button>
              </div>
            ) : (
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
                  {userSettings.username || t('account.profile.fallbackName')}
                </h2>
                <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
                  {userSettings.email || t('account.profile.noEmail')}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 dark:border-slate-800/80">
            <Button
              variant="secondary"
              onClick={() => setIsChangePasswordOpen(true)}
              className="w-full justify-center"
            >
              <KeyRound className="size-4" />
              <span>{t('account.profile.changePassword')}</span>
            </Button>

            <Button
              variant="secondary"
              onClick={() => void signOut()}
              className="w-full justify-center border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            >
              <LogOut className="size-4" />
              <span>{t('account.profile.signOut')}</span>
            </Button>
          </div>
        </Card>

        <Card className="p-6 sm:p-7 lg:col-span-7">
          <h2 className="text-base font-bold tracking-tight text-slate-950 dark:text-slate-50">
            {t('account.settings.title')}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t('account.settings.subtitle')}
          </p>

          {isPending ? (
            <div className="mt-5 space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex justify-between gap-4 py-2">
                  <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-28 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
              {t('account.settings.unavailable')}
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {t('account.settings.themeLabel')}
                </span>
                <div
                  className="inline-grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/60"
                  role="group"
                  aria-label={t('account.settings.themeGroupAria')}
                >
                  {themeOptions.map(({ value, label, icon: Icon }) => {
                    const selected = activeTheme === value
                    return (
                      <button
                        key={value}
                        type="button"
                        disabled={themeMutation.isPending}
                        onClick={() => {
                          if (!selected) themeMutation.mutate(value)
                        }}
                        aria-pressed={selected}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                          selected
                            ? 'bg-white text-brand-700 shadow-xs dark:bg-slate-800 dark:text-brand-300'
                            : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="size-3.5" />
                        <span>{label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {pairLanguageOptions.length > 0 && (
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {t('account.settings.interfaceLanguageLabel')}
                  </span>
                  <div
                    className="inline-grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/60"
                    role="group"
                    aria-label={t('account.settings.interfaceLanguageGroupAria')}
                  >
                    {pairLanguageOptions.map((code) => {
                      const selected = activeAppLanguage === code
                      return (
                        <button
                          key={code}
                          type="button"
                          disabled={languageMutation.isPending}
                          onClick={() => {
                            if (!selected) languageMutation.mutate(code)
                          }}
                          aria-pressed={selected}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                            selected
                              ? 'bg-white text-brand-700 shadow-xs dark:bg-slate-800 dark:text-brand-300'
                              : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                          }`}
                        >
                          <span>{getLanguageLabel(code)}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <Setting
                  label={t('account.settings.activeLanguagePair')}
                  value={formatLanguagePair(userSettings.activeLanguagePair)}
                />
                <Setting label={t('account.settings.timezone')} value={userSettings.timezone || '—'} />
                <Setting label={t('account.settings.reminderTime')} value={userSettings.dailyReminderTime || '—'} />
              </dl>
            </div>
          )}
        </Card>
      </div>

      {isChangePasswordOpen && <ChangePasswordModal onClose={() => setIsChangePasswordOpen(false)} />}
    </div>
  )
}

function Setting({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="font-semibold text-slate-950 dark:text-slate-100">{value}</dd>
    </div>
  )
}
