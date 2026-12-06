import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Monitor, Moon, Sun } from 'lucide-react'
import { useAuth } from '../features/auth/AuthProvider'
import { ChangePasswordModal } from '../features/auth/components/ChangePasswordModal'
import { profileApi } from '../features/profile/api/profileApi'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import type { ThemeMode } from '../features/profile/types'
import { getLanguageLabel } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { showToast } from '../shared/ui/toastStore'
import { extractApiErrorMessage } from '../shared/utils/apiError'

const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Monitor }> = [
  { value: 'system', label: 'Системна', icon: Monitor },
  { value: 'light', label: 'Світла', icon: Sun },
  { value: 'dark', label: 'Темна', icon: Moon },
]

function formatLanguagePair(pair: string | undefined) {
  if (!pair) return '—'
  const parts = pair.split('_')
  if (parts.length !== 2) return pair
  return `${getLanguageLabel(parts[0])} → ${getLanguageLabel(parts[1])}`
}

export function AccountPage() {
  const { signOut } = useAuth()
  const { appSettings, updateTheme } = useAppSettings()
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)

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
      showToast('Тему оформлення оновлено.', 'success')
    },
  })

  const activeTheme = userSettings?.theme ?? appSettings?.theme ?? 'system'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#192333]">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-100 text-xl dark:bg-slate-800">
            ◉
          </div>
          {isPending ? (
            <div className="flex-1 space-y-2">
              <div className="h-5 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-56 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : isError ? (
            <div className="flex-1">
              <h2 className="font-bold">Мій акаунт</h2>
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {extractApiErrorMessage(error, 'Не вдалося завантажити дані профілю.')}
              </p>
              <Button type="button" onClick={() => void refetch()} className="mt-3">
                Спробувати ще раз
              </Button>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold text-slate-900 dark:text-slate-100">
                {userSettings.username || 'Мій акаунт'}
              </h2>
              <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
                {userSettings.email || 'Електронна пошта не вказана'}
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsChangePasswordOpen(true)}
          className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Змінити пароль
        </button>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#192333]">
        <h2 className="font-bold">Налаштування застосунку</h2>

        {isPending ? (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex justify-between gap-4 py-2">
                <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-4 w-28 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Налаштування тимчасово недоступні.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-slate-500 dark:text-slate-400">Тема</span>
              <div className="inline-grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900/60" role="group" aria-label="Вибір теми">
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
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        selected
                          ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-800 dark:text-brand-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span>{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              <Setting label="Активна мовна пара" value={formatLanguagePair(userSettings.activeLanguagePair)} />
              <Setting label="Мова інтерфейсу" value={getLanguageLabel(userSettings.appLanguage)} />
              <Setting label="Часовий пояс" value={userSettings.timezone || '—'} />
              <Setting label="Час нагадування" value={userSettings.dailyReminderTime || '—'} />
            </dl>
          </div>
        )}
      </section>

      <button
        onClick={() => void signOut()}
        className="rounded-xl px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
        type="button"
      >
        Вийти з акаунта
      </button>

      {isChangePasswordOpen && <ChangePasswordModal onClose={() => setIsChangePasswordOpen(false)} />}
    </div>
  )
}

function Setting({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="font-semibold text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  )
}
